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
  window: { ...node, dispatchEvent() {} },
  Event: class {},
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
  const old = "palimpsest-walks-v34";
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

function discoverySearchHarness(
  fetch,
  lang = "en",
  storage = { getItem: () => null },
) {
  const nodes = new Map();
  function select(key) {
    if (!nodes.has(key)) {
      const listeners = new Map();
      nodes.set(key, {
        hidden: true,
        textContent: "",
        querySelector: select,
        blur() {},
        focus() {},
        removeAttribute() {},
        children: [],
        replaceChildren(...nodes) {
          this.children = nodes;
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
        addEventListener(name, callback) {
          listeners.set(name, callback);
        },
        fire(name) {
          return listeners.get(name)?.();
        },
      });
    }
    return nodes.get(key);
  }
  const scope = vm.createContext({
    document: {
      documentElement: { lang },
      querySelector: select,
      createElement: (tag) => ({ ...select(Symbol()), tag }),
    },
    window: { addEventListener() {}, dispatchEvent() {} },
    Event: class {},
    location: { hash: "" },
    localStorage: storage,
    fetch,
    AbortController,
    setTimeout,
    clearTimeout,
    URLSearchParams,
    URL,
    TextEncoder,
  });
  vm.runInContext(readWalkScript("discovery.js"), scope);
  return { select, scope };
}
const response = (body) => ({ ok: true, status: 200, json: async () => body });
test("nearby Wikidata searches a 900 m radius and hydrates only 50 unique item IDs", async () => {
  const ids = Array.from({ length: 52 }, (_, i) => "Q" + (i + 1));
  const rows = [
    null,
    { ns: 0, title: "Q0" },
    { ns: 0, title: "Q02" },
    { ns: 0, title: "Q5|Q6" },
    { ns: 1, title: "Q12345" },
    { ns: 0, title: "Q2" },
    ...ids.map((title) => ({ ns: 0, title })),
  ];
  const withYear = { ...museum.claims, P571: [claim(date("1980-00-00", 9))] };
  const source = (id, extras = {}) => ({
    ...museum,
    id,
    claims: { ...withYear, ...extras },
  });
  const calls = [];
  const { scope } = discoverySearchHarness(async (url, opts) => {
    calls.push(url);
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.referrerPolicy, "no-referrer");
    assert.equal(url.hostname, "www.wikidata.org");
    if (calls.length === 1) return response({ query: { search: rows } });
    return response({
      entities: {
        Q1: source("Q1"),
        Q2: source("Q2"),
        Q3: source("Q7"),
        Q4: source("Q4", { P856: [] }),
        Q5: source("Q5", { P571: [] }),
        Q6: source("Q6", {
          P625: [
            claim({
              latitude: 51.02,
              longitude: 0,
              globe: "http://www.wikidata.org/entity/Q2",
            }),
          ],
        }),
        Q7: source("Q7", { P31: [] }),
        Q500: source("Q500"),
      },
    });
  });
  const walk = await scope.nearbyWikidataWalk(
    [51, 0],
    new AbortController().signal,
  );
  assert.deepEqual(
    Array.from(walk.stops, (s) => s.id),
    ["Q1", "Q2"],
  );
  assert.equal(calls.length, 2);
  const query = calls[0].searchParams;
  assert.equal(query.get("list"), "search");
  assert.equal(
    query.get("srsearch"),
    "nearcoord:900m,51,0 haswbstatement:P571 haswbstatement:P856",
  );
  assert.equal(query.get("srnamespace"), "0");
  assert.equal(query.get("srlimit"), "50");
  assert.equal(query.get("srprop"), "");
  const requested = calls[1].searchParams.get("ids").split("|");
  assert.equal(requested.length, 50);
  assert.deepEqual(new Set(requested), new Set(ids.slice(0, 50)));
});

