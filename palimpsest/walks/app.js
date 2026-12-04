const storyText = /^en(?:-|$)/i.test(document.documentElement.lang)
  ? (_tr, en) => en
  : (tr) => tr;

// Representative park points from the City of Zürich's Park dataset (WGS84).
const oerlikonParkPoints = {
  "mfo-park": { latitude: 47.412233, longitude: 8.540101 },
  "oerliker-park": { latitude: 47.414868, longitude: 8.537306 },
  wahlenpark: { latitude: 47.416182, longitude: 8.541044 },
};
const parkPointSource = "https://data.stadt-zuerich.ch/dataset/geo_park";

function parkMapURL(point) {
  return (
    "https://maps.apple.com/place?coordinate=" +
    point.latitude +
    "," +
    point.longitude
  );
}

const places = [
  {
    id: "belleville",
    area: "Belleville",
    city: storyText("Paris · Fransa", "Paris · France"),
    title: storyText(
      "Belleville’in yamacında üzüm izleri",
      "Vines on the slopes of Belleville",
    ),
    before: storyText(
      "Belleville’in yamaçlarında üzüm yetiştiriliyordu.",
      "Grapes once grew on the slopes of Belleville.",
    ),
    change: storyText(
      "Mahallenin yamaçlarından birinde Parc de Belleville açıldı.",
      "Parc de Belleville opened on one of those slopes.",
    ),
    now: storyText(
      "Parktaki bağa ve yamaç boyunca uzanan merdivenlere bak.",
      "Look for the vineyard in the park and the steps that run up the hillside.",
    ),
    map: "Parc de Belleville, Paris",
    links: [
      [
        storyText(
          "20. bölge belediyesi · Belleville bağları",
          "20th arrondissement town hall · The vineyards of Belleville",
        ),
        "https://mairie20.paris.fr/pages/a-belleville-des-vignes-depuis-le-8e-siecle-16792",
      ],
      [
        storyText(
          "Paris Belediyesi · Parc de Belleville",
          "City of Paris · Parc de Belleville",
        ),
        "https://www.paris.fr/lieux/parc-de-belleville-1777",
      ],
    ],
  },
  {
    id: "wychwood",
    area: "Wychwood",
    city: storyText("Toronto · Kanada", "Toronto · Canada"),
    title: storyText(
      "Tramvay atölyesinden mahalle mekânına",
      "From streetcar repair barns to a neighbourhood gathering place",
    ),
    before: storyText(
      "1913–1921 arasında inşa edilen hangarlarda tramvaylar onarılıyordu.",
      "Built between 1913 and 1921, the barns housed workshops where Toronto’s streetcars were repaired.",
    ),
    change: storyText(
      "1985’te kullanım dışı kalan yapılar, 2008’de yeni işlevleriyle açıldı.",
      "The barns went out of use in 1985 and reopened for new uses in 2008.",
    ),
    now: storyText(
      "Mahalle etkinliklerine ev sahipliği yapan eski hangarları dışarıdan incele.",
      "Walk around the outside of the former barns, which now host neighbourhood events.",
    ),
    map: "Wychwood Barns, Toronto",
    links: [
      [
        storyText(
          "Wychwood Barns · Yapının tarihçesi",
          "Wychwood Barns · History of the barns",
        ),
        "https://wychwoodbarns.ca/about9ce1bcdb",
      ],
      [
        storyText("DTAH · Dönüşüm projesi", "DTAH · The conversion project"),
        "https://dtah.com/work/artscape-wychwood-barns",
      ],
    ],
  },
  {
    id: "oerlikon",
    area: "Oerlikon",
    city: storyText("Zürich · İsviçre", "Zürich · Switzerland"),
    title: storyText(
      "Sanayi bölgesinden parklar ağına",
      "From an industrial district to a network of parks",
    ),
    before: storyText(
      "Neu-Oerlikon eski bir sanayi alanında gelişti.",
      "Neu-Oerlikon grew on the site of a former industrial district.",
    ),
    change: storyText(
      "Belediye, Wahlenpark’ın açılmasıyla 2005’te bölgenin parklar ağının tamamlandığını duyurdu.",
      "When Wahlenpark opened in 2005, the city announced that the district’s network of parks was complete.",
    ),
    now: storyText(
      "Oerliker Park’taki ağaç dizilerine bak. Mahallenin dönüşümünü belediyenin yürüyüş haritasıyla takip et.",
      "Look for the rows of trees in Oerliker Park. Follow the city’s walking map to see how the neighbourhood has changed.",
    ),
    map: "Oerliker Park, Zürich",
    point: oerlikonParkPoints["oerliker-park"],
    links: [
      [
        storyText(
          "Park noktası · Grün Stadt Zürich",
          "Park map point · Grün Stadt Zürich",
        ),
        parkPointSource,
      ],
      [
        storyText(
          "Zürich Belediyesi · Parklar ağı",
          "City of Zürich · The park network",
        ),
        "https://stored-data.stadt-zuerich.ch/internet/mm/home/mm_05/06_05/050602d.html",
      ],
      [
        storyText(
          "Zürich Belediyesi · Neu-Oerlikon yürüyüş haritası",
          "City of Zürich · Neu-Oerlikon walking map",
        ),
        "https://www.stadt-zuerich.ch/content/dam/web/de/planen-bauen/projekte-und-ausschreibungen/dokumente/gebiets-arealentwicklungen/neu-oerlikon/plan-rundgang-neu-oerlikon-2014.pdf",
      ],
    ],
  },
  {
    id: "hasanpasa-gazhane",
    area: "Hasanpaşa",
    city: storyText("İstanbul · Türkiye", "Istanbul · Türkiye"),
    title: storyText(
      "Gazhaneden mahalle meydanına",
      "From gasworks to a neighbourhood square",
    ),
    before: storyText(
      "1892’de açılan Hasanpaşa Gazhanesi, Anadolu yakasının aydınlatılması için gaz üretiyordu.",
      "When the Hasanpaşa gasworks opened in 1892, it produced gas to light Istanbul’s Asian shore.",
    ),
    change: storyText(
      "Üretim 1993’te sona erdi. Restorasyonun tamamlandığı 2021’de yerleşke bir kültür alanı olarak açıldı.",
      "Production ended in 1993. After restoration, the site opened to the public as a cultural centre in 2021.",
    ),
    now: storyText(
      "Gazometrenin biçimini aklında tut. Bahçedeki heykellerde eski bir sanayi malzemesinin nasıl kullanıldığını ara.",
      "Remember the shape of the gasholder. In the garden, look for an industrial material put to a different use.",
    ),
    map: "Müze Gazhane, Hasanpaşa, Kadıköy, İstanbul",
    links: [
      [
        storyText("Müze Gazhane · tarihçe", "Müze Gazhane · site history"),
        "https://muzegazhane.istanbul/hakkinda/",
      ],
      [
        storyText(
          "Müze Gazhane · bahçe ve mekânlar",
          "Müze Gazhane · garden and venues",
        ),
        "https://muzegazhane.istanbul/mekanlar/",
      ],
    ],
  },
];

