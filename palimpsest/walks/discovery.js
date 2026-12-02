const language =
  document.documentElement?.lang?.split("-")[0] === "en" ? "en" : "tr";
const copy = (tr, en) => (language === "en" ? en : tr);

function sourceName(stop) {
  return language === "en" && typeof stop.englishName === "string"
    ? stop.englishName
    : stop.name;
}

function stopName(stop) {
  return fieldCard(stop)?.name[language] ?? sourceName(stop);
}

function centuryLabel(century) {
  if (language === "tr") return century + ". yüzyıl";
  const rule = new Intl.PluralRules("en", { type: "ordinal" }).select(century);
  const suffix = { one: "st", two: "nd", few: "rd", other: "th" }[rule];
  return century + suffix + " century";
}

const wiki = "https://en.wikipedia.org/w/api.php";
const wikidata = "https://www.wikidata.org/w/api.php";
const venues = new Set([
  "Q33506",
  "Q40357",
  "Q17455058",
  "Q3196771",
  "Q1863818",
  "Q207694",
  "Q856234",
  "Q856584",
]);
const legacyKey = "palimpsest.discovery.last.v1";
const form = document.querySelector("#discover-form");
const status = document.querySelector("#discovery-status");
const panel = document.querySelector("#discovery-cards");
const prefix = "palimpsest.discovery.walk.v2.";
const selectedKey = "palimpsest.discovery.selected.v2";
const library = document.querySelector("#walk-library");
const picker = document.querySelector("#saved-walk");
const download = document.querySelector("#export-walk");
const invitation = document.querySelector("#discovery-invitation");
const invitationLink = document.querySelector("#share-discovery");
const invitationStatus = document.querySelector("#invitation-status");
const savedWalks = new Map();
let walk;

function walkId(item) {
  return item.stops.map((stop) => stop.id).join("-");
}

function validWalk(item) {
  return (
    Array.isArray(item?.stops) &&
    item.stops.length >= 2 &&
    item.stops.length <= 3 &&
    Number.isInteger(item.index) &&
    item.index >= 0 &&
    item.index <= item.stops.length &&
    typeof item.revealed === "boolean" &&
    item.stops.every(
      (s) =>
        s &&
        typeof s.id === "string" &&
        /^Q\d+$/.test(s.id) &&
        typeof s.name === "string" &&
        typeof s.year === "string" &&
        /^\d{4}$/.test(s.year) &&
        Number.isFinite(s.metres),
    )
  );
}

function rememberSelection() {
  try {
    if (walk) localStorage.setItem(selectedKey, walkId(walk));
    else localStorage.removeItem(selectedKey);
  } catch {}
}

function loadLibrary() {
  try {
    for (const key of Object.keys(localStorage).filter((k) =>
      k.startsWith(prefix),
    )) {
      try {
        const item = JSON.parse(localStorage.getItem(key));
        if (validWalk(item) && prefix + walkId(item) === key)
          savedWalks.set(walkId(item), item);
      } catch {}
    }
    walk =
      savedWalks.get(localStorage.getItem(selectedKey)) ??
      savedWalks.values().next().value;
    const legacy = JSON.parse(localStorage.getItem(legacyKey));
    if (validWalk(legacy)) {
      const id = walkId(legacy);
      if (!savedWalks.has(id)) {
        savedWalks.set(id, legacy);
        walk ??= legacy;
        localStorage.setItem(prefix + id, JSON.stringify(legacy));
      }
      localStorage.removeItem(legacyKey);
      rememberSelection();
    }
  } catch {}
}

function renderLibrary() {
  library.hidden = !savedWalks.size;
  prepareDownload(walk);
  updateInvitation();
  picker.replaceChildren();
  for (const [id, item] of savedWalks) {
    const title = item.stops.map(stopName).join(" → ");
    const option = element(
      "option",
      title +
        " · " +
        item.index +
        "/" +
        item.stops.length +
        copy(" tamamlandı", " completed"),
    );
    option.value = id;
    picker.append(option);
  }
  if (walk) picker.value = walkId(walk);
}

picker.addEventListener("change", () => {
  resetSearch();
  clearInvitationHash();
  walk = savedWalks.get(picker.value);
  rememberSelection();
  status.textContent = "";
  renderWalk();
});

document.querySelector("#remove-walk").addEventListener("click", () => {
  if (
    !walk ||
    !window.confirm(
      copy(
        stopName(walk.stops[0]) +
          " ile başlayan yürüyüş ve ilerlemesi bu cihazdan silinsin mi?",
        "Delete the walk starting at " +
          stopName(walk.stops[0]) +
          " and its progress from this device?",
      ),
    )
  )
    return;
  const id = walkId(walk);
  try {
    const old = localStorage.getItem(legacyKey);
    if (old) {
      let legacy;
      try {
        legacy = JSON.parse(old);
      } catch {}
      if (validWalk(legacy) && walkId(legacy) === id)
        localStorage.removeItem(legacyKey);
    }
    localStorage.removeItem(prefix + id);
  } catch {
    status.textContent = copy(
      "Tarayıcı kaydın silinmesine izin vermedi.",
      "Your browser could not delete this saved walk.",
    );
    return;
  }
  resetSearch();
  clearInvitationHash();
  savedWalks.delete(id);
  walk = savedWalks.values().next().value;
  rememberSelection();
  status.textContent = copy("Seçilen yürüyüş silindi.", "Walk deleted.");
  renderWalk();
  (walk ? picker : form.querySelector("input")).focus();
});

class SourceRateLimit extends Error {}
class SparseWalk extends Error {
  constructor(message, center, finding) {
    super(message);
    this.center = center;
    this.finding = finding;
  }
}