test("Wikidata requires a click after sparse results, preserves the catalog on errors, and ignores a stale search", async () => {
  let finishSearch;
  const calls = [];
  const busy = { error: { code: "cirrussearch-too-busy-error" } };
  const replies = [
    () => response({ query: { pages: [] } }),
    () => response(busy),
    () => response({ query: { search: [] } }),
    () => response({ query: { pages: [] } }),
    () =>
      new Promise((resolve) => {
        finishSearch = resolve;
      }),
  ];
  const { scope, select } = discoverySearchHarness((url) => {
    calls.push(url);
    return replies.shift()();
  });
  const input = select("input"),
    action = select("#search-nearby-wikidata"),
    catalog = select("#open-nearby-catalog"),
    status = select("#discovery-status");
  // Load the local catalog after setup so the harness uses the real nearby lookup.
  vm.runInContext(readWalkScript("discovery-places.js"), scope);
  input.value = "49.0014,8.3832";
  await scope.searchWalk(true);
  assert.equal(calls.length, 1);
  assert.equal(action.hidden, false);
  assert.equal(catalog.hidden, false);
  action.fire("click");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 2);
  assert.match(status.textContent, /busy/);
  assert.equal(action.hidden, false);
  assert.equal(catalog.hidden, false);
  action.fire("click");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 3);
  assert.match(status.textContent, /Fewer than two/);
  assert.equal(action.hidden, true);
  assert.equal(catalog.hidden, false);
  await scope.searchWalk(true);
  action.fire("click");
  assert.equal(calls.length, 5);
  input.value = "Berlin";
  input.fire("input");
  finishSearch(response(busy));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(status.textContent, "");
  assert.equal(action.hidden, true);
  assert.equal(catalog.hidden, true);
  assert.equal(select('button[value="live"]').disabled, false);
});

test("unavailable and malformed sources do not report sparse geographical coverage", async () => {
  const { scope, select } = discoverySearchHarness(async () =>
    response({ error: { code: "cirrussearch-too-busy-error" } }),
  );
  select("input").value = "49.0014,8.3832";
  await scope.searchWalk(true);
  assert.match(select("#discovery-status").textContent, /busy/);
  assert.equal(select("#search-nearby-wikidata").hidden, true);
  for (const replies of [
    [{}],
    [{ query: { search: [{ ns: 0, title: "Q1" }] } }, {}],
  ]) {
    const { scope } = discoverySearchHarness(async () =>
      response(replies.shift()),
    );
    await assert.rejects(
      scope.nearbyWikidataWalk([51, 0], new AbortController().signal),
      /source service/,
    );
  }
});

test("a single qualified Wikidata finding is cited without creating or selecting a walk", async () => {
  for (const [lang, website] of [
    ["tr", "http://museum.org/"],
    ["en", "https://museum.org/"],
  ]) {
    const entity = {
      ...museum,
      claims: {
        ...museum.claims,
        P856: [claim(website)],
        P571: [claim(date("1993-00-00", 9))],
      },
    };
    const lookup = { query: { search: [{ ns: 0, title: "Q1" }] } };
    const hydrated = { entities: { Q1: entity } };
    const responses = [
      { query: { pages: [{ pageprops: { wikibase_item: "Q1" } }] } },
      hydrated,
      lookup,
      hydrated,
      lookup,
      hydrated,
      { error: { code: "cirrussearch-too-busy-error" } },
    ];
    const { scope, select } = discoverySearchHarness(
      async () => response(responses.shift()),
      lang,
    );
    const input = select("input");
    const finding = select("#single-finding");
    input.value = "51,0";
    await scope.searchWalk(true);
    assert.equal(finding.hidden, true);
    select("#search-nearby-wikidata").fire("click");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(finding.hidden, false);
    assert.match(
      select("#discovery-status").textContent,
      lang === "tr" ? /en az iki durak/ : /at least two stops/,
    );
    assert.equal(finding.children[0].textContent, "Museum");
    assert.match(finding.children[1].textContent, /1993/);
    assert.deepEqual(
      finding.children.filter((node) => node.tag === "a").map((a) => a.href),
      [
        "https://www.wikidata.org/wiki/Q1#P571",
        ...(lang === "en" ? [website] : []),
      ],
    );
    assert.equal(vm.runInContext("savedWalks.size", scope), 0);
    assert.equal(vm.runInContext("walk", scope), undefined);
    input.fire("input");
    assert.equal(finding.hidden, true);
    assert.equal(finding.children.length, 0);
    await scope.searchWalk(true, undefined, undefined, [51, 0]);
    assert.equal(finding.hidden, false);
    await scope.searchWalk(true);
    assert.equal(finding.hidden, true);
    assert.equal(finding.children.length, 0);
  }
});