const storageKey = "palimpsest-saved-v1";
const savedPlaces = new Set();
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (Array.isArray(ids)) {
    places
      .filter((place) => ids.includes(place.id))
      .forEach((place) => savedPlaces.add(place.id));
  }
} catch {
  // The current session can still hold saved places when storage is disabled.
}

const search = document.querySelector("#search");
const story = document.querySelector("#story");
const navigation = document.querySelector("#places");
const savedButton = document.querySelector("#saved");
const empty = document.querySelector("#empty");
const activePlaceKey = "palimpsest.active-place.v1";
function linkedPlace() {
  return places.find((place) => "#" + place.id === location.hash);
}
const initialPlace = linkedPlace();
let selected = initialPlace?.id;
if (!selected) {
  try {
    const previous = sessionStorage.getItem(activePlaceKey);
    selected = places.find((place) => place.id === previous)?.id;
  } catch {}
}
selected ??= places[0].id;

function rememberPlace() {
  if (selected) {
    try {
      sessionStorage.setItem(activePlaceKey, selected);
    } catch {}
  }
  const linked = linkedPlace();
  if (linked && linked.id !== selected) {
    const address = selected
      ? "#" + selected
      : location.pathname + location.search;
    history.replaceState(history.state, "", address);
  } else if (
    !location.hash &&
    selected &&
    history.state?.palimpsestPlace !== selected
  ) {
    history.replaceState({ ...history.state, palimpsestPlace: selected }, "");
  }
}
let savedOnly = false;
window.addEventListener("palimpsest-nearby-change", updateSavedPlaces);

