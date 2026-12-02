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