test("saved nearby places reopen in Turkish, deduplicate by item and delete independently", () => {
  const storage = {
    getItem(key) {
      return this[key] ?? null;
    },
    setItem(key, value) {
      this[key] = value;
    },
    removeItem(key) {
      delete this[key];
    },
    "palimpsest.discovery.selected.v2": "Q3-Q4",
    "palimpsest.discovery.place.v1.Q7": "{",
  };
  const english = discoverySearchHarness(undefined, "en", storage);
  const show = (h, id) => {
    h.scope.showSingleFinding({
      id,
      name: "Kurum",
      englishName: "Venue",
      year: "1993",
    });
    return h.select("#single-finding").children.find((n) => n.tag === "button");
  };
  show(english, "Q1").fire("click");
  assert.equal(show(english, "Q1").disabled, true);
  show(english, "Q2").fire("click");
  const turkish = discoverySearchHarness(undefined, "tr", storage);
  const list = turkish.select("#saved-nearby-list");
  assert.equal(list.children.length, 2);
  assert.equal(list.children[0].children[0].textContent, "Kurum");
  assert.equal(
    list.children[0].children[2].href,
    "https://www.wikidata.org/wiki/Q1#P571",
  );
  list.children[0].children.at(-1).fire("click");
  assert.equal(list.children.length, 1);
  assert.equal(storage["palimpsest.discovery.place.v1.Q1"], undefined);
  assert.ok(storage["palimpsest.discovery.place.v1.Q2"]);
  assert.equal(storage["palimpsest.discovery.selected.v2"], "Q3-Q4");
  storage.setItem = () => {
    throw Error("denied");
  };
  const failed = show(turkish, "Q3");
  failed.fire("click");
  assert.match(failed.textContent, /Kaydedilemedi/);
  assert.equal(failed.disabled, false);
  assert.equal(list.children.length, 1);
});

test("waypoint labels round degrees in the page language and retain the exact map pin", () => {
  const stop = { latitude: 51.753008333333334, longitude: 19.477841666666666 };
  for (const [language, label] of [
    ["tr", "Yer koordinatları: 51,75301° · 19,47784°"],
    ["en", "Place coordinates: 51.75301° · 19.47784°"],
  ]) {
    const { scope, select } = discoverySearchHarness(undefined, language);
    const target = select("#place");
    scope.renderWaypoint(stop, undefined, target);
    assert.equal(target.children[0].textContent, label);
    assert.equal(
      target.children[1].href,
      "https://maps.apple.com/place?coordinate=51.753008333333334,19.477841666666666",
    );
  }
});