function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("ı", "i");
}

function updateSavedPlaces() {
  const query = normalize(search.value.trim());
  const list = document.querySelector("#saved-nearby-list");
  let matchingNearby = false;
  for (const entry of list.children) {
    entry.hidden = !normalize(
      entry.querySelector("summary").textContent,
    ).includes(query);
    if (!entry.hidden) matchingNearby = true;
  }
  document.querySelector("#nearby-notebook").hidden = !matchingNearby;
  savedButton.setAttribute("aria-pressed", savedOnly);
  savedButton.textContent =
    storyText("Kaydedilenler (", "Saved places (") +
    (savedPlaces.size + list.childElementCount) +
    ")";
  empty.hidden = navigation.childElementCount > 0 || matchingNearby;
  empty.textContent =
    savedOnly && !query
      ? storyText(
          "Henüz kaydedilen yer yok.",
          "You haven’t saved any places yet.",
        )
      : storyText(
          "Aramana uyan yer bulunamadı.",
          "No places match your search.",
        );
}

function matchesPlace(place, query) {
  return normalize(
    [place.area, place.city, place.title, place.map].join(" "),
  ).includes(query);
}

function render() {
  const query = normalize(search.value.trim());
  const visible = places.filter(
    (place) =>
      (!savedOnly || savedPlaces.has(place.id)) && matchesPlace(place, query),
  );

  if (!visible.some((place) => place.id === selected)) {
    selected = visible[0]?.id;
    rememberPlace();
  }
  navigation.replaceChildren(
    ...visible.map((place) => {
      const button = document.createElement("button");
      button.textContent = place.area;
      button.setAttribute("aria-pressed", place.id === selected);
      button.addEventListener("click", () => {
        selected = place.id;
        rememberPlace();
        render();
        navigation.querySelector('[aria-pressed="true"]')?.focus();
      });
      return button;
    }),
  );
  updateSavedPlaces();

  const place = visible.find((item) => item.id === selected);
  if (!place) {
    story.replaceChildren();
    return;
  }

  const mapURL = place.point
    ? parkMapURL(place.point)
    : "https://maps.apple.com/?q=" + encodeURIComponent(place.map);

  // All interpolated content comes from the bundled, fixed catalogue.
  story.innerHTML = `
    <div class="tag" id="story-place">${place.area} · ${place.city}</div>
    <h2 id="${place.id}" tabindex="-1" aria-describedby="story-place">${place.title}</h2>
    <div class="timeline">
      <section><strong>${storyText("Önce", "Before")}</strong><p>${place.before}</p></section>
      <section><strong>${storyText("Dönüşüm", "What changed")}</strong><p>${place.change}</p></section>
      <section><strong>${storyText("Bugün bak", "Look for this today")}</strong><p>${place.now}</p></section>
    </div>
    <p>${place.links.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("<br>")}</p>
    <div class="actions">
      <a id="story-walk" data-walk="${place.id}" hidden></a>
      <button id="save-place" aria-pressed="${savedPlaces.has(place.id)}">${savedPlaces.has(place.id) ? storyText("Kaydedildi", "Saved") : storyText("Yeri kaydet", "Save place")}</button>
      <a href="${mapURL}" target="_blank" rel="noopener noreferrer">${storyText("Haritada aç", "Open in Maps")}</a>
      <button id="share-story-link">${storyText("Mahalle bağlantısını paylaş", "Share neighborhood link")}</button>
      <button id="share">${storyText("Hikâyeyi kopyala", "Copy story")}</button>
      <span id="result" role="status"></span>
    </div>`;
  story.dispatchEvent(new Event("story-rendered"));

  story.querySelector("#save-place").addEventListener("click", () => {
    if (savedPlaces.has(place.id)) savedPlaces.delete(place.id);
    else savedPlaces.add(place.id);

    let persisted = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify([...savedPlaces]));
    } catch {
      persisted = false;
    }
    render();
    (story.querySelector("#save-place") ?? savedButton).focus();
    if (!persisted && story.querySelector("#result")) {
      story.querySelector("#result").textContent = storyText(
        "Kayıt yalnız bu oturumda saklandı.",
        "Your changes are saved for this session only.",
      );
    }
  });

  const result = story.querySelector("#result");
  const shareLink = story.querySelector("#share-story-link");
  const shareURL = new URL(location.href);
  shareURL.search = "";
  shareURL.username = "";
  shareURL.password = "";
  shareURL.hash = place.id;
  const canLink = ["http:", "https:"].includes(shareURL.protocol);
  shareLink.hidden = !canLink;
  shareLink.addEventListener("click", async () => {
    result.replaceChildren();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: place.title, url: shareURL.href });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    await copyStoryContent(
      shareURL.href,
      storyText("Mahalle bağlantısı kopyalandı.", "Neighborhood link copied."),
      storyText("Kopyalanacak mahalle bağlantısı", "Neighborhood link to copy"),
    );
  });
  story.querySelector("#share").addEventListener("click", async () => {
    const content = [
      place.title,
      place.before,
      place.change,
      place.now,
      ...place.links.map(([label, url]) => label + " " + url),
    ];
    if (canLink) {
      content.push(
        storyText(
          "Mahalle hikâyesi ve yürüyüşü: ",
          "Neighborhood story and walk: ",
        ) + shareURL.href,
      );
    }
    await copyStoryContent(
      content.join("\n"),
      storyText(
        "Hikâye kaynaklarıyla kopyalandı.",
        "Story and sources copied.",
      ),
      storyText("Kopyalanabilir hikâye", "Story and sources to copy"),
    );
  });

  async function copyStoryContent(content, message, label) {
    try {
      await navigator.clipboard.writeText(content);
      result.textContent = message;
    } catch {
      if (!result.isConnected) return;
      const fallback = document.createElement("textarea");
      fallback.value = content;
      fallback.readOnly = true;
      fallback.setAttribute("aria-label", label);
      result.replaceChildren(fallback);
      fallback.focus();
      fallback.select();
    }
  }
}

search.addEventListener("input", render);
savedButton.addEventListener("click", () => {
  savedOnly = !savedOnly;
  search.value = "";
  render();
});
function openStory(place) {
  if (!place) return;
  selected = place.id;
  if (savedOnly && !savedPlaces.has(selected)) savedOnly = false;
  if (!matchesPlace(place, normalize(search.value.trim()))) search.value = "";
  rememberPlace();
  render();
  document.getElementById(selected).focus();
}
window.addEventListener("hashchange", () => {
  const target =
    linkedPlace() ??
    (!location.hash &&
      places.find((place) => place.id === history.state?.palimpsestPlace));
  openStory(target);
});
if (initialPlace) openStory(initialPlace);
else {
  rememberPlace();
  render();
}