async function request(endpoint, query, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    ...query,
    format: "json",
    formatversion: 2,
    origin: "*",
  });
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal,
  });
  if (response.status === 429)
    throw new SourceRateLimit(
      copy(
        "Wikimedia geçici olarak istekleri sınırladı. Biraz bekleyip tekrar dene.",
        "Wikimedia is temporarily limiting requests. Wait a moment and try again.",
      ),
    );
  if (!response.ok)
    throw new Error(
      copy(
        "Kaynak servisine ulaşılamadı.",
        "The source service is unavailable.",
      ),
    );
  const data = await response.json();
  if (data.error?.code === "cirrussearch-too-busy-error")
    throw new SourceRateLimit(
      copy(
        "Wikimedia arama servisi şu anda meşgul. Biraz bekleyip tekrar dene.",
        "Wikimedia search is busy. Wait a moment and try again.",
      ),
    );
  if (data.error)
    throw new Error(
      copy(
        "Kaynak servisi aramayı tamamlayamadı.",
        "The source service could not complete the search.",
      ),
    );
  return data;
}
function distance([lat, lon], point) {
  const rad = Math.PI / 180;
  const hav =
    Math.sin(((point.latitude - lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(point.latitude * rad) *
      Math.sin(((point.longitude - lon) * rad) / 2) ** 2;
  return 12742017.6 * Math.asin(Math.min(1, Math.sqrt(hav)));
}
function hasPin(stop) {
  return (
    Number.isFinite(stop?.latitude) &&
    Math.abs(stop.latitude) <= 90 &&
    Number.isFinite(stop.longitude) &&
    Math.abs(stop.longitude) <= 180
  );
}

const fitzroyGallery = {
  note: copy(
    "CCP’nin Fitzroy’daki eski galerisi buradaydı. Kurum, Ekim 2024’te 404 George Street adresinden ayrıldı.",
    "This is the former site of CCP’s Fitzroy gallery. The institution left 404 George Street in October 2024.",
  ),
  label: copy(
    "CCP · galerinin adres geçmişi",
    "CCP · gallery location history",
  ),
  source: "https://ccp.org.au/about/purpose/",
};
const formerWellingtonSites = {
  Q18216845: {
    latitude: -41.29355,
    longitude: 174.77605,
    note: copy(
      "Enjoy galerisi 2019’da 147 Cuba Street’ten 211 Left Bank’e taşındı. Bu kayıttaki koordinatlar eski adresine ait.",
      "Enjoy moved from 147 Cuba Street to 211 Left Bank in 2019. This record’s coordinates identify its former gallery.",
    ),
    label: copy("Enjoy · galerinin taşınması", "Enjoy · gallery relocation"),
    source: "https://enjoy.org.nz/lay-in-measures",
    visit: "https://enjoy.org.nz/about/",
  },
  Q7015550: {
    latitude: -41.28518,
    longitude: 174.77839,
    note: copy(
      "Yeni Zelanda Olimpiyat Müzesi 2013’te kapandı. Bu kayıt müzenin eski konumunu gösteriyor.",
      "The New Zealand Olympic Museum closed its physical museum in 2013. This record marks its former location.",
    ),
    label: copy(
      "Yeni Zelanda Olimpiyat Komitesi · 2014 yıllık raporu",
      "New Zealand Olympic Committee · 2014 annual report",
    ),
    source:
      "https://d3kfd396aa7ex4.cloudfront.net/f/273104/x/a2413589e1/annual-report-2014.pdf#page=7",
  },
};

function formerWellingtonSite(id, point) {
  const site = formerWellingtonSites[id];
  if (
    site &&
    point?.latitude === site.latitude &&
    point?.longitude === site.longitude
  )
    return site;
}

function visitorSiteForStop(stop) {
  const former = formerWellingtonSite(stop.id, stop);
  return visitorURL(former ? former.visit : stop.visitorWebsite);
}

function formerVisitSite(stop) {
  const wellington = formerWellingtonSite(stop?.id, stop);
  if (wellington) return wellington;
  if (
    stop?.id === "Q5062389" &&
    hasPin(stop) &&
    distance([-37.7972, 144.982], stop) <= 100
  )
    return fitzroyGallery;
}

function renderWaypoint(current, previous, target = panel) {
  if (!hasPin(current) || formerVisitSite(current)) return;
  if (hasPin(previous) && !formerVisitSite(previous)) {
    const metres = Math.round(
      distance([previous.latitude, previous.longitude], current),
    );
    target.append(
      element(
        "p",
        copy(
          `Önceki duraktan kuş uçuşu ${metres} m.`,
          `${metres} m from the previous stop in a straight line.`,
        ),
      ),
    );
  }
  const pin = current.latitude + "," + current.longitude;
  const degrees = new Intl.NumberFormat(language, { maximumFractionDigits: 5 });
  const label = [current.latitude, current.longitude]
    .map((value) => degrees.format(value) + "°")
    .join(" · ");
  const map = element(
    "a",
    copy("Apple Haritalar’da göster", "Open in Apple Maps"),
  );
  map.href = "https://maps.apple.com/place?coordinate=" + pin;
  map.target = "_blank";
  map.rel = "noopener noreferrer";
  target.append(
    element(
      "p",
      (target === panel
        ? copy("Durak koordinatları: ", "Stop coordinates: ")
        : copy("Yer koordinatları: ", "Place coordinates: ")) + label,
    ),
    map,
  );
}

function gregorianDateParts(date) {
  if (
    !date ||
    ![9, 10, 11].includes(date.precision) ||
    ![
      "http://www.wikidata.org/entity/Q1985727",
      "https://www.wikidata.org/entity/Q1985727",
    ].includes(date.calendarmodel)
  )
    return;
  if (typeof date.time !== "string" || date.time.length !== 21) return;
  const parts = /^\+(\d{4})-(\d{2})-(\d{2})T00:00:00Z$/.exec(date.time);
  if (!parts) return;
  const [year, month, day] = parts.slice(1).map(Number);
  if (!year || month > 12) return;
  if (!month) {
    if (date.precision !== 9 || day !== 0) return;
  } else {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day > days[month - 1] || (date.precision === 11 && !day)) return;
  }
  return { year, month, day };
}

function currentStatement(claim, today) {
  const q = claim.qualifiers;
  if (q === undefined) return true;
  if (!q || typeof q !== "object" || Array.isArray(q)) return false;
  for (const key of ["P582", "P585"]) {
    if (key in q && !(Array.isArray(q[key]) && q[key].length === 0))
      return false;
  }
  if (!("P580" in q)) return true;
  if (!Array.isArray(q.P580) || q.P580.length !== 1) return false;
  const snak = q.P580[0];
  if (
    !snak ||
    (snak.property !== undefined && snak.property !== "P580") ||
    (snak.snaktype !== undefined && snak.snaktype !== "value")
  )
    return false;
  const data = snak.datavalue;
  if (!data || (data.type !== undefined && data.type !== "time")) return false;
  const start = data.value;
  const parts = gregorianDateParts(start);
  if (
    !parts ||
    ["before", "after", "timezone"].some(
      (key) => start[key] !== undefined && start[key] !== 0,
    )
  )
    return false;
  const { year, month, day } = parts;
  // A coarse start is known to have passed only after its entire period.
  if (year !== today.getUTCFullYear()) return year < today.getUTCFullYear();
  if (start.precision === 9) return false;
  const currentMonth = today.getUTCMonth() + 1;
  if (month !== currentMonth) return month < currentMonth;
  return start.precision === 11 && day <= today.getUTCDate();
}

function claims(entity, key, today) {
  if (!Array.isArray(entity.claims?.[key])) return [];
  const available = entity.claims[key].filter(
    (c) =>
      c &&
      c.rank !== "deprecated" &&
      c.mainsnak?.datavalue &&
      (key !== "P625" || currentStatement(c, today)),
  );
  const preferred = available.filter((c) => c.rank === "preferred");
  return (preferred.length ? preferred : available).map(
    (c) => c.mainsnak.datavalue.value,
  );
}
function isCulturalVenue(entity) {
  const types = claims(entity, "P31");
  if (types.some((v) => venues.has(v.id))) return true;
  return (
    types.some((v) => v.id === "Q7075") &&
    claims(entity, "P276").some((v) => /^Q[1-9][0-9]*$/.test(v?.id)) &&
    claims(entity, "P791").some((v) => typeof v === "string" && v.trim() !== "")
  );
}
// P518 distinguishes the institution's inception from that of its building.
function venueInceptionYear(entity, today) {
  const types = new Set(claims(entity, "P31").map((value) => value.id));
  const statements = entity.claims?.P571;
  if (!Array.isArray(statements)) return;
  const active = statements.filter((s) => s && s.rank !== "deprecated");
  const scoped = active.filter((s) => {
    const parts = s.qualifiers?.P518;
    return (
      Array.isArray(parts) &&
      parts.length === 1 &&
      venues.has(parts[0]?.datavalue?.value?.id) &&
      types.has(parts[0].datavalue.value.id)
    );
  });
  const eligible = scoped.length
    ? scoped
    : active.filter((s) => !s.qualifiers?.P518);
  const preferred = eligible.filter((s) => s.rank === "preferred");
  const selected = preferred.length ? preferred : eligible;
  if (selected.length !== 1) return;
  const { qualifiers, mainsnak } = selected[0];
  if (
    qualifiers !== undefined &&
    (!qualifiers || typeof qualifiers !== "object" || Array.isArray(qualifiers))
  )
    return;
  if (
    ["P1480", "P1319", "P1326"].some(
      (key) =>
        qualifiers &&
        key in qualifiers &&
        !(Array.isArray(qualifiers[key]) && qualifiers[key].length === 0),
    )
  )
    return;
  if (
    !mainsnak ||
    ![undefined, "value"].includes(mainsnak.snaktype) ||
    ![undefined, "P571"].includes(mainsnak.property) ||
    ![undefined, "time"].includes(mainsnak.datatype) ||
    ![undefined, "time"].includes(mainsnak.datavalue?.type)
  )
    return;
  const date = mainsnak.datavalue?.value;
  const parts = gregorianDateParts(date);
  if (!parts || (date.timezone !== undefined && date.timezone !== 0)) return;
  const { before = 0, after = 0 } = date;
  if (![before, after].every((n) => Number.isSafeInteger(n) && n >= 0)) return;
  const { month } = parts;
  const yearText = date.time.slice(1, 5);
  // The full precision interval must support one year and have elapsed by today (UTC).
  let lastDay;
  if (date.precision === 9) {
    if (before || after) return;
    lastDay = Date.parse(yearText + "-12-31T00:00:00Z");
  } else if (date.precision === 10) {
    if (month - before < 1 || month + after > 12) return;
    const end = new Date(yearText + "-01-01T00:00:00Z");
    end.setUTCMonth(month + after, 0);
    lastDay = end.getTime();
  } else {
    const dayMs = 86_400_000;
    const day = Date.parse(date.time.slice(1));
    if (day - before * dayMs < Date.parse(yearText + "-01-01T00:00:00Z"))
      return;
    lastDay = day + after * dayMs;
    if (lastDay > Date.parse(yearText + "-12-31T00:00:00Z")) return;
  }
  if (lastDay <= today.getTime()) return yearText;
}
function visitorURL(value) {
  if (
    typeof value !== "string" ||
    new TextEncoder().encode(value).length > 2048 ||
    /[\s\\#\x00-\x1f\x7f]/u.test(value)
  )
    return;
  const authority = /^https:\/\/([^/?]+)/i.exec(value)?.[1];
  if (!authority || !/^[a-z0-9.-]+(?::443)?$/i.test(authority)) return;
  try {
    const url = new URL(value);
    const labels = url.hostname.split(".");
    if (
      url.hostname.length > 253 ||
      labels.length < 2 ||
      !labels.every((label) =>
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
      ) ||
      !/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(labels.at(-1)) ||
      /(?:^|\.)(?:arpa|localhost|local|internal|lan|home|localdomain|test|invalid|example|onion|alt)$/.test(
        url.hostname,
      )
    )
      return;
    return url;
  } catch {
    return;
  }
}

function currentVisitorWebsite(entity, today) {
  if (!Array.isArray(entity.claims?.P856)) return;
  const statements = entity.claims.P856.filter((statement) => {
    if (
      !statement ||
      ![undefined, "preferred", "normal"].includes(statement.rank) ||
      !currentStatement(statement, today)
    )
      return false;
    const qualifiers = statement.qualifiers ?? {};
    if (
      Object.keys(qualifiers).some(
        (key) => !["P407", "P580", "P582", "P585"].includes(key),
      )
    )
      return false;
    const languages = qualifiers.P407;
    if (languages === undefined) return true;
    return (
      Array.isArray(languages) &&
      languages.length > 0 &&
      languages.every(
        (snak) =>
          snak &&
          [undefined, "P407"].includes(snak.property) &&
          [undefined, "value"].includes(snak.snaktype) &&
          [undefined, "wikibase-item"].includes(snak.datatype) &&
          [undefined, "wikibase-entityid"].includes(snak.datavalue?.type) &&
          /^Q[1-9]\d*$/.test(snak.datavalue?.value?.id),
      )
    );
  });
  const preferred = statements.filter(
    (statement) => statement.rank === "preferred",
  );
  const values = new Set(
    (preferred.length ? preferred : statements).map(({ mainsnak }) => {
      if (
        !mainsnak ||
        ![undefined, "value"].includes(mainsnak.snaktype) ||
        ![undefined, "P856"].includes(mainsnak.property) ||
        ![undefined, "url"].includes(mainsnak.datatype) ||
        ![undefined, "string"].includes(mainsnak.datavalue?.type)
      )
        return;
      return visitorURL(mainsnak.datavalue?.value)?.href;
    }),
  );
  if (values.size === 1) return values.values().next().value;
}

function culturalStop(entity, center, today = new Date()) {
  if (
    entity.id === "Q6818780" ||
    claims(entity, "P576").length ||
    !isCulturalVenue(entity)
  )
    return;
  const site = claims(entity, "P856").find(
    (s) => typeof s === "string" && /^https?:\/\//i.test(s),
  );
  const points = claims(entity, "P625", today).filter(
    (p) => p?.globe?.endsWith("/Q2") && hasPin(p),
  );
  const year = venueInceptionYear(entity, today);
  const point = points[0];
  if (
    !site ||
    !point ||
    formerWellingtonSite(entity.id, point) ||
    // The former Miller Gallery site closed in spring 2024 (Carnegie Mellon School of Art).
    (entity.id === "Q6859132" && distance([40.4439, -79.9432], point) <= 120) ||
    points.some(
      (p) => p.latitude !== point.latitude || p.longitude !== point.longitude,
    ) ||
    !year
  )
    return;
  const name = entity.labels?.tr?.value ?? entity.labels?.en?.value;
  const metres = distance(center, point);
  if (!name || metres > 900) return;
  const visitorWebsite = currentVisitorWebsite(entity, today);
  return {
    id: entity.id,
    name,
    year,
    metres: Math.round(metres),
    ...(visitorWebsite && { visitorWebsite }),
    ...(entity.labels?.en?.value && entity.labels.en.value !== name
      ? { englishName: entity.labels.en.value }
      : {}),
    latitude: point.latitude,
    longitude: point.longitude,
  };
}
function earthCoordinate(page) {
  const point = page?.coordinates?.[0];
  if (
    !page ||
    page.missing ||
    page.invalid ||
    Object.hasOwn(page.pageprops ?? {}, "disambiguation") ||
    point?.globe !== "earth" ||
    !hasPin({ latitude: point.lat, longitude: point.lon })
  )
    return;
  return [point.lat, point.lon];
}

class UnmatchedDestination extends Error {}

function coordinatePair(text) {
  const pair =
    /^([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)$/i.exec(
      text,
    );
  if (!pair) return;
  const latitude = Number(pair[1]),
    longitude = Number(pair[2]);
  if (!hasPin({ latitude, longitude }))
    throw new Error(
      copy(
        "Koordinatlar geçerli aralığın dışında.",
        "These coordinates are outside the valid range.",
      ),
    );
  return [latitude, longitude];
}

function applePlacePin(input) {
  if (
    !/^https:\/\/maps\.apple\.com(?:\/place)?\/?\?/i.test(input) ||
    /[\\\s]/.test(input)
  )
    return;
  const url = new URL(input);
  const params = url.searchParams;
  if (!["/", "/place", "/place/"].includes(url.pathname)) return;
  // Legacy directions use the root path too. Their map centre can be unrelated.
  if (
    [
      "saddr",
      "daddr",
      "dirflg",
      "source",
      "destination",
      "waypoint",
      "near",
      "sll",
      "query",
    ].some((key) => params.has(key))
  )
    return;
  if (["coordinate", "ll", "q"].some((key) => params.getAll(key).length > 1))
    return;
  const query = params.get("q")?.trim();
  const queryPoint = query && coordinatePair(query);
  let point;
  if (params.has("coordinate")) {
    if (params.has("ll")) return;
    point = coordinatePair(params.get("coordinate").trim());
  } else {
    // A legacy labelled pin uses q for its label and ll for its location.
    if (url.pathname !== "/" || !query) return;
    if (!params.has("ll")) return queryPoint;
    point = coordinatePair(params.get("ll").trim());
  }
  if (
    point &&
    (!queryPoint || point.every((value, i) => value === queryPoint[i]))
  )
    return point;
}

function parseDestination(input) {
  if (input.length > 8192)
    throw new Error(
      copy(
        "Hedef çok uzun. Yer adını veya koordinatlarını gir.",
        "This destination is too long. Enter the place name or coordinates.",
      ),
    );
  const center = coordinatePair(input);
  if (center) return { center };
  // Detect links even without a scheme or when pasted alongside a place name.
  if (
    /[\/\\?#=@%]|[a-z][a-z\d+.\-]*:\S|[\p{L}\d-]+\.[\p{L}]{2,}\b/iu.test(input)
  ) {
    const pin = applePlacePin(input);
    if (pin) return { center: pin };
    throw new Error(
      copy(
        "Bağlantıda tek bir yerin koordinatları bulunamadı. Apple Haritalar’dan enlem ve boylamı kopyala veya yer adını gir.",
        "This link has no usable place pin. Copy the latitude and longitude from Apple Maps, or enter the place name.",
      ),
    );
  }
  if (input.includes("|") || input.length > 120)
    throw new Error(
      copy(
        "Tek bir hedef gir (en fazla 120 karakter).",
        "Enter one destination name (up to 120 characters).",
      ),
    );
  return { name: input };
}

async function destination(input, signal) {
  const data = await request(
    wiki,
    {
      action: "query",
      titles: input,
      redirects: 1,
      prop: "coordinates|pageprops",
      ppprop: "disambiguation",
    },
    signal,
  );
  const pages = data.query?.pages;
  const page = pages?.length === 1 ? pages[0] : undefined;
  const point = earthCoordinate(page);
  if (!point)
    throw new UnmatchedDestination(
      copy(
        "Bu ad için tek bir konum bulunamadı. Bir yer işareti veya koordinat gir.",
        "This name could not be matched to a single location. Enter a landmark or coordinates.",
      ),
    );
  return point;
}

async function searchDestinations(input, signal) {
  const data = await request(
    wiki,
    {
      action: "query",
      generator: "search",
      gsrsearch: input,
      gsrnamespace: 0,
      gsrlimit: 12,
      prop: "coordinates|pageprops",
      ppprop: "disambiguation",
    },
    signal,
  );
  const pages = Array.isArray(data.query?.pages) ? data.query.pages : [];
  const rank = (page) =>
    Number.isInteger(page?.index) ? page.index : Infinity;
  const candidates = [];
  const titles = new Set(),
    ids = new Set();
  for (const page of pages.sort((a, b) => rank(a) - rank(b))) {
    const center = earthCoordinate(page);
    const title = page?.title;
    if (
      !center ||
      page.ns !== 0 ||
      !Number.isSafeInteger(page.pageid) ||
      page.pageid < 1 ||
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 120 ||
      title.includes("|")
    )
      continue;
    const key = title.trim().toLowerCase();
    if (titles.has(key) || ids.has(page.pageid)) continue;
    titles.add(key);
    ids.add(page.pageid);
    candidates.push({ title, center });
    if (candidates.length === 5) break;
  }
  return candidates;
}

async function findWalk(input, signal, offerChoices = false) {
  let center;
  try {
    center = await destination(input, signal);
  } catch (error) {
    if (!(error instanceof UnmatchedDestination) || !offerChoices) throw error;
    const candidates = await searchDestinations(input, signal);
    if (candidates.length) return { candidates };
    throw error;
  }
  return nearbyWalk(center, signal);
}

async function nearbyWalk(center, signal) {
  const nearby = await request(
    wiki,
    {
      action: "query",
      generator: "geosearch",
      ggscoord: center.join("|"),
      ggsradius: 900,
      ggslimit: 30,
      prop: "pageprops",
      ppprop: "wikibase_item",
    },
    signal,
  );
  return walkFromEntities(
    center,
    (nearby.query?.pages ?? []).map((page) => page.pageprops?.wikibase_item),
    signal,
  );
}

async function nearbyWikidataWalk(center, signal) {
  const nearby = await request(
    wikidata,
    {
      action: "query",
      list: "search",
      srsearch: `nearcoord:900m,${center.join(",")} haswbstatement:P571 haswbstatement:P856`,
      srnamespace: 0,
      srlimit: 50,
      srprop: "",
    },
    signal,
  );
  if (!Array.isArray(nearby.query?.search))
    throw new Error(
      copy(
        "Kaynak servisi aramayı tamamlayamadı.",
        "The source service could not complete the search.",
      ),
    );
  const ids = nearby.query.search
    .filter((row) => row?.ns === 0)
    .map((row) => row.title);
  return walkFromEntities(center, ids, signal, true);
}

async function walkFromEntities(
  center,
  candidates,
  signal,
  offerSingleFinding = false,
) {
  const ids = [
    ...new Set(
      candidates.filter(
        (id) => typeof id === "string" && /^Q[1-9]\d*$/.test(id),
      ),
    ),
  ].slice(0, 50);
  if (ids.length) {
    const data = await request(
      wikidata,
      {
        action: "wbgetentities",
        ids: ids.join("|"),
        props: "claims|labels",
        languages: "tr|en",
      },
      signal,
    );
    if (
      !data.entities ||
      typeof data.entities !== "object" ||
      Array.isArray(data.entities)
    )
      throw new Error(
        copy(
          "Kaynak servisi aramayı tamamlayamadı.",
          "The source service could not complete the search.",
        ),
      );
    const today = new Date();
    const stops = ids
      .map((id) =>
        data.entities[id]?.id === id ? data.entities[id] : undefined,
      )
      .filter(Boolean)
      .map((e) => culturalStop(e, center, today))
      .filter(Boolean)
      .sort((a, b) => a.metres - b.metres || a.id.localeCompare(b.id));
    if (stops.length >= 2)
      return { stops: stops.slice(0, 3), index: 0, revealed: false };
    if (offerSingleFinding && stops.length === 1)
      throw new SparseWalk(
        copy(
          "900 metre içinde kaynakla doğrulanan bir yer bulundu. Yürüyüş için en az iki durak gerekiyor.",
          "One documented place was found within 900 metres. A walk needs at least two stops.",
        ),
        center,
        stops[0],
      );
  }
  throw new SparseWalk(
    copy(
      "Bu hedefin 900 metre çevresinde iki kaynaklı kültür durağı bulunamadı.",
      "Fewer than two documented cultural stops were found within 900 metres of this destination.",
    ),
    center,
  );
}
function nearbyCatalogWalk(name, center = coordinatePair(name)) {
  if (center)
    return catalogWalkAt({ latitude: center[0], longitude: center[1] });
  const areas = globalThis.PalimpsestPlaces ?? [];
  const key = name.toLowerCase();
  const area = areas.find((item) =>
    [item.city, item.area].some((name) => name.toLowerCase() === key),
  );
  if (hasPin(area)) return catalogWalkAt(area);
}

function catalogWalkAt(point) {
  const stops = [];
  const seen = new Set();
  for (const region of globalThis.PalimpsestPlaces ?? []) {
    for (const place of region.places) {
      const metres = distance([point.latitude, point.longitude], place);
      if (metres > 900 || seen.has(place.id)) continue;
      seen.add(place.id);
      stops.push({
        id: place.id,
        name: place.card?.name.tr ?? place.name,
        year: place.year,
        latitude: place.latitude,
        longitude: place.longitude,
        metres,
      });
    }
  }
  if (stops.length < 2) return;
  stops.sort((a, b) => a.metres - b.metres || a.id.localeCompare(b.id));
  return {
    stops: stops
      .slice(0, 3)
      .map((stop) => ({ ...stop, metres: Math.round(stop.metres) })),
    index: 0,
    revealed: false,
  };
}

function catalogStop(stop) {
  if (!hasPin(stop)) return;
  for (const region of globalThis.PalimpsestPlaces ?? []) {
    const place = region.places.find(
      (item) =>
        item.id === stop.id &&
        (item.year === stop.year || item.supersededRecordYear === stop.year) &&
        distance([stop.latitude, stop.longitude], item) <= 100,
    );
    if (place) return { region, place };
  }
}

// Invitations identify a route reproducible from a published regional center.
function invitationWalk(id, regions = globalThis.PalimpsestPlaces ?? []) {
  if (!/^Q\d+(?:-Q\d+){1,2}$/.test(id)) return;
  const ids = id.split("-");
  for (const region of regions) {
    if (!ids.every((qid) => region.places.some((place) => place.id === qid)))
      continue;
    const result = catalogWalkAt(region);
    if (result && walkId(result) === id) return result;
  }
}

function updateInvitation() {
  invitation.hidden = true;
  invitationLink.removeAttribute("href");
  invitationStatus.textContent = "";
  if (!walk) return;
  const url = new URL(location.href);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    return;
  const region = catalogStop(walk.stops[0])?.region;
  if (
    !region ||
    !walk.stops.every((stop) => catalogStop(stop)?.region === region)
  )
    return;
  const id = walkId(walk);
  if (!invitationWalk(id, [region])) return;
  invitation.hidden = false;
  url.search = "";
  url.hash = "discover-" + id;
  invitationLink.href = url.href;
}

function clearInvitationHash() {
  if (location.hash.startsWith("#discover-"))
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
}

function openInvitation() {
  if (!location.hash.startsWith("#discover-")) return false;
  const result = invitationWalk(location.hash.slice("#discover-".length));
  if (!result) return false;
  resetSearch();
  selectDiscoveryWalk(result, true);
  status.textContent = copy(
    "Davet yürüyüşü açıldı.",
    "Walk invitation opened.",
  );
  persist();
  const stage = renderWalk();
  stage.tabIndex = -1;
  stage.focus();
  void confirmOfflineDiscovery();
  return true;
}

document
  .querySelector("#copy-discovery")
  .addEventListener("click", async () => {
    const url = invitationLink.getAttribute("href");
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      if (url === invitationLink.getAttribute("href"))
        invitationStatus.textContent = copy(
          "Davet bağlantısı kopyalandı.",
          "Invitation link copied.",
        );
    } catch {
      if (url !== invitationLink.getAttribute("href")) return;
      const field = document.createElement("input");
      field.readOnly = true;
      field.value = url;
      field.setAttribute(
        "aria-label",
        copy("Kopyalanacak davet bağlantısı", "Invitation link to copy"),
      );
      invitationStatus.replaceChildren(
        copy("Seçili bağlantıyı kopyala.", "Copy the selected link."),
        field,
      );
      field.focus();
      field.select();
    }
  });

function fieldCard(stop) {
  return catalogStop(stop)?.place.card;
}

function portableStop(stop, card) {
  if (!card) {
    return {
      name: sourceName(stop),
      observation: copy(
        "Bu durağın başlangıç tarihi Wikidata kaydında yer alıyor.",
        "Wikidata records an inception date for this stop.",
      ),
      source: "https://www.wikidata.org/wiki/" + stop.id + "#P571",
      clue: copy(
        `Kayda göre ${sourceName(stop)} için başlangıç yılı nedir?`,
        `According to the record, in what year did ${sourceName(stop)} begin?`,
      ),
      answer: stop.year,
    };
  }
  const comparison = card.comparisonSource;
  const choice = card.choices[card.answer][language];
  const finding = card.finding[language];
  const answer = finding.startsWith(choice + ".")
    ? finding
    : choice + ". " + finding;
  return {
    name: card.name[language],
    observation: card.observation[language],
    source: card.source,
    clue: card.question[language],
    answer:
      answer +
      (comparison ? "\n" + comparison.name + " · " + comparison.url : ""),
  };
}

// Hash the exact portable content so repeat imports also match the iOS reader.
function portableId(content) {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(content)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return "discovery-" + hash.toString(16).padStart(16, "0");
}

function prepareDownload(item) {
  if (download.href) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  download.hidden = true;
  if (!item) return;
  const matches = item.stops.map(catalogStop);
  const region = matches[0]?.region;
  const sharedRegion =
    region && matches.every((match) => match?.region === region);
  const stops = item.stops.map((stop, index) =>
    portableStop(stop, matches[index]?.place.card),
  );
  const route = {
    name: sharedRegion
      ? region.area
      : stops[0].name + copy(" yürüyüşü", " walk"),
    city: sharedRegion
      ? region.city
      : copy("Şehir belirtilmedi", "City unspecified"),
    title: copy(
      `${stops.length} duraklı keşif yürüyüşü`,
      `${stops.length}-stop discovery walk`,
    ),
    walk: stops.map((stop) => stop.name).join(" → "),
    stops,
  };
  const id = portableId(JSON.stringify(route));
  // Add optional wayfinding details after deriving the established library identity.
  route.stops = stops.map((stop, index) => {
    const place = item.stops[index];
    const formerSite = formerVisitSite(place);
    const visitorWebsite = visitorSiteForStop(place)?.href;
    return {
      ...stop,
      ...(formerSite && { siteHistory: formerSite.source }),
      ...(!formerSite &&
        hasPin(place) && {
          latitude: place.latitude,
          longitude: place.longitude,
        }),
      ...(visitorWebsite && { visitorWebsite }),
    };
  });
  const file = new Blob([JSON.stringify([{ id, ...route }])], {
    type: "application/json",
  });
  if (file.size > 262144 || stops.some((stop) => !stop.name.trim())) {
    status.textContent = copy(
      "Bu yürüyüş iPhone dosya biçimine aktarılamıyor.",
      "This walk cannot be exported in the iPhone file format.",
    );
    return;
  }
  download.href = URL.createObjectURL(file);
  download.download = id + ".json";
  download.hidden = false;
}

function citation(title, url) {
  const source = element("a", title);
  source.href = url;
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  return source;
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function button(text, action) {
  const node = element("button", text);
  node.addEventListener("click", action);
  return node;
}
function persist() {
  try {
    localStorage.setItem(prefix + walkId(walk), JSON.stringify(walk));
    rememberSelection();
  } catch {
    status.textContent = copy(
      "Tarayıcı kayda izin vermedi. Kartlar bu sekmede kullanılabilir.",
      "Your browser could not save this walk. You can still use the cards in this tab.",
    );
  }
}
function updateStage() {
  persist();
  const stage = renderWalk();
  stage.tabIndex = -1;
  stage.focus();
}
function renderWalk() {
  globalThis.PalimpsestListening?.stop();
  renderLibrary();
  if (!walk) {
    panel.replaceChildren();
    return;
  }
  const current = walk.stops[walk.index];
  if (!current) {
    const heading = element("h3", copy("Yürüyüş tamamlandı", "Walk complete"));
    panel.replaceChildren(
      heading,
      element(
        "p",
        walk.stops
          .map(
            (s) =>
              fieldCard(s)?.name[language] ?? sourceName(s) + " · " + s.year,
          )
          .join(" / "),
      ),
      button(copy("Kartları yeniden aç", "Start the walk again"), () => {
        walk.index = 0;
        walk.revealed = false;
        updateStage();
      }),
    );
    return heading;
  }
  const effectiveYear = (stop) => catalogStop(stop)?.place.year ?? stop.year;
  const other = walk.stops.find(
    (s) => effectiveYear(s) !== effectiveYear(current),
  );
  const card = fieldCard(current);
  const source = citation(
    copy("Wikidata · başlangıç kaydı", "Wikidata · inception record"),
    "https://www.wikidata.org/wiki/" + current.id + "#P571",
  );
  let stage = element("h3", card?.name[language] ?? sourceName(current));
  const formerSite = formerVisitSite(current);
  let spokenText;
  panel.replaceChildren(
    element(
      "p",
      copy("Durak ", "Stop ") + (walk.index + 1) + " / " + walk.stops.length,
    ),
    stage,
    element(
      "p",
      formerSite?.note ??
        copy(
          `Hedeften kuş uçuşu ${current.metres} m. Yaya erişimini yerinde kontrol et.`,
          `${current.metres} m from the destination in a straight line. Check pedestrian access on site.`,
        ),
    ),
  );
  if (formerSite) panel.append(citation(formerSite.label, formerSite.source));
  if (current.id === "Q170152")
    panel.append(
      element(
        "p",
        copy(
          "Müze, yenileme çalışmaları sonrasında 2029’da yeniden açılmayı planladığını duyurdu. Ziyaretten önce güncel erişim bilgisini kontrol et.",
          "The museum announced a renovation with reopening planned for 2029. Check current access before visiting.",
        ),
      ),
      citation(
        copy(
          "Neue Pinakothek · ziyaret bilgisi",
          "Neue Pinakothek · visitor information",
        ),
        "https://www.pinakothek.de/en/visit",
      ),
    );
  renderWaypoint(current, walk.stops[walk.index - 1]);
  const visitorSite = visitorSiteForStop(current);
  if (visitorSite)
    panel.append(
      citation(
        copy("Kurumun ziyaretçi sitesi", "Institution visitor website") +
          " · " +
          visitorSite.hostname,
        visitorSite.href,
      ),
    );
  if (card) panel.append(element("p", card.observation[language]));
  if (walk.revealed) {
    stage = element(
      "p",
      card?.finding[language] ??
        copy(
          `${sourceName(current)} için kaynakta kayıtlı başlangıç yılı ${current.year}.`,
          `The record dates the start of ${sourceName(current)} to ${current.year}.`,
        ),
    );
    panel.append(stage);
    spokenText =
      stage.textContent +
      " " +
      copy("Kaynak: ", "Source: ") +
      (card
        ? [card.publisher, card.comparisonSource?.name]
            .filter(Boolean)
            .join(", ")
        : "Wikidata");
    if (card) {
      panel.append(citation(card.publisher, card.source));
      if (card.comparisonSource)
        panel.append(
          citation(card.comparisonSource.name, card.comparisonSource.url),
        );
    }
    // The reviewed institution record supplies the date when the open record conflicts.
    if (!catalogStop(current)?.place.supersededRecordYear) panel.append(source);
    panel.append(
      button(
        walk.index + 1 === walk.stops.length
          ? copy("Yürüyüşü bitir", "Finish walk")
          : copy("Sıradaki ipucu", "Next clue"),
        () => {
          walk.index++;
          walk.revealed = false;
          updateStage();
        },
      ),
    );
  } else {
    const year = Number(current.year);
    if (card) {
      spokenText = card.observation[language] + " " + card.question[language];
      panel.append(element("p", card.question[language]));
      const feedback = element("p", "");
      feedback.setAttribute("role", "status");
      card.choices.forEach((choice, index) => {
        panel.append(
          button(choice[language], () => {
            if (index !== card.answer) {
              feedback.textContent = copy(
                "İpucuna tekrar bak. Başka bir yanıt deneyebilirsin.",
                "Read the clue again and try another answer.",
              );
              return;
            }
            walk.revealed = true;
            updateStage();
          }),
        );
      });
      panel.append(feedback);
    } else if (other || year > 0) {
      const century = Math.ceil(year / 100);
      const adjacent =
        year % 100 === 0 || century === 1 ? century + 1 : century - 1;
      const answer = other ? current.year : centuryLabel(century);
      const alternative = other ? effectiveYear(other) : centuryLabel(adjacent);
      const choices = other
        ? [answer, alternative].sort()
        : [Math.min(century, adjacent), Math.max(century, adjacent)].map(
            centuryLabel,
          );
      spokenText = other
        ? copy(
            "Hangi yıl bu kurumun başlangıç kaydına ait?",
            "Which year does the record give for the start of this institution?",
          )
        : copy(
            "Bu kurum hangi yüzyılda ortaya çıktı?",
            "In which century did this institution begin?",
          );
      panel.append(element("p", spokenText));
      const feedback = element("p", "");
      feedback.setAttribute("role", "status");
      for (const choice of choices)
        panel.append(
          button(choice, () => {
            if (choice !== answer) {
              feedback.textContent = other
                ? copy(
                    `Bu tarih ${sourceName(other)} kaydına ait. Tekrar dene.`,
                    `That year belongs to ${sourceName(other)}. Try again.`,
                  )
                : copy(
                    `Kaynakta başlangıç yılı ${current.year}. Bu yıl hangi yüzyıla giriyor?`,
                    `The recorded year is ${current.year}. Which century includes that year?`,
                  );
              return;
            }
            walk.revealed = true;
            updateStage();
          }),
        );
      panel.append(feedback);
    }
    panel.append(
      button(copy("Kaynak kartını aç", "Reveal source card"), () => {
        walk.revealed = true;
        updateStage();
      }),
    );
  }
  if (spokenText && globalThis.PalimpsestListening)
    panel.append(
      PalimpsestListening.control(
        stopName(current) + ". " + spokenText,
        walk.revealed
          ? copy("Kaynak kartını dinle", "Listen to source card")
          : copy("İpucunu dinle", "Listen to clue"),
        stopName(current),
      ),
    );
  return stage;
}
const destinationInput = form.querySelector("input");
const liveButton = form.querySelector('button[value="live"]');
const destinationChoices = document.querySelector("#destination-choices");
let activeSearch;
let retryChoice;
let pendingOfflineWalk;
const catalogButton = document.querySelector("#open-nearby-catalog");
let catalogAlternative;
const wikidataButton = document.querySelector("#search-nearby-wikidata");
let wikidataChoice;
wikidataButton.addEventListener("click", () => {
  if (!wikidataChoice) return;
  const { center, candidate, candidates } = wikidataChoice;
  void searchWalk(true, candidate, candidates, center);
});
catalogButton.addEventListener("click", () => {
  if (!catalogAlternative) return;
  const selected = catalogAlternative;
  resetSearch();
  void openDiscoveryWalk(selected, true);
});

const singleFinding = document.querySelector("#single-finding");
const findingPrefix = "palimpsest.discovery.place.v1.";
const savedFindings = new Map();
let displayedFinding;

function loadFindings() {
  savedFindings.clear();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(findingPrefix)) continue;
      try {
        const stop = JSON.parse(localStorage.getItem(key));
        if (
          /^Q[1-9]\d*$/.test(stop?.id) &&
          key === findingPrefix + stop.id &&
          typeof stop.name === "string" &&
          stop.name.trim() &&
          /^\d{4}$/.test(stop.year)
        )
          savedFindings.set(stop.id, stop);
      } catch {}
    }
  } catch {}
}

function findingFacts(target, stop) {
  const place = catalogStop(stop)?.place;
  const correctedYear = place?.supersededRecordYear === stop.year;
  const year = correctedYear ? place.year : stop.year;
  target.append(
    element(
      "p",
      copy(
        `Kaynağa göre kurumun başlangıç yılı ${year}.`,
        `The source dates the institution’s start to ${year}.`,
      ),
    ),
  );
  if (correctedYear)
    target.append(citation(place.card.publisher, place.card.source));
  target.append(
    citation(
      correctedYear
        ? copy("Wikidata · kurum kaydı", "Wikidata · institution record")
        : copy("Wikidata · başlangıç kaydı", "Wikidata · inception record"),
      "https://www.wikidata.org/wiki/" +
        stop.id +
        (correctedYear ? "" : "#P571"),
    ),
  );
  const former = formerWellingtonSite(stop.id, stop);
  if (former)
    target.append(
      element("p", former.note),
      citation(former.label, former.source),
    );
  const grohman = stop.id === "Q16579939";
  const site = grohman
    ? visitorURL("https://mkalodz.pl/lokalizacja/willa-grohmana/")
    : visitorSiteForStop(stop);
  if (grohman)
    target.append(
      element(
        "p",
        copy(
          "2 Aralık 2026’da müze, Grohman Villası için tadilat bildiriyordu. Gitmeden önce müzenin sayfasını kontrol et.",
          "On 2 December 2026 the museum reported renovation work at Grohman Villa. Check the museum’s page before visiting.",
        ),
      ),
    );
  if (site)
    target.append(
      citation(
        copy("Kurumun ziyaretçi sitesi", "Institution visitor website") +
          " · " +
          site.hostname,
        site.href,
      ),
    );
}

function renderFindings() {
  const list = document.querySelector("#saved-nearby-list");
  list.replaceChildren();
  document.querySelector("#nearby-notebook").hidden = !savedFindings.size;
  for (const stop of savedFindings.values()) {
    const details = document.createElement("details");
    details.append(element("summary", stopName(stop)));
    findingFacts(details, stop);
    renderWaypoint(stop, undefined, details);
    const remove = button(copy("Kaydı kaldır", "Remove saved place"), () => {
      try {
        localStorage.removeItem(findingPrefix + stop.id);
      } catch {
        remove.textContent = copy(
          "Kaldırılamadı. Tekrar dene",
          "Could not remove. Try again",
        );
        return;
      }
      savedFindings.delete(stop.id);
      renderFindings();
      if (displayedFinding?.id === stop.id) showSingleFinding(displayedFinding);
      (
        list.querySelector("summary") ?? document.querySelector("#saved")
      ).focus();
    });
    details.append(remove);
    list.append(details);
  }
  window.dispatchEvent(new Event("palimpsest-nearby-change"));
}

function showSingleFinding(stop) {
  displayedFinding = stop;
  singleFinding.replaceChildren(element("h3", stopName(stop)));
  findingFacts(singleFinding, stop);
  const saved = savedFindings.has(stop.id);
  const save = button(
    saved ? copy("Kaydedildi", "Saved") : copy("Yeri kaydet", "Save place"),
    () => {
      try {
        localStorage.setItem(findingPrefix + stop.id, JSON.stringify(stop));
      } catch {
        save.textContent = copy(
          "Kaydedilemedi. Tekrar dene",
          "Could not save. Try again",
        );
        return;
      }
      savedFindings.set(stop.id, stop);
      renderFindings();
      showSingleFinding(stop);
      singleFinding.querySelector('a[href="#nearby-notebook"]').focus();
    },
  );
  save.disabled = saved;
  singleFinding.append(save);
  if (saved) {
    const link = element("a", copy("Kayıtlı yerleri aç", "Open saved places"));
    link.href = "#nearby-notebook";
    link.addEventListener("click", () => {
      const search = document.querySelector("#search");
      if (search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input"));
      }
    });
    singleFinding.append(link);
  }
  singleFinding.hidden = false;
}

function resetSearch() {
  pendingOfflineWalk = undefined;
  if (
    activeSearch ||
    retryChoice ||
    catalogAlternative ||
    wikidataChoice ||
    !singleFinding.hidden ||
    !destinationChoices.hidden
  )
    status.textContent = "";
  displayedFinding = undefined;
  singleFinding.hidden = true;
  singleFinding.replaceChildren();
  activeSearch?.abort();
  activeSearch = undefined;
  retryChoice = undefined;
  catalogAlternative = undefined;
  wikidataChoice = undefined;
  wikidataButton.hidden = true;
  catalogButton.hidden = true;
  liveButton.disabled = false;
  destinationChoices.hidden = true;
  destinationChoices.querySelector(".actions").replaceChildren();
}

function showChoices(candidates, message = "") {
  for (const candidate of candidates) {
    const { title, center } = candidate;
    const choice = button(
      title + " · " + center.map((value) => value.toFixed(4)).join(", "),
      () => {
        if (!destinationChoices.contains(choice)) return;
        destinationInput.value = title;
        searchWalk(true, candidate, candidates);
      },
    );
    choice.type = "button";
    destinationChoices.querySelector(".actions").append(choice);
  }
  status.textContent =
    message +
    copy(
      "Yürüyüşü hangi yerin yakınında arayalım?",
      "Which place should the walk start near?",
    );
  destinationChoices.hidden = false;
  destinationChoices.querySelector("h3").focus();
}
destinationInput.addEventListener("input", resetSearch);
const offlineCoverage = document.querySelector("#offline-coverage");
const offlineAreas = document.querySelector("#offline-areas");
for (const region of globalThis.PalimpsestPlaces ?? []) {
  const choice = button(region.city + " · " + region.area, () => {
    destinationInput.value = region.area;
    form.requestSubmit(form.querySelector('button[value="offline"]'));
  });
  choice.type = "button";
  choice.dataset.area = region.area;
  offlineAreas.append(choice);
}
loadFindings();
renderFindings();
window.addEventListener("storage", (event) => {
  if (event.key !== null && !event.key.startsWith(findingPrefix)) return;
  loadFindings();
  renderFindings();
  if (displayedFinding) showSingleFinding(displayedFinding);
});
loadLibrary();
if (!openInvitation()) renderWalk();
window.addEventListener("hashchange", openInvitation);
invitationLink.addEventListener("click", (event) => {
  if (
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    location.href === invitationLink.href
  ) {
    event.preventDefault();
    openInvitation();
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const live = event.submitter?.value === "live";
  const retry =
    live && retryChoice?.candidate.title === destinationInput.value.trim()
      ? retryChoice
      : undefined;
  await searchWalk(live, retry?.candidate, retry?.candidates);
});

function selectDiscoveryWalk(result, local) {
  const id = walkId(result);
  const previous = savedWalks.get(id);
  if (local && previous) {
    result.stops.forEach((stop, index) => {
      const visitorWebsite = visitorURL(
        previous.stops[index].visitorWebsite,
      )?.href;
      if (visitorWebsite) stop.visitorWebsite = visitorWebsite;
    });
  }
  walk = previous
    ? { ...result, index: previous.index, revealed: previous.revealed }
    : result;
  savedWalks.set(id, walk);
}

async function confirmOfflineDiscovery() {
  if (!("serviceWorker" in navigator)) return;
  const selected = walk;
  pendingOfflineWalk = selected;
  const isCurrent = () => walk === selected && pendingOfflineWalk === selected;
  try {
    await verifyOfflineWalkPack();
    if (
      isCurrent() &&
      localStorage.getItem(prefix + walkId(selected)) ===
        JSON.stringify(selected)
    ) {
      status.textContent += copy(
        " Yürüyüş bu cihazda çevrimdışı açılabilir.",
        " This walk is available offline on this device.",
      );
    }
  } catch {
    if (isCurrent())
      status.textContent += copy(
        " Sayfanın çevrimdışı açılışı doğrulanamadı.",
        " Offline access could not be verified.",
      );
  }
}

async function openDiscoveryWalk(result, local) {
  clearInvitationHash();
  selectDiscoveryWalk(result, local);
  status.textContent = copy(
    (local ? "Çevrimdışı katalogda " : "Canlı kaynaklardan ") +
      walk.stops.length +
      " durak bulundu.",
    `Found ${walk.stops.length} stops ${local ? "in the offline catalog" : "from live sources"}.`,
  );
  persist();
  const stage = renderWalk();
  offlineCoverage.open = false;
  stage.tabIndex = -1;
  stage.focus({ preventScroll: true });
  panel.scrollIntoView({ block: "start" });
  await confirmOfflineDiscovery();
}

async function searchWalk(live, candidate, candidates, wikidataCenter) {
  globalThis.PalimpsestListening?.stop();
  resetSearch();
  const value = destinationInput.value.trim();
  if (!value) return;
  let input;
  try {
    input = parseDestination(value);
  } catch (error) {
    status.textContent = error.message;
    return;
  }
  if (input.center) destinationInput.value = input.center.join(", ");
  const local = live ? undefined : nearbyCatalogWalk(input.name, input.center);
  if (!live && !local) {
    offlineCoverage.open = true;
    status.textContent = copy(
      "Bu hedef için çevrimdışı yürüyüş bulunamadı. Listeden bir bölge seçebilir veya canlı kaynaklarda arayabilirsin.",
      "No offline walk was found here. Choose a listed area or search live sources.",
    );
    return;
  }
  destinationInput.blur();
  liveButton.disabled = true;
  status.textContent = copy(
    "Yakındaki kurumlar ve tarih kayıtları aranıyor…",
    "Looking for nearby institutions and historical records…",
  );
  const controller = new AbortController();
  activeSearch = controller;
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const result =
      local ??
      (await (wikidataCenter
        ? nearbyWikidataWalk(wikidataCenter, controller.signal)
        : candidate
          ? nearbyWalk(candidate.center, controller.signal)
          : input.center
            ? nearbyWalk(input.center, controller.signal)
            : findWalk(input.name, controller.signal, true)));
    if (activeSearch !== controller) return;
    if (result.candidates) {
      showChoices(result.candidates);
      return;
    }
    await openDiscoveryWalk(result, Boolean(local));
  } catch (error) {
    if (activeSearch !== controller) return;
    const center =
      wikidataCenter ??
      (error instanceof SparseWalk ? error.center : undefined);
    if (error instanceof SparseWalk && error.finding)
      showSingleFinding(error.finding);
    if (center) {
      if (!wikidataCenter || !(error instanceof SparseWalk)) {
        wikidataChoice = { center, candidate, candidates };
        wikidataButton.hidden = false;
      }
      const [latitude, longitude] = center;
      catalogAlternative = catalogWalkAt({ latitude, longitude });
      catalogButton.hidden = !catalogAlternative;
    }
    if (
      candidate &&
      (error instanceof SparseWalk || error instanceof SourceRateLimit)
    ) {
      const remaining =
        error instanceof SparseWalk
          ? candidates.filter((item) => item !== candidate)
          : candidates;
      if (error instanceof SourceRateLimit)
        retryChoice = { candidate, candidates };
      if (remaining.length) {
        showChoices(remaining, error.message + " ");
        return;
      }
    }
    status.textContent = controller.signal.aborted
      ? copy(
          "Arama zaman aşımına uğradı. Bağlantıyı kontrol edip tekrar dene.",
          "The search timed out. Check your connection and try again.",
        )
      : error instanceof TypeError
        ? copy("Bağlantı kurulamadı.", "Could not connect.")
        : error.message;
  } finally {
    clearTimeout(timer);
    if (activeSearch === controller) {
      activeSearch = undefined;
      liveButton.disabled = false;
    }
  }
}