test("Apple Maps place pins use the same offline stops and send only coordinates on explicit live search", async () => {
  const calls = [];
  const { scope, select } = discoverySearchHarness(async (url) => {
    calls.push(url);
    return response({ query: { pages: [] } });
  });
  vm.runInContext(readWalkScript("discovery-places.js"), scope);
  // Capture the walk handed to the renderer at the normal search entry point.
  let selected;
  scope.openDiscoveryWalk = (walk, local) => {
    selected = { walk, local };
  };
  const metadata = "private-label-" + "x".repeat(150);
  for (const link of [
    "https://maps.apple.com/place?name=" +
      metadata +
      "&coordinate=52.358%2C4.881#private-fragment",
    "https://maps.apple.com/?q=" + metadata + "&ll=52.358,4.881",
    "https://maps.apple.com/?q=52.358,4.881",
    "https://maps.apple.com/?coordinate=52.358,4.881",
  ]) {
    const prior = calls.length;
    select("input").value = link;
    await scope.searchWalk(false);
    assert.equal(calls.length, prior);
    assert.equal(selected.local, true);
    assert.deepEqual(
      Array.from(selected.walk.stops, (stop) => stop.id),
      ["Q224124", "Q1208561"],
    );
    assert.doesNotMatch(JSON.stringify(selected.walk), /private-|maps\.apple/);
    assert.equal(select("input").value, "52.358, 4.881");
    select("input").value = link;
    await scope.searchWalk(true);
    assert.equal(calls.length, prior + 1);
    const url = calls.at(-1);
    assert.equal(url.hostname, "en.wikipedia.org");
    assert.equal(url.searchParams.get("ggscoord"), "52.358|4.881");
    assert.equal(url.searchParams.has("titles"), false);
    assert.doesNotMatch(url.href, /private-|maps\.apple/);
  }
});

test("unsupported and ambiguous links fail locally in both search modes", async () => {
  const calls = [];
  const { scope, select } = discoverySearchHarness((url) => {
    calls.push(url);
    return response({});
  });
  const root = "https://maps.apple.com/";
  for (const value of [
    root + "?ll=52.358,4.881",
    root + "?q=place-name-only",
    root + "?q=place&ll=52.358,4.881&daddr=private",
    root + "?q=1,1&ll=52.358,4.881",
    root + "directions?coordinate=52.358,4.881",
    root + "search?query=pizza&center=52.358,4.881",
    root + "frame?center=52.358,4.881",
    root + "place?address=private",
    root + "place?coordinate=52.358,4.881&coordinate=0,0",
    root + "place?coordinate=91,4.881",
    root + "place?coordinate=52.358,4.881extra",
    root + "place?name=" + "x".repeat(8200) + "&coordinate=52.358,4.881",
    "https://maps.apple/p/private",
    "https://maps.apple.com.example/place?coordinate=52.358,4.881",
    "https://maps.apple.com@elsewhere.example/?q=52.358,4.881",
    "maps.apple.com/?q=private",
    "custom:private",
    "Place https://example.com/private",
    "example.org",
    "x".repeat(121),
  ]) {
    for (const live of [false, true]) {
      select("input").value = value;
      await scope.searchWalk(live);
      assert.match(
        select("#discovery-status").textContent,
        /no usable place pin|too long|valid range|120 characters/,
      );
      assert.equal(calls.length, 0);
    }
  }
});

test("tiny decimal coordinates can be submitted again after pasting a pin", async () => {
  const calls = [];
  const { scope, select } = discoverySearchHarness((url) => {
    calls.push(url);
    return response({ query: { pages: [] } });
  });
  select("input").value =
    "https://maps.apple.com/place?coordinate=0.0000001,-0.0000001";
  await scope.searchWalk(false);
  await scope.searchWalk(true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get("ggscoord"), "1e-7|-1e-7");
});

const wellingtonHistory = [
  {
    id: "Q18216845",
    name: "Enjoy Contemporary Art Space",
    year: "2000",
    latitude: -41.29355,
    longitude: 174.77605,
    history: "https://enjoy.org.nz/lay-in-measures",
    visit: "https://enjoy.org.nz/about/",
    closedOrMoved: "2019",
  },
  {
    id: "Q7015550",
    name: "New Zealand Olympic Museum",
    year: "1998",
    latitude: -41.28518,
    longitude: 174.77839,
    history:
      "https://d3kfd396aa7ex4.cloudfront.net/f/273104/x/a2413589e1/annual-report-2014.pdf#page=7",
    closedOrMoved: "2013",
  },
];

