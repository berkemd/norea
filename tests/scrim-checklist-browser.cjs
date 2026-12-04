// Serve the site locally, then run with Playwright and Chrome installed:
// node tests/scrim-checklist-browser.cjs http://localhost:8000/scrim/shot-planner/
const assert = require("node:assert/strict");
const { readFile, mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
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
  assert.equal(await page.locator("#copy").isDisabled(), true);
  await filter.uncheck();
  assert.equal(await page.locator("#copy").isEnabled(), true);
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

async function checkProductIdentity(page, path) {
  await page.goto(new URL(path, process.argv[2]).href);
  const products = page.locator("#products");
  const build = page.locator('#planner button[type="submit"]');
  const rows = page.locator("#shots li");
  const name = path === "./" ? "Café" : "Çanta";
  const alternate = name.normalize("NFD");
  const exportFile = async () => {
    const download = page.waitForEvent("download");
    await page.locator("#export").click();
    return JSON.parse(await readFile(await (await download).path(), "utf8"));
  };

  await page.locator("#title").fill("Lab");
  await products.fill([name, "SKU-01", "SKU-10"].join("\n"));
  await build.click();
  await rows.nth(0).locator("input").check();
  await rows.nth(3).locator("input").check();
  await products.fill(["SKU-10", alternate, "SKU-01"].join("\n"));
  await build.click();
  const current = await exportFile();
  assert.deepEqual(current.products, ["SKU-10", alternate, "SKU-01"]);
  assert.deepEqual(current.completed, ["1:hero", "2:detail"]);
  await products.fill([name, alternate].join("\n"));
  await build.click();
  assert.equal(await products.getAttribute("aria-invalid"), "true");
  assert.equal(await rows.count(), 6);

  // Old version-1 files may contain the two spellings as distinct positional rows.
  const legacy = {
    ...current,
    products: [name, alternate, "SKU-01"],
    completed: ["0:hero", "1:detail"],
  };
  await page.locator("#import").setInputFiles({
    name: "older.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(legacy)),
  });
  await page.locator("#apply-import").click();
  assert.deepEqual(await exportFile(), legacy);
  const rowLabel = (index) =>
    path === "./" ? `(row ${index})` : `(${index}. satır)`;
  assert.ok((await rows.nth(0).innerText()).includes(name + " " + rowLabel(1)));
  assert.ok(
    (await rows.nth(3).innerText()).includes(alternate + " " + rowLabel(2)),
  );
  assert.ok(await rows.nth(0).locator("input").isChecked());
  assert.ok(await rows.nth(3).locator("input").isChecked());
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(page.url()).origin,
  });
  await page.locator("#copy").click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(copied.includes(`[x] 1. ${name} ${rowLabel(1)}`));
  assert.ok(copied.includes(`[x] 4. ${alternate} ${rowLabel(2)}`));
  const remaining = page.locator("#remaining-only");
  const copy = page.locator("#copy");
  await remaining.check();
  const remainingLabel =
    path === "./" ? "Copy remaining shots" : "Kalan çekimleri kopyala";
  assert.equal(await copy.innerText(), remainingLabel);
  await copy.click();
  const handoff = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(handoff.includes("[x]"), false);
  assert.ok(handoff.includes(`[ ] 2. ${name} ${rowLabel(1)}`));
  assert.ok(handoff.includes(`[ ] 3. ${alternate} ${rowLabel(2)}`));
  assert.equal(handoff.match(/^\[ \]/gm).length, 4);
  assert.deepEqual(await exportFile(), legacy);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new Error("Test: clipboard unavailable");
    };
  });
  await copy.click();
  const manual = page.locator("#manual-copy textarea");
  assert.equal(await manual.inputValue(), handoff);
  await remaining.uncheck();
  assert.equal(await manual.count(), 0);
  await copy.click();
  assert.equal(await manual.inputValue(), copied);
  await products.fill([alternate, name, "SKU-01"].join("\n"));
  await build.click();
  assert.equal(await products.getAttribute("aria-invalid"), "true");
  await products.fill(["SKU-01", alternate].join("\n"));
  await build.click();
  const distinct = await exportFile();
  assert.deepEqual(distinct.products, ["SKU-01", alternate]);
  assert.deepEqual(distinct.completed, ["1:detail"]);
}

async function checkSavedShoots(page, path) {
  await page.goto(new URL(path, process.argv[2]).href);
  const folder = await mkdtemp(join(tmpdir(), "scrim-saved-shoots-"));
  const summer = "Yaz: Çanta / 東京";
  const examples = [
    [summer.normalize("NFD"), "scrim-shot-plan-Yaz-Çanta-東京.json"],
    ["Winter / Studio", "scrim-shot-plan-Winter-Studio.json"],
    ["../???", "scrim-shot-plan.json"],
    ["海".repeat(100), `scrim-shot-plan-${"海".repeat(48)}.json`],
  ];
  try {
    for (const [title, name] of examples) {
      await page.locator("#title").fill(title);
      await page.locator("#products").fill("SKU-440");
      await page.locator('#planner button[type="submit"]').click();
      await page.locator("#shots input").first().check();
      const pending = page.waitForEvent("download");
      await page.locator("#export").click();
      const download = await pending;
      assert.equal(download.suggestedFilename(), name);
      await download.saveAs(join(folder, name));
    }
    const choose = page.waitForEvent("filechooser");
    await page.locator("#import").click();
    await (await choose).setFiles(join(folder, examples[0][1]));
    await page.locator("#apply-import").click();
    assert.equal(await page.locator("#title").inputValue(), examples[0][0]);
    assert.ok(await page.locator("#shots input").first().isChecked());
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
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
      const mobile = await browser.newPage({
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      try {
        await checkProductIdentity(mobile, path);
        await checkSavedShoots(mobile, path);
      } finally {
        await mobile.close();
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
