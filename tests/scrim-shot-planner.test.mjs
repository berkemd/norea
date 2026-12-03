import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  validate,
  validateEdits,
  parsePlan,
  cards,
  summary,
  retainedCompletions,
  FIELDS,
} from "../scrim/shot-planner/model.mjs";
const seed = () => ({
  version: 1,
  title: "Repeated product shoot",
  products: ["Mug A", "Bowl B"],
  shots: ["hero", "detail"],
  setup: Object.fromEntries(FIELDS.map((k) => [k, ""])),
  notes: "Keep the handle visible.",
  completed: ["0:hero"],
});
test("two products generate four stable distinct shots and retain B when A completes", () => {
  const p = validate(seed());
  assert.deepEqual(
    cards(p).map((x) => x.id),
    ["0:hero", "0:detail", "1:hero", "1:detail"],
  );
  assert.equal(cards(p)[2].product, "Bowl B");
  assert.deepEqual(p.completed, ["0:hero"]);
});
test("export/import retains setup, completion and multilingual punctuation", () => {
  const p = seed();
  p.products = ["İzmir fincanı", "Tasse — groß"];
  p.setup.light = "Window at left, reflector 30 cm";
  assert.deepEqual(parsePlan(JSON.stringify(p)), p);
});
test("rebuilding a checklist follows the exact product and shot across edits", () => {
  const old = validate({
    ...seed(),
    products: ["Kupa", "Bowl B", "Tray"],
    completed: ["0:hero", "1:detail", "2:hero"],
  });
  const rebuild = (changes) => {
    const next = validate({ ...old, ...changes, completed: [] });
    next.completed = retainedCompletions(old, next);
    return parsePlan(JSON.stringify(next)).completed;
  };
  assert.deepEqual(
    rebuild({
      products: ["New", "Bowl B", "Kupa"],
      shots: ["detail", "scale", "hero"],
    }),
    ["2:hero", "1:detail"],
  );
  assert.deepEqual(rebuild({ products: ["Tray", "kupa"], shots: ["hero"] }), [
    "0:hero",
  ]);
  assert.deepEqual(
    rebuild({ title: "Batch", notes: "Updated notes" }),
    old.completed,
  );
  assert.deepEqual(
    rebuild({ setup: { ...old.setup, light: "New angle" } }),
    [],
  );
});
test("invalid import leaves existing input object untouched", () => {
  const p = seed(),
    snapshot = structuredClone(p);
  for (const bad of ["", "{}", "null", "[]", '{"version":2}'])
    assert.throws(() => parsePlan(bad));
  assert.deepEqual(p, snapshot);
});
test("reject malformed shot values, prototype names, duplicates and empty selection", () => {
  for (const shots of [
    [],
    ["hero", "hero"],
    ["__proto__"],
    [["hero"]],
    [1],
    [null],
  ])
    assert.throws(() => validate({ ...seed(), shots }));
});
test("reject missing setup fields, nontext and too long notes", () => {
  assert.throws(() => validate({ ...seed(), setup: {} }));
  assert.throws(() =>
    validate({ ...seed(), setup: { ...seed().setup, light: 55 } }),
  );
  assert.throws(() => validate({ ...seed(), notes: "a".repeat(601) }));
});
test("only exact shot IDs may be marked complete", () => {
  for (const completed of [
    ["2:hero"],
    ["0:hero", "0:hero"],
    [1],
    ["0:packaging"],
  ])
    assert.throws(() => validate({ ...seed(), completed }));
});
test("reject zero/21 products, duplicate SKU, empty and multiline product", () => {
  for (const products of [
    [],
    Array.from({ length: 21 }, (_, i) => `${i}`),
    ["A", " a "],
    [""],
    ["A\nB"],
    ["x".repeat(81)],
  ])
    assert.throws(() => validate({ ...seed(), products, completed: [] }));
});
test("both editors deliver the full product list to validation", () => {
  for (const file of ["index.html", "tr/index.html"]) {
    const page = new URL(`../scrim/shot-planner/${file}`, import.meta.url);
    const html = readFileSync(page, "utf8");
    const field = html.match(/<textarea\b[^>]*\bid="products"[^>]*>/i);
    assert.ok(field, file);
    // A native maxlength silently discards pasted SKUs before validation.
    assert.doesNotMatch(field[0], /\bmaxlength\s*=/i, file);
  }
});
test("20 products times four types fits export and roundtrip", () => {
  const p = validate({
    ...seed(),
    products: Array.from({ length: 20 }, (_, i) => `SKU-${i}`),
    shots: ["hero", "detail", "scale", "packaging"],
  });
  assert.equal(cards(p).length, 80);
  assert.deepEqual(parsePlan(JSON.stringify(p)), p);
});
test("unexpected fields are discarded, never propagated to exported plan", () => {
  const p = seed();
  p.tracker = "https://example.invalid";
  p.setup.extra = "unrecognized";
  assert.equal(validate(p).tracker, undefined);
  assert.equal(validate(p).setup.extra, undefined);
});
test("HTML-looking notes remain plain strings for safe rendering", () => {
  const p = seed();
  p.products = ["<img src=x onerror=alert(1)>"];
  p.completed = [];
  assert.equal(validate(p).products[0], p.products[0]);
  assert.ok(summary(p).includes(p.products[0]));
});
test("copy checklist includes actual setup and explicit missing values", () => {
  const p = seed();
  p.setup.camera = "Camera A";
  const text = summary(p);
  assert.ok(text.includes("Camera & lens: Camera A"));
  assert.ok(text.includes("Light position & modifier: Not recorded"));
  assert.ok(text.includes("[x] 1. Mug A — Hero"));
  assert.ok(text.includes("[ ] 3. Bowl B — Hero"));
});
test("oversized import rejected before parsing", () =>
  assert.throws(() => parsePlan(" ".repeat(32769)), /32 KB/));

