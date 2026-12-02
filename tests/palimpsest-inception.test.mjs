import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const readWalkScript = (name) =>
  readFileSync(new URL("../palimpsest/walks/" + name, import.meta.url), "utf8");
const node = {
  querySelector() {
    return node;
  },
  addEventListener() {},
  removeAttribute() {},
  replaceChildren() {},
};
const context = vm.createContext({
  document: node,
  window: node,
  location: { hash: "" },
  localStorage: { getItem: () => null },
  TextEncoder,
  URL,
});
vm.runInContext(readWalkScript("discovery.js"), context);

const today = new Date("2026-03-12T00:00:00Z");
const calendar = "http://www.wikidata.org/entity/Q1985727";
const claim = (value) => ({
  rank: "normal",
  mainsnak: { datavalue: { value } },
});
const date = (time, precision, fields = {}) => ({
  time: "+" + time + "T00:00:00Z",
  precision,
  calendarmodel: calendar,
  ...fields,
});
const museum = {
  id: "Q1",
  labels: { en: { value: "Museum" } },
  claims: {
    P31: [claim({ id: "Q33506" })],
    P856: [claim("https://museum.org/")],
    P625: [
      claim({
        latitude: 51,
        longitude: 0,
        globe: "http://www.wikidata.org/entity/Q2",
      }),
    ],
  },
};
function selectedYear(statements, asOf = today) {
  const entity = { ...museum, claims: { ...museum.claims, P571: statements } };
  return context.culturalStop(entity, [51, 0], asOf)?.year;
}
for (const [description, value, expected] of [
  ["historical year", date("1940-00-00", 9), "1940"],
  ["padded year", date("0099-11-30", 11), "0099"],
  ["future year", date("2030-00-00", 9), undefined],
  ["incomplete current year", date("2026-01-01", 9), undefined],
  ["prior month of current year", date("2026-02-00", 10), "2026"],
  ["incomplete current month", date("2026-03-01", 10), undefined],
  ["today", date("2026-03-12", 11), "2026"],
  ["tomorrow", date("2026-03-13", 11), undefined],
  ["year-radius", date("1940-01-01", 9, { after: 1 }), undefined],
  [
    "month interval in one year",
    date("1940-02-00", 10, { before: 1, after: 10 }),
    "1940",
  ],
  [
    "month interval crosses New Year",
    date("1940-02-01", 10, { before: 2 }),
    undefined,
  ],
  [
    "day interval crosses New Year",
    date("1940-12-30", 11, { after: 2 }),
    undefined,
  ],
  [
    "day interval ends today",
    date("2026-03-11", 11, { before: 2, after: 1 }),
    "2026",
  ],
  [
    "day interval ends tomorrow",
    date("2026-03-11", 11, { after: 2 }),
    undefined,
  ],
  [
    "month interval ends after today",
    date("2026-02-00", 10, { after: 1 }),
    undefined,
  ],
  ["unbounded date", date("1940-01-01", 11, { before: null }), undefined],
  ["negative radius", date("1940-01-01", 11, { after: -1 }), undefined],
  ["fractional radius", date("1940-01-01", 11, { after: 0.5 }), undefined],
  [
    "excessive radius",
    date("1940-01-01", 11, { after: Number.MAX_SAFE_INTEGER }),
    undefined,
  ],
  ["invalid time zone", date("1940-01-01", 11, { timezone: 60 }), undefined],
  ["Gregorian leap day", date("2000-02-29", 11), "2000"],
  ["invalid leap day", date("1900-02-29", 11), undefined],
  [
    "unsupported calendar",
    date("1940-01-01", 11, { calendarmodel: "https://other.org/Q1985727" }),
    undefined,
  ],
  ["coarse decade", date("1940-00-00", 8), undefined],
  ["unsupported precision", date("1940-01-01", 12), undefined],
]) {
  test(description, () => assert.equal(selectedYear([claim(value)]), expected));
}

test("the final UTC day completes a coarse period", () => {
  for (const [value, lastDay] of [
    [date("2024-02-00", 10), "2024-02-29"],
    [date("2025-00-00", 9), "2025-12-31"],
  ])
    assert.equal(
      selectedYear([claim(value)], new Date(lastDay)),
      lastDay.slice(0, 4),
    );
});