test("live Wellington discovery skips the two documented former pins only", () => {
  for (const { id, latitude, longitude } of wellingtonHistory) {
    const candidate = (qid, lat) =>
      context.culturalStop(
        {
          ...museum,
          id: qid,
          claims: {
            ...museum.claims,
            P571: [claim(date("2000-00-00", 9))],
            P625: [
              claim({
                latitude: lat,
                longitude,
                globe: "http://www.wikidata.org/entity/Q2",
              }),
            ],
          },
        },
        [latitude, longitude],
        today,
      );
    assert.equal(candidate(id, latitude), undefined);
    assert.equal(candidate(id, latitude + 0.0001)?.id, id);
    assert.equal(candidate("Q1", latitude)?.id, "Q1");
  }
});

test("archived Wellington stops retain progress and sources without offering old wayfinding", async () => {
  for (const language of ["tr", "en"]) {
    const { scope, select } = discoverySearchHarness(undefined, language);
    scope.Blob = Blob;
    scope.location.href = "https://example.org/palimpsest/walks/";
    const regular = {
      id: "Q1",
      year: "1900",
      name: "Museum",
      latitude: -41.29,
      longitude: 174.77,
      metres: 1,
    };
    for (const {
      history,
      visit,
      closedOrMoved,
      ...stop
    } of wellingtonHistory) {
      const stored = {
        stops: [
          regular,
          {
            ...stop,
            metres: 200,
            visitorWebsite: "https://example.org/old-address",
          },
        ],
        index: 1,
        revealed: true,
      };
      scope.record = JSON.parse(JSON.stringify(stored));
      vm.runInContext(
        "walk = record; savedWalks.set(walkId(record), record); renderWalk();",
        scope,
      );
      assert.deepEqual(scope.record, stored);
      const panel = select("#discovery-cards");
      const links = panel.children
        .filter((n) => n.tag === "a")
        .map((n) => n.href);
      assert.ok(links.includes(history));
      assert.ok(
        links.includes("https://www.wikidata.org/wiki/" + stop.id + "#P571"),
      );
      assert.ok(
        !links.some(
          (link) => link.includes("maps.apple") || link.includes("old-address"),
        ),
      );
      if (visit) assert.ok(links.includes(visit));
      assert.ok(
        panel.children.some((n) => n.textContent.includes(closedOrMoved)),
      );
      const exported = await fetch(select("#export-walk").href).then(
        (response) => response.json(),
      );
      assert.equal(exported[0].stops[1].siteHistory, history);
      assert.equal(exported[0].stops[1].visitorWebsite, visit);
      assert.equal(exported[0].stops[1].latitude, undefined);
      assert.equal(exported[0].stops[1].longitude, undefined);
      assert.equal(exported[0].stops[1].answer, stop.year);
      assert.equal(exported[0].stops[0].latitude, regular.latitude);
      const next = select("#next-stop");
      next.replaceChildren();
      scope.renderWaypoint(regular, stop, next);
      assert.equal(next.children.length, 2);
      assert.ok(
        next.children.some((n) =>
          n.href?.startsWith("https://maps.apple.com/"),
        ),
      );
      const saved = select("#saved-place");
      saved.replaceChildren();
      scope.findingFacts(saved, stored.stops[1]);
      scope.renderWaypoint(stored.stops[1], undefined, saved);
      assert.ok(saved.children.some((n) => n.href === history));
      assert.ok(
        !saved.children.some(
          (n) =>
            n.href?.includes("maps.apple") || n.href?.includes("old-address"),
        ),
      );
      if (visit) assert.ok(saved.children.some((n) => n.href === visit));
      URL.revokeObjectURL(select("#export-walk").href);
    }
  }
});