test("form validation identifies the first field the photographer can correct", () => {
  const p = seed();
  for (const [change, field] of [
    [{ title: "", products: [] }, "title"],
    [{ products: [] }, "products"],
    [{ products: [" A ", "a"] }, "products"],
    [{ shots: [] }, "shots"],
    ...FIELDS.map((key) => [{ setup: { ...p.setup, [key]: 42 } }, key]),
    [{ notes: "n".repeat(601) }, "notes"],
  ]) {
    assert.throws(() => validate({ ...p, ...change }), { field });
  }
});

test("canonical equivalents retain progress without changing raw SKU text", () => {
  const name = "Çanta";
  const decomposed = name.normalize("NFD");
  const old = validateEdits({
    ...seed(),
    products: [name, "Ｓ", "S"],
    completed: ["0:hero", "1:detail"],
  });
  const next = validateEdits({
    ...old,
    products: ["S", "Ｓ", decomposed],
    completed: [],
  });
  assert.equal(next.products[2], decomposed);
  assert.deepEqual(retainedCompletions(old, next), ["2:hero", "1:detail"]);
  assert.throws(() => validateEdits({ ...old, products: [name, decomposed] }), {
    field: "products",
  });
});

test("old canonically duplicated rows keep separate names and progress", () => {
  const name = "Café";
  const decomposed = name.normalize("NFD");
  const legacy = {
    ...seed(),
    products: [name, decomposed, "Cup"],
    completed: ["0:hero", "1:detail"],
  };
  const old = parsePlan(JSON.stringify(legacy));
  assert.deepEqual(old, legacy);
  assert.deepEqual(validateEdits(old, old.products), old);
  assert.match(summary(old), /Café \(row 1\)/u);
  assert.match(summary(old), /Cafe\u0301 \(row 2\)/u);
  assert.throws(
    () =>
      validateEdits(
        { ...old, products: [decomposed, name, "Cup"] },
        old.products,
      ),
    { field: "products" },
  );
  const unique = validateEdits({ ...old, products: [decomposed, "Cup"] });
  assert.deepEqual(retainedCompletions(old, unique), ["0:detail"]);
  const ambiguousNext = { ...old, products: ["Cup", name, decomposed] };
  assert.deepEqual(retainedCompletions(old, ambiguousNext), [
    "1:hero",
    "2:detail",
  ]);
});

test("fallback never transfers marks to or from an ambiguous canonical row", () => {
  const single = validateEdits({
    ...seed(),
    products: ["Å"],
    completed: ["0:hero"],
  });
  const pair = parsePlan(
    JSON.stringify({
      ...single,
      products: ["Å", "A\u030a"],
      completed: ["0:hero", "1:detail"],
    }),
  );
  assert.deepEqual(retainedCompletions(pair, single), []);
  assert.deepEqual(retainedCompletions(single, pair), []);
});