for (const key of ["P1480", "P1319", "P1326"]) {
  test(
    key + " prevents an exact answer even with a lower-ranked alternative",
    () => {
      const exact = claim(date("1950-00-00", 9));
      const qualified = {
        ...claim(date("1940-00-00", 9)),
        rank: "preferred",
        qualifiers: { [key]: [{ snaktype: "value" }] },
      };
      assert.equal(selectedYear([exact, qualified]), undefined);
      qualified.qualifiers[key] = [];
      assert.equal(selectedYear([exact, qualified]), "1940");
    },
  );
}
test("uncertain museum date cannot fall back to a building or unscoped year", () => {
  const scope = (id) => ({ P518: [{ datavalue: { value: { id } } }] });
  const both = [
    { ...claim(date("1939-00-00", 9)), qualifiers: scope("Q3947") },
    claim(date("1930-00-00", 9)),
    { ...claim(date("1950-00-00", 9)), qualifiers: scope("Q33506") },
  ];
  assert.equal(selectedYear(both), "1950");
  both[2].qualifiers.P1480 = [{ datavalue: { value: { id: "Q5727902" } } }];
  assert.equal(selectedYear(both), undefined);
});

test("activation retires the previously cached discovery script in this scope", async () => {
  const scope = "https://example.org/palimpsest/walks/";
  const old = "palimpsest-walks-v29";
  const other = "unrelated-cache";
  const stores = new Map([
    [old, scope + "discovery.js"],
    [other, scope + "other.js"],
  ]);
  const handlers = {};
  let claimed = false;
  vm.runInNewContext(readWalkScript("offline.js"), {
    self: {
      registration: { scope },
      addEventListener(name, handler) {
        handlers[name] = handler;
      },
      clients: {
        claim() {
          claimed = true;
        },
      },
    },
    URL,
    caches: {
      keys: () => [...stores.keys()],
      open: (key) => ({ keys: () => [{ url: stores.get(key) }] }),
      delete: (key) => stores.delete(key),
    },
  });
  let done;
  handlers.activate({
    waitUntil(task) {
      done = task;
    },
  });
  await done;
  assert.deepEqual([...stores.keys()], [other]);
  assert.ok(claimed);
});

test("Karlsruhe’s reviewed cards distinguish institutions at the same building", () => {
  vm.runInContext(readWalkScript("discovery-places.js"), context);
  const walk = context.nearbyCatalogWalk("49.0014,8.3832");
  assert.deepEqual(
    Array.from(walk.stops, (s) => [s.id, s.year]),
    [
      ["Q191228", "1989"],
      ["Q831411", "1981"],
    ],
  );
  assert.equal(
    context.walkId(context.nearbyCatalogWalk("Hallenbau")),
    context.walkId(walk),
  );
  const liveRecord = { ...walk.stops[0], year: "1997" };
  const zkm = context.catalogStop(liveRecord)?.place;
  assert.equal(zkm?.year, "1989");
  assert.equal(zkm?.supersededRecordYear, "1997");
  assert.equal(
    context.catalogStop({ ...liveRecord, latitude: 49.05 }),
    undefined,
  );
  assert.equal(context.catalogStop({ ...liveRecord, year: "1975" }), undefined);
  const museum = context.catalogStop(walk.stops[1]).place;
  for (const [place, publisher] of [
    [zkm, "zkm.de"],
    [museum, "www.karlsruhe.de"],
  ]) {
    const card = place.card;
    assert.equal(new URL(card.source).hostname, publisher);
    assert.equal(new URL(card.comparisonSource.url).hostname, publisher);
    assert.notEqual(card.source, card.comparisonSource.url);
    for (const lang of ["tr", "en"]) {
      assert.ok(card.choices[card.answer][lang]);
      assert.ok(card.finding[lang].includes(place.year));
    }
  }
  const exported = context.portableStop(liveRecord, zkm.card);
  assert.ok(exported.answer.includes("1989"));
  assert.ok(exported.answer.includes("1997"));
  assert.ok(exported.answer.includes(zkm.card.comparisonSource.url));
  assert.equal(exported.source, zkm.card.source);
});

test("Frankfurt’s saved 1816 record resolves to the institution’s 1815 founding", () => {
  vm.runInContext(readWalkScript("discovery-places.js"), context);
  const walk = context.nearbyCatalogWalk("50.1032,8.6752");
  assert.deepEqual(Array.from(walk.stops, (s) => [s.id, s.year]).sort(), [
    ["Q163804", "1815"],
    ["Q1823966", "1909"],
  ]);
  const live = { ...walk.stops.find((s) => s.id === "Q163804"), year: "1816" };
  const card = context.fieldCard(live);
  assert.equal(card.source, "https://www.staedelmuseum.de/en/the-staedel");
  assert.match(card.finding.en, /1815 will/);
  assert.match(card.finding.en, /died in 1816/);
  assert.equal(context.fieldCard({ ...live, latitude: 49 }), undefined);
});
