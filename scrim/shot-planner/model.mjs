export const TYPES = {
  hero: {
    label: "Hero",
    prompt: "Show the whole product. Leave room for the intended crop.",
  },
  detail: {
    label: "Detail",
    prompt: "Show the material, finish or feature a buyer needs to inspect.",
  },
  scale: {
    label: "Scale",
    prompt: "Use a familiar, appropriate size reference. Keep it consistent.",
  },
  packaging: {
    label: "Packaging",
    prompt:
      "Show what is included. Remove items that are not part of the purchase.",
  },
};
export const FIELDS = [
  "camera",
  "position",
  "light",
  "background",
  "whiteBalance",
  "exposure",
  "crop",
];
export const LABELS = [
  "Camera & lens",
  "Camera position & distance",
  "Light position & modifier",
  "Background & product marks",
  "White balance reference",
  "Exposure notes",
  "Delivery crop & size",
];
function fieldError(field, message) {
  const error = new Error(message);
  error.field = field;
  return error;
}
// A null position means several rows share this key. Keep their V1 positional IDs separate.
function productPositions(products, key) {
  const positions = new Map();
  products.forEach((product, index) => {
    const name = key(product);
    positions.set(name, positions.has(name) ? null : index);
  });
  return positions;
}
const canonicalName = (name) => name.normalize("NFC");
const duplicateKey = (name) => canonicalName(name.toLowerCase());

export function validate(value) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    value.version !== 1
  )
    throw Error("Use a Scrim shot plan version 1 file.");
  const text = (s, limit) =>
    typeof s === "string" &&
    s.length <= limit &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
  if (!text(value.title, 100) || !value.title.trim())
    throw fieldError("title", "Give the shoot a name (up to 100 characters).");
  if (
    !Array.isArray(value.products) ||
    value.products.length < 1 ||
    value.products.length > 20 ||
    value.products.some((p) => !text(p, 80) || !p.trim() || /[\r\n]/.test(p))
  )
    throw fieldError(
      "products",
      "Add 1–20 product names, up to 80 characters each.",
    );
  const products = value.products.map((product) => product.trim());
  if (
    new Set(products.map((name) => name.toLowerCase())).size !== products.length
  )
    throw fieldError("products", "Give each product a different name or SKU.");
  if (
    !Array.isArray(value.shots) ||
    !value.shots.length ||
    value.shots.length > 4 ||
    value.shots.some(
      (s) => typeof s !== "string" || !Object.hasOwn(TYPES, s),
    ) ||
    new Set(value.shots).size !== value.shots.length
  )
    throw fieldError("shots", "Choose at least one of the four shot types.");
  const invalidSetupField = FIELDS.find(
    (key) => typeof value.setup !== "object" || !text(value.setup?.[key], 200),
  );
  if (invalidSetupField)
    throw fieldError(
      invalidSetupField,
      "Setup notes must be text, up to 200 characters per field.",
    );
  if (!text(value.notes, 600))
    throw fieldError(
      "notes",
      "Shoot notes must be text, up to 600 characters.",
    );
  const ids = new Set(
    value.products.flatMap((_, i) => value.shots.map((s) => `${i}:${s}`)),
  );
  if (
    !Array.isArray(value.completed) ||
    value.completed.some((id) => typeof id !== "string" || !ids.has(id)) ||
    new Set(value.completed).size !== value.completed.length
  )
    throw Error("The completed shots do not match this plan.");
  return {
    version: 1,
    title: value.title.trim(),
    products,
    shots: [...value.shots],
    setup: Object.fromEntries(FIELDS.map((k) => [k, value.setup[k]])),
    notes: value.notes,
    completed: [...value.completed],
  };
}
// Existing V1 files may use canonically equivalent names for separate rows.
export function validateEdits(value, savedProducts = []) {
  const plan = validate(value);
  const products = plan.products;
  const unchanged =
    products.length === savedProducts.length &&
    products.every((name, index) => name === savedProducts[index]);
  if (
    !unchanged &&
    productPositions(products, duplicateKey).size !== products.length
  ) {
    throw fieldError("products", "Give each product a different name or SKU.");
  }
  return plan;
}

export function parsePlan(text) {
  if (typeof text !== "string" || text.length > 32768)
    throw Error("Choose a shot plan file smaller than 32 KB.");
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw Error("This file is not valid JSON. Your current plan is unchanged.");
  }
  return validate(value);
}
export function cards(plan, labelRow = (name, row) => `${name} (row ${row})`) {
  const positions = productPositions(plan.products, duplicateKey);
  return plan.products.flatMap((product, i) =>
    plan.shots.map((type) => ({
      id: `${i}:${type}`,
      product:
        positions.get(duplicateKey(product)) === null
          ? labelRow(product, i + 1)
          : product,
      type,
      ...TYPES[type],
    })),
  );
}
export function retainedCompletions(previous, next) {
  if (FIELDS.some((key) => previous.setup[key] !== next.setup[key])) return [];

  // Version 1 files identify a shot by position. On edit, match the product
  // name first so a moved row cannot inherit a different product's progress.
  const positions = new Map(next.products.map((name, index) => [name, index]));
  const oldNames = productPositions(previous.products, canonicalName);
  const nextNames = productPositions(next.products, canonicalName);
  const completed = [];
  for (const id of previous.completed) {
    const [oldPosition, type] = id.split(":");
    const oldIndex = Number(oldPosition);
    const name = previous.products[oldIndex];
    let position = positions.get(name);
    if (
      position === undefined &&
      oldNames.get(canonicalName(name)) === oldIndex
    ) {
      position = nextNames.get(canonicalName(name));
    }
    if (Number.isInteger(position) && next.shots.includes(type)) {
      completed.push(`${position}:${type}`);
    }
  }
  return completed;
}
export function summary(plan) {
  const p = validate(plan);
  return [
    `${p.title} — Scrim shot plan`,
    "",
    ...FIELDS.map((k, i) => `${LABELS[i]}: ${p.setup[k] || "Not recorded"}`),
    "",
    ...cards(p).map(
      (c, i) =>
        `${p.completed.includes(c.id) ? "[x]" : "[ ]"} ${i + 1}. ${c.product} — ${c.label}\n    ${c.prompt}`,
    ),
    "",
    `Shoot notes: ${p.notes || "None"}`,
    "",
    "Repeat: match the setup notes, make a test image, compare with your reference, then start the next batch.",
    "Made with Scrim’s free shot planner: https://berkemd.github.io/norea/scrim/shot-planner/",
  ].join("\n");
}
