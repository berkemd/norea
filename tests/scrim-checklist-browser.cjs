// Serve the site locally, then run with Playwright and Chrome installed:
// node tests/scrim-checklist-browser.cjs http://localhost:8000/scrim/shot-planner/
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function check(page, path, action) {
  await page.goto(new URL(path, process.argv[2]).href);
  await page.locator("#example").click();
  const marks = page.locator("#shots input");
  const productField = page.locator("#products");
  const products = await productField.inputValue();
  const reset = page.locator("#new-batch");
  const rebuild = page.getByRole("button", { name: action, exact: true });
  await marks.first().check();
  await reset.click();
  await productField.fill("");
  assert.equal(await page.locator("#new-batch-confirmation").isHidden(), true);
  assert.equal(await reset.isDisabled(), true);
  assert.equal(
    await marks.count(),
    await page.locator("#shots input:disabled").count(),
  );
  assert.equal(
    await page.locator("#status").innerText(),
    await page.locator("#checklist-edits-message").innerText(),
  );
  await rebuild.focus();
  await page.keyboard.press("Enter");
  assert.equal(await productField.getAttribute("aria-invalid"), "true");
  assert.equal(
    await productField.evaluate((field) => field === document.activeElement),
    true,
  );
  assert.equal(await marks.first().isDisabled(), true);

  await productField.fill(products);
  assert.equal(await rebuild.count(), 0);
  assert.equal(await marks.first().isChecked(), true);
  assert.equal(await reset.isEnabled(), true);
  await productField.fill(products.split("\n").reverse().join("\n"));
  assert.equal(await marks.first().isDisabled(), true);
  await rebuild.click();
  assert.equal(await marks.first().isChecked(), false);
  const movedProductShot = page.locator('#shots input[data-shot="1:hero"]');
  assert.equal(await movedProductShot.isChecked(), true);
  assert.equal(await movedProductShot.isEnabled(), true);

  const filter = page.locator("#remaining-only");
  const visibleRows = page.locator("#shots li:visible");
  const total = await marks.count();
  await filter.check();
  assert.equal(await movedProductShot.isVisible(), false);
  assert.equal(await visibleRows.count(), total - 1);
  await page.emulateMedia({ media: "print" });
  assert.equal(await visibleRows.count(), total);
  await page.emulateMedia({ media: "screen" });
  while (await visibleRows.count()) {
    await visibleRows.first().locator("input").check();
  }
  assert.equal(
    await filter.evaluate((node) => node === document.activeElement),
    true,
  );
  assert.equal(await page.locator("#remaining-empty").isVisible(), true);
  await filter.uncheck();
  assert.equal(await visibleRows.count(), total);
  assert.equal(
    await marks.evaluateAll((nodes) => nodes.every((n) => n.checked)),
    true,
  );
  await marks.first().uncheck();
  await filter.check();
  assert.equal(await visibleRows.count(), 1);
}

async function checkLanguageSwitch(page, path, alternate) {
  await page.goto(new URL(path, process.argv[2]).href);
  const original = await page.locator("html").getAttribute("lang");
  const switchTo = (language) =>
    page.locator(`nav a[hreflang="${language}"]`).click();
  const waitForLanguage = (language) =>
    page.waitForFunction(
      (expected) => document.documentElement.lang === expected,
      language,
    );
  const fields = page.locator("#products");
  await page.locator("#example").click();
  await page.locator("#shots input").first().check();
  await page.locator("#remaining-only").check();
  const title = await page.locator("#title").inputValue();
  const raw = "Kupa 02\n Şişe 03  \n";
  await fields.fill(raw);
  await page.locator("#planner details").first().locator("summary").click();
  await page.locator("#notes").fill("Işık soldan.");
  const origin = new URL(page.url()).origin;
  const requests = [];
  let failTranslation = true;
  await page.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    assert.equal(url.origin, origin);
    assert.equal(request.method(), "GET");
    assert(!decodeURI(url.href).includes("Kupa 02"));
    assert(!decodeURI(url.href).includes("Şişe 03"));
    assert(!request.postData());
    if (request.resourceType() === "fetch") {
      requests.push(url.pathname);
      assert.equal(url.search + url.hash, "");
      if (failTranslation) return route.abort();
    }
    return route.continue();
  });
  await switchTo(alternate);
  await page.locator("#status.error").waitFor();
  assert.equal(await fields.inputValue(), raw);
  assert.equal(await page.locator("html").getAttribute("lang"), original);
  failTranslation = false;
  await switchTo(alternate);
  await waitForLanguage(alternate);
  assert.deepEqual(
    await page.evaluate(() => ({
      query: location.search,
      fragment: location.hash,
      entry: history.state,
      windowName: window.name,
      localKeys: Object.keys(localStorage),
      sessionKeys: Object.keys(sessionStorage),
      cookie: document.cookie,
    })),
    {
      query: "",
      fragment: "",
      entry: null,
      windowName: "",
      localKeys: [],
      sessionKeys: [],
      cookie: "",
    },
  );
  assert.equal(await fields.inputValue(), raw);
  assert.equal(await page.locator("#title").inputValue(), title);
  assert.equal(await page.locator("#notes").inputValue(), "Işık soldan.");
  assert.equal(
    await page.locator("#planner details").first().getAttribute("open"),
    "",
  );
  assert.equal(await page.locator("#remaining-only").isChecked(), true);
  assert.equal(await page.locator("#shots input:checked").count(), 1);
  assert.equal(await page.locator("#checklist-edits").isVisible(), true);
  assert.equal(await page.locator("#shots input").first().isDisabled(), true);
  await page.goBack();
  await waitForLanguage(original);
  assert.equal(await fields.inputValue(), raw);
  await page.goForward();
  await waitForLanguage(alternate);
  assert.equal(await fields.inputValue(), raw);
  await page.locator("#checklist-edits button").click();
  assert.equal(await page.locator("#shots input").first().isDisabled(), false);
  assert.equal(await page.locator("#shots input:checked").count(), 0);
  assert.match(await page.locator("#shots").innerText(), /Kupa 02/);
  await switchTo(original);
  await waitForLanguage(original);
  assert.match(await page.locator("#shots").innerText(), /Şişe 03/);
  assert.equal(
    requests.length,
    2,
    "one failed HTML request, one successful retry; history navigation is in memory",
  );
  console.log(
    `${original} → ${alternate}: raw draft, marks, filter, retry, back/forward and privacy checks passed`,
  );
}

async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [path, action] of [
      ["./", "Build updated plan"],
      ["tr/", "Planı güncelle"],
    ]) {
      const page = await browser.newPage();
      try {
        await check(page, path, action);
        // The earlier workflow leaves a draft; explicitly accept navigating away to reset the fixture.
        page.once("dialog", (dialog) => dialog.accept());
        await checkLanguageSwitch(page, path, path === "./" ? "tr" : "en");
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
