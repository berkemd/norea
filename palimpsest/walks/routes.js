const walkText = /^en(?:-|$)/i.test(document.documentElement.lang)
  ? (_tr, en) => en
  : (tr) => tr;

const walks = [
  {
    id: "belleville",
    name: "Belleville",
    city: "Paris",
    title: walkText("Yokuşun hafızası", "Clues on the Belleville hillside"),
    color: "#a14961",
    stops: [
      [
        walkText("Rue Vilin izi", "Traces of Rue Vilin"),
        walkText(
          "Eski Rue Vilin’in izini takip ederek sokağın parkla kurduğu ilişkiyi oku.",
          "Follow the line of the old Rue Vilin. Where can you still see how the street and the park fit together?",
        ),
        "https://www.paris.fr/dossiers/en-remontant-la-rue-vilin-254",
        "rue-vilin",
      ],
      [
        walkText(
          "Parc de Belleville bağı",
          "The vineyard in Parc de Belleville",
        ),
        walkText(
          "Yamaçtaki bağa bak ve bugünkü parkta geçmişin hangi kullanımının sürdüğünü bul.",
          "Look at the vines on the hillside. What do they tell you about how this land was once used?",
        ),
        "https://mairie20.paris.fr/pages/a-belleville-des-vignes-depuis-le-8e-siecle-16792",
        "vineyard",
      ],
      [
        walkText("Rue Piat seyir noktası", "The Rue Piat viewpoint"),
        walkText(
          "Yamaçtan yukarı çık. Seyir noktasında, az önce geçtiğin eğimin manzarayı nasıl oluşturduğunu karşılaştır.",
          "Continue uphill to the viewpoint. Look back at the slope you just climbed. How does it shape the view?",
        ),
        "https://www.paris.fr/lieux/parc-de-belleville-1777",
        "viewpoint",
      ],
    ],
    walk: walkText(
      "Park içinden yukarı ilerle. Merdivenli ve eğimli bölümler var.",
      "Walk uphill through the park. The route includes steps and sloping paths.",
    ),
  },
  {
    id: "wychwood",
    name: "Wychwood",
    city: "Toronto",
    title: walkText(
      "Tramvaydan mahalleye",
      "From streetcars to neighborhood life",
    ),
    color: "#9d521e",
    stops: [
      [
        walkText("601 Christie Street", "601 Christie Street"),
        walkText(
          "Christie Street tarafında hangarların kısa uçlarına bak. Buradan başlayıp çatıların hangi yönde uzandığını gözünle izle.",
          "From Christie Street, face the ends of the barns. Trace the rooflines away from you.",
        ),
        "https://www.toronto.ca/legdocs/mmis/2007/te/bgrd/backgroundfile-4913.pdf",
        "barn-entrance",
        {
          question: walkText(
            "Tramvayların bakıma girdiği hangarlar nasıl sıralanmış?",
            "How are the barns that once took in streetcars for repairs arranged?",
          ),
          choices: [
            walkText(
              "Bir avlunun çevresinde halka halinde",
              "In a ring around a courtyard",
            ),
            walkText("Yan yana, uzun ve paralel", "In long, parallel rows"),
          ],
          answer: 1,
          finding: walkText(
            "İlk iki hangar 1913 ve 1916’da yapıldı. Artan tramvay filosuna yer açmak için 1921’de yanlarına üç hangar daha eklendi.",
            "The first two barns went up in 1913 and 1916. Three more were built alongside them in 1921, giving the streetcar fleet more room.",
          ),
        },
      ],
      [
        walkText("Kapalı sokak", "Covered street"),
        walkText(
          "2 numaralı hangarın girişinde dur. Kapılar kapalıysa dışarıda kal. Önünde uzanan hangarda iki uç arasında yürüyen insanları hayal et.",
          "Stand outside the entrance to Barn 2. If the doors are shut, stay here. Picture people walking from one end of this barn to the other.",
        ),
        "https://dtah.com/work/artscape-wychwood-barns",
        "repair-barns",
        {
          question: walkText(
            "Eski onarım alanında yürürken bugün hangisine rastlayabilirsin?",
            "What might you pass as you walk through the former repair hall today?",
          ),
          choices: [
            walkText(
              "Kapalı sokakta pazar tezgâhlarına",
              "Market stalls along a covered street",
            ),
            walkText(
              "Sırada bakım bekleyen tramvaylara",
              "Streetcars waiting for repairs",
            ),
          ],
          answer: 0,
          finding: walkText(
            "1913’ten kalan bu hangar bir uçtan öbürüne geçit veriyor. Aynı uzun mekânda pazar kurulabiliyor, sergi ve mahalle buluşmaları düzenlenebiliyor.",
            "The 1913 barn became a passage through the complex. Its length also makes room for markets, exhibitions and neighbourhood gatherings.",
          ),
        },
      ],
      [
        walkText("Wychwood Barns Park", "Wychwood Barns Park"),
        walkText(
          "Parktan 5 numaralı hangarın açık hava geçidine bak. Başını kaldırıp yol boyunca aynı aralıklarla tekrarlanan yapı izini ara.",
          "From the park, look towards the open-air walkway at Barn 5. Look up and follow the repeating shapes along the path.",
        ),
        "https://www.toronto.ca/city-government/planning-development/construction-new-facilities/park-facility-projects/wychwood-barns-park-barn-5-repairs/",
        "barns-park",
        {
          question: walkText(
            "Eski hangarın nerede uzandığını bugün hangi iz gösteriyor?",
            "What still traces the line of the former barn?",
          ),
          choices: [
            walkText(
              "Bir sıra kemerli tuğla kapı",
              "A row of arched brick doorways",
            ),
            walkText("Bir sıra beton sütun", "A row of concrete columns"),
          ],
          answer: 1,
          finding: walkText(
            "5 numaralı hangarın beton sütunları artık açık hava yolunu sınırlıyor. Belediye bu sütunları onardı. Parktan bakınca eski hangarın doğrultusunu hâlâ seçebilirsin.",
            "The concrete columns of Barn 5 now line an outdoor path. The city repaired them, leaving the course of the old barn visible from the park.",
          ),
        },
      ],
    ],
    walk: walkText(
      "Aynı yapı ve park çevresi. Kapalı geçit erişilemiyorsa kamusal dış alandan devam et.",
      "Walk around the barns and park. Stay outside if the covered street is closed.",
    ),
  },
  {
    id: "oerlikon",
    name: "Oerlikon",
    city: "Zürich",
    title: walkText(
      "Sanayinin üç yeşil izi",
      "Three parks on former industrial land",
    ),
    color: "#376449",
    stops: [
      [
        "MFO-Park",
        walkText(
          "Tırmanıcı bitkilerin kapladığı çelik yapıya bak. Eski fabrika alanına yapılan parkın biçimini incele.",
          "Find the frame covered in climbing plants.",
        ),
        "https://www.stadt-zuerich.ch/de/stadtleben/sport-und-erholung/park-und-gruenanlagen/mfo-park.html",
        "mfo-park",
        {
          point: oerlikonParkPoints["mfo-park"],
          question: walkText(
            "Tırmanıcı bitkileri yerden yukarıda taşıyan nedir?",
            "What holds the planting above ground?",
          ),
          choices: [
            walkText("Çelik iskelet", "A steel frame"),
            walkText("Taş su kemeri", "A stone aqueduct"),
          ],
          answer: 0,
          finding: walkText(
            "Park eski Maschinenfabrik Oerlikon alanında. Tırmanıcı bitkiler fabrikanın ölçeğini çağrıştıran çelik iskeleti sarıyor.",
            "The park occupies the former Maschinenfabrik Oerlikon site. Climbers cover a steel frame that recalls the scale of the factory.",
          ),
        },
      ],
      [
        "Oerliker Park",
        walkText(
          "Ağaç sıralarının arasından yukarı bak. Mavi kuleyi ve alçaktaki kırmızı pavyonu bul. Hangisi eski sanayi siluetini hatırlatıyor?",
          "Look up through the rows of trees. Find the blue tower and the low red pavilion. Which one echoes the old industrial skyline?",
        ),
        "https://www.stadt-zuerich.ch/de/stadtleben/sport-und-erholung/park-und-gruenanlagen/oerliker-park.html",
        "oerliker-park",
        {
          point: oerlikonParkPoints["oerliker-park"],
          question: walkText(
            "Tasarımcılar eski fabrika bacalarını hangi yapıyla hatırlattı?",
            "Which structure recalls the factory chimneys?",
          ),
          choices: [
            walkText("Kırmızı pavyon", "The red pavilion"),
            walkText("Mavi seyir kulesi", "The blue lookout tower"),
          ],
          answer: 1,
          finding: walkText(
            "Seyir kulesinin silueti, mahallede eskiden yükselen fabrika bacalarını hatırlatıyor. Şehir, parkı 2001’de açtı.",
            "The lookout tower recalls the tall chimneys that once rose above the factories. The park opened in 2001.",
          ),
          approach: walkText(
            "MFO-Park’tan kuş uçuşu yaklaşık 361 m kuzeybatıda.",
            "About 361 m northwest of MFO-Park in a straight line.",
          ),
        },
      ],
      [
        "Wahlenpark",
        walkText(
          "Ihlamurlar boyunca uzanan mavi oturma şeridine bak. Yüzeyini oluşturan küçük parçaları seçebiliyor musun?",
          "Follow the blue seat beside the lime trees with your eyes. Look for the individual pieces in its surface.",
        ),
        "https://www.stadt-zuerich.ch/content/dam/stzh/ted/Deutsch/gsz_2/publikationen/natur-erleben/park-und-gruenanlagen/bauprojekte-abgeschlossen/A4-wahlenpark.pdf",
        "wahlenpark",
        {
          point: oerlikonParkPoints["wahlenpark"],
          question: walkText(
            "Bu oturma şeridini oluşturan mavi parçalar hangi malzemeden?",
            "What are the blue pieces of the seat made of?",
          ),
          choices: [
            walkText("Cam tuğla", "Glass blocks"),
            walkText("Sırlı seramik karo", "Glazed ceramic tiles"),
          ],
          answer: 0,
          finding: walkText(
            "Eski akümülatör fabrikasının yerindeki bu parkta oturma şeridi 160 metre uzanıyor. Belediye, yapımında 7.000’den fazla mavi cam tuğla kullanıldığını kaydediyor.",
            "This park occupies the former battery factory site. The city records more than 7,000 blue glass blocks in the 160-metre seat along the promenade.",
          ),
          approach: walkText(
            "Oerliker Park’tan kuş uçuşu yaklaşık 317 m kuzeydoğuda.",
            "About 317 m northeast of Oerliker Park in a straight line.",
          ),
        },
      ],
    ],
    walk: walkText(
      "İşaretler belediyenin park konumlarını gösterir. Parklar arasında kamuya açık sokakları kullan. Girişler ve yaya yolları seçtiğin yaklaşıma göre değişir.",
      "Pins mark the parks in the city’s register. Use public streets between them. Entrances and walking routes depend on your approach.",
    ),
  },
  {
    id: "hasanpasa-gazhane",
    name: "Hasanpaşa · Müze Gazhane",
    city: "İstanbul",
    title: walkText(
      "Bir gaz fabrikasından geriye ne kalır?",
      "What remains of a gasworks?",
    ),
    color: "#825030",
    stops: [
      [
        walkText("Gazometre", "The gasholder"),
        walkText(
          "Gazometrenin dış kenarını gözünle izle. Birkaç adım yana kayınca yapının arkada kalan kısmını da hayal etmek kolaylaşıyor. Tabanını kuşbakışı çizeceğini düşün.",
          "Follow the outer edge of the gasholder with your eyes. Take a few steps to one side and imagine how the outline continues behind it. Picture drawing its base from above.",
        ),
        "https://dergipark.org.tr/tr/download/article-file/1342970#page=8",
        "gasholder",
        {
          question: walkText(
            "Kâğıda hangi şekli çizerdin?",
            "Which shape would you draw?",
          ),
          choices: [
            walkText("Bir dikdörtgen", "A rectangle"),
            walkText("Bir çember", "A circle"),
            walkText("Bir üçgen", "A triangle"),
          ],
          answer: 1,
          finding: walkText(
            "Çember, burada depolanan havagazından bir iz. Hasanpaşa’nın ilk gazometresinin çapı 26 metreydi. Bahçeye geçerken bu büyük şekli aklında tut. Şimdi tek bir parçaya yakından bakacaksın.",
            "The circle is a clue to the gas once stored here. Hasanpaşa’s first gasholder measured 26 metres across. Keep that broad outline in mind as you head into the garden. Next, you’ll look closely at a single piece.",
          ),
        },
      ],
      [
        walkText("Bahçedeki heykeller", "Garden sculptures"),
        walkText(
          "Bahçede Bülent Çınar’ın Ses Katedrali’ni ara. Yan yana dizilmiş boruların uçlarını gözünle takip et. Boyları değiştikçe heykelin çizgisi de değişiyor. Bir boruyu tek başına düşün.",
          "In the garden, look for Bülent Çınar’s Ses Katedrali (Cathedral of Sound). Follow the tips of the pipes standing side by side. Their different heights give the sculpture its outline. Imagine one pipe on its own.",
        ),
        "https://dergipark.org.tr/tr/download/article-file/2903384#page=7",
        "garden-sculptures",
        {
          question: walkText(
            "Haliç’te çalışan heykeltıraşların bu eserler için seçtiği malzeme hangisiydi?",
            "What did the sculptors working on the Golden Horn use to make these works?",
          ),
          choices: [
            walkText(
              "Artan tersane malzemeleri",
              "Leftover shipyard materials",
            ),
            walkText("Ocaktan yeni kesilmiş taş", "Freshly quarried stone"),
            walkText("Fırınlanmış kil", "Fired clay"),
          ],
          answer: 0,
          finding: walkText(
            "Haliç Tersanesi’nde artan metal, heykeltıraşların elinde yeni bir biçim aldı. Şimdi Gazhane Meydan’a geç. Yanında iki eskiz götürdüğünü düşün. Birinde gazometrenin tabanı, ötekinde boruların çizgisi var.",
            "Metal left over at the Golden Horn shipyard took a new shape in the sculptors’ hands. Head to Gazhane Meydan with two imaginary sketches: the base of the gasholder and the line of the pipes.",
          ),
        },
      ],
      [
        walkText("Gazhane Meydan", "Gazhane Meydan"),
        walkText(
          "Meydanın kenarında durup açık alanı gözden geçir. Burada bir açık hava gösterimi için perde kursan izleyicileri nereye yerleştirirdin? Yanına oturan birine iki eskizini sırayla gösterdiğini düşün.",
          "Stand at the edge of the square and look across the open space. If you set up a screen for an outdoor film, where would you seat the audience? Imagine showing your two sketches, in order, to the person sitting beside you.",
        ),
        "https://kultur.istanbul/muze-gazhane-3-yilini-kutluyor/",
        "gazhane-meydan",
        {
          question: walkText(
            "Hangi iki not, ilk çizimde yapının eski işini, ikincisinde de malzemenin nereden geldiğini anlatır?",
            "Which labels give the building’s old job in your first sketch and the source of the material in your second?",
          ),
          choices: [
            walkText(
              "Su deposu · tersane parçaları",
              "Water storage · shipyard scraps",
            ),
            walkText(
              "Gaz deposu · taş ocağı blokları",
              "Gas storage · quarried blocks",
            ),
            walkText(
              "Gaz deposu · tersane parçaları",
              "Gas storage · shipyard scraps",
            ),
          ],
          answer: 2,
          finding: walkText(
            "Çember gaz deposunun biçimini, borular tersanedeki malzemenin ikinci kullanımını anlatıyor. Meydanın da bir seyir yeri olarak hikâyesi var. Eylül 2023 programında aynı açık alana bir film gösterimi ve birkaç gün sonra bir konser konmuştu.",
            "The circle records the shape of a gas store. The pipes show what became of the shipyard’s scraps. The square has a history as an auditorium too. In September 2023, a film screening and a concert a few days later were both on the programme for this open space.",
          ),
        },
      ],
    ],
    walk: walkText(
      "Müze Gazhane, Kurbağalıdere Caddesi 125, Hasanpaşa. Yerleşke ziyarete açıkken gazometrelerden birini dışarıdan görebileceğin bir yerde başla. Bahçedeki heykellerden geçip Gazhane Meydan’da bitir. Üç ipucunu da açık alanda çözebilirsin.",
      "Start at Müze Gazhane, 125 Kurbağalıdere Caddesi, Hasanpaşa. When the grounds are open, find a spot outside where you can see one of the gasholders. Visit the garden sculptures, then finish at Gazhane Meydan. All three clues can be solved outdoors.",
    ),
  },
];

function publishedStopURL(address, id) {
  const url = new URL(address);
  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !host.includes(".") ||
    /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(host) ||
    /^[\d.]+$/.test(host) ||
    host.includes(":")
  )
    return null;
  url.search = "";
  url.hash = id;
  return url.href;
}

async function verifyOfflineWalkPack() {
  const channel = new MessageChannel();
  let timer;
  try {
    await Promise.race([
      (async () => {
        await navigator.serviceWorker.register("./offline.js");
        const registration = await navigator.serviceWorker.ready;
        const confirmed = new Promise((resolve, reject) => {
          channel.port1.onmessage = ({ data }) =>
            data === true
              ? resolve()
              : reject(new Error("Incomplete offline pack"));
        });
        registration.active.postMessage("check-walk-pack", [channel.port2]);
        await confirmed;
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Offline pack verification timed out")),
          8000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
    channel.port1.close();
    channel.port2.close();
  }
}

// One key per observation lets two tabs add notes without replacing each other's work.
const observationPrefix = "palimpsest.observation.v1.";
const observationDrafts = new Map();
const visitDate = new Intl.DateTimeFormat(document.documentElement.lang, {
  dateStyle: "medium",
  timeStyle: "short",
});

function readObservations(stop) {
  const rows = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(observationPrefix)) continue;
    const separator = key.indexOf(".", observationPrefix.length);
    if (separator === -1) continue;
    const stopID = key.slice(observationPrefix.length, separator);
    if (stop && stop !== stopID) continue;
    const date = new Date(key.slice(separator + 1, separator + 25));
    const text = localStorage.getItem(key);
    if (text && Number.isFinite(date.getTime()))
      rows.push({ key, stopID, date, text });
  }
  return rows.sort((a, b) => b.date - a.date || a.key.localeCompare(b.key));
}

function mountObservations(item, onChange) {
  const stop = item.querySelector("h4").id;
  const prefix = observationPrefix + stop + ".";
  const details = document.createElement("details");
  details.dataset.observations = "";
  details.className = "field-notebook";
  details.innerHTML = `
    <summary>${walkText("Bu duraktaki gözlemlerim", "My observations at this stop")}</summary>
    <div data-observation-list role="list"></div>
    <form>
      <label for="${stop}-observation">${walkText("Bugün burada ne fark ettin?", "What did you notice here today?")}</label>
      <textarea id="${stop}-observation" maxlength="1200" rows="3" aria-describedby="${stop}-privacy" required></textarea>
      <p id="${stop}-privacy">${walkText("Notların bu tarayıcıda kalır. Durağı paylaştığında yalnızca ipucu ve kaynak gönderilir.", "Your notes stay in this browser. Sharing the stop sends the clue and source.")}</p>
      <button type="submit">${walkText("Gözlemimi kaydet", "Save my observation")}</button>
    </form>
    <div role="status"></div>`;
  item.append(details);
  const list = details.querySelector("[data-observation-list]");
  const field = details.querySelector("textarea");
  const status = details.querySelector('[role="status"]');
  field.value = observationDrafts.get(stop) ?? "";
  field.addEventListener("input", () => {
    field.setCustomValidity("");
    if (field.value) observationDrafts.set(stop, field.value);
    else observationDrafts.delete(stop);
  });

  function refresh() {
    let rows;
    try {
      rows = readObservations(stop);
    } catch {
      status.textContent = walkText(
        "Tarayıcı kayıtlı notları açamadı.",
        "This browser could not read saved observations.",
      );
      return;
    }
    list.replaceChildren();
    for (const { key, date, text } of rows) {
      const row = document.createElement("div");
      row.setAttribute("role", "listitem");
      const time = document.createElement("time");
      time.dateTime = date.toISOString();
      time.textContent = visitDate.format(date);
      const body = document.createElement("p");
      body.textContent = text;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.removeObservation = "";
      remove.textContent = walkText("Sil", "Delete");
      remove.setAttribute(
        "aria-label",
        walkText("Gözlemi sil", "Delete observation") +
          " · " +
          time.textContent +
          " · " +
          text.slice(0, 40),
      );
      remove.onclick = () => {
        try {
          localStorage.removeItem(key);
        } catch {
          status.textContent = walkText(
            "Gözlem silinemedi.",
            "The observation could not be deleted.",
          );
          return;
        }
        refresh();
        onChange();
        field.focus();
        status.textContent = walkText(
          "Gözlem silindi.",
          "Observation deleted.",
        );
      };
      row.append(time, body, remove);
      list.append(row);
    }
  }
  details.addEventListener("toggle", () => {
    if (details.open) refresh();
  });
  details.addEventListener("observations-changed", refresh);
  details.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const note = field.value.trim();
    if (!note) {
      field.setCustomValidity(
        walkText("Önce gözlemini yaz.", "Write your observation first."),
      );
      field.reportValidity();
      return;
    }
    try {
      const suffix = crypto.getRandomValues(new Uint32Array(2)).join("-");
      localStorage.setItem(
        prefix + new Date().toISOString() + "." + suffix,
        note,
      );
    } catch {
      status.textContent = walkText(
        "Not kaydedilemedi. Yazdıklarını buradan kopyalayabilirsin.",
        "Couldn’t save your observation. You can still copy your text here.",
      );
      return;
    }
    field.value = "";
    observationDrafts.delete(stop);
    refresh();
    onChange();
    status.textContent = walkText(
      "Gözlem bu cihazda kaydedildi.",
      "Observation saved on this device.",
    );
  });
}

function mountParkPoint(item, clue) {
  const source = item.querySelector("a");
  const location = document.createElement("div");
  const coordinates = document.createElement("p");
  coordinates.textContent =
    walkText("Park konumu", "Park map point") +
    " · " +
    clue.point.latitude +
    ", " +
    clue.point.longitude;
  location.append(coordinates);
  if (clue.approach) {
    const approach = document.createElement("p");
    approach.textContent = clue.approach;
    location.append(approach);
  }
  const mapLink = document.createElement("a");
  mapLink.href = parkMapURL(clue.point);
  mapLink.textContent = walkText(
    "Apple Haritalar’da göster",
    "Open in Apple Maps",
  );
  mapLink.target = "_blank";
  mapLink.rel = "noopener noreferrer";
  location.append(mapLink);
  // Sharing and listening read the stop’s first paragraph and first source link.
  source.after(location);
}

const findPrefix = "palimpsest.field-find.v1.";
const tabOnlyFinds = new Set();

function hasFieldFind(stopID) {
  if (tabOnlyFinds.has(stopID)) return true;
  try {
    return localStorage.getItem(findPrefix + stopID) === "1";
  } catch {
    return false;
  }
}

function collectFieldFind(stopID) {
  try {
    localStorage.setItem(findPrefix + stopID, "1");
    tabOnlyFinds.delete(stopID);
  } catch {
    tabOnlyFinds.add(stopID);
  }
}

function mountWychwoodStudy(header) {
  const periods = [
    [
      1913,
      walkText(
        "İlk hangar tramvayları barındırmak ve onarmak için inşa edildi.",
        "The first barn housed streetcars and gave crews a place to repair them.",
      ),
    ],
    [
      1916,
      walkText(
        "İlk hangarın güneyine ikinci bir hangar eklendi. Bu iki eski yapı bugün grubun ortasında kalıyor.",
        "A second barn rose immediately south of the first. Those two early buildings now sit in the middle of the group.",
      ),
    ],
    [
      1921,
      walkText(
        "Kuzeye bir, güneye iki hangar daha eklendi. Aynı sırada artık beş hangar vardı.",
        "One new barn extended the row to the north, and two more extended it south. There were now five.",
      ),
    ],
  ];
  const study = document.createElement("details");
  study.className = "barn-study";
  const make = (tag, content) => {
    const element = document.createElement(tag);
    element.textContent = content;
    return element;
  };
  study.append(
    make(
      "summary",
      walkText("Hangarlar nasıl büyüdü?", "How did the barns grow?"),
    ),
  );
  const years = document.createElement("div");
  years.className = "actions";
  years.setAttribute("role", "group");
  years.setAttribute("aria-label", walkText("Yapım yılı", "Construction year"));
  const diagram = document.createElement("div");
  diagram.className = "barn-plan";
  diagram.setAttribute("aria-hidden", "true");
  diagram.append(make("span", walkText("Kuzey", "North")));
  const bays = [1921, 1913, 1916, 1921, 1921].map((year) => {
    const bay = make("i", year);
    diagram.append(bay);
    return bay;
  });
  diagram.append(make("span", walkText("Güney", "South")));
  const caption = make("p", "");
  caption.setAttribute("role", "status");
  const source = make(
    "a",
    walkText(
      "Toronto Belediyesi · mimari kayıt (PDF)",
      "City of Toronto · architectural record (PDF)",
    ),
  );
  source.href =
    "https://www.toronto.ca/legdocs/mmis/2007/te/bgrd/backgroundfile-4913.pdf";
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  const select = (year, text) => {
    for (const button of years.children)
      button.setAttribute(
        "aria-pressed",
        String(button.textContent === String(year)),
      );
    for (const bay of bays)
      bay.classList.toggle("built", Number(bay.textContent) <= year);
    caption.textContent = text;
  };
  for (const [year, text] of periods) {
    const button = make("button", year);
    button.type = "button";
    button.addEventListener("click", () => select(year, text));
    years.append(button);
  }
  select(...periods[0]);
  study.append(years, diagram, caption, source);
  header.after(study);
}

function mountFieldClue(item, clue, refreshCollection) {
  const stopID = item.querySelector("h4").id;
  if (clue.point) mountParkPoint(item, clue);
  const quiz = document.createElement("div");
  quiz.className = "field-notebook";
  const question = document.createElement("p");
  question.id = item.querySelector("h4").id + "-question";
  question.textContent = clue.question;
  const choices = document.createElement("div");
  choices.className = "actions";
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-labelledby", question.id);
  const feedback = document.createElement("p");
  feedback.setAttribute("role", "status");
  const collectionLink = document.createElement("a");
  collectionLink.className = "finds-link";
  collectionLink.href = "#found-cards";
  collectionLink.textContent = walkText(
    "Bulduğum kartları aç",
    "Open my finds",
  );
  function restoreFinding() {
    const earned = hasFieldFind(stopID);
    collectionLink.hidden = !earned;
    feedback.textContent = earned
      ? walkText("Doğru. ", "Correct. ") + clue.finding
      : "";
    if (tabOnlyFinds.has(stopID)) {
      feedback.textContent += walkText(
        " Bu kart yalnızca bu sekmede saklanıyor.",
        " This card is saved only in this tab.",
      );
    }
  }
  item.addEventListener("field-find-changed", restoreFinding);
  restoreFinding();
  clue.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = choice;
    button.addEventListener("click", () => {
      if (index === clue.answer) {
        collectFieldFind(stopID);
        restoreFinding();
        refreshCollection();
      } else {
        feedback.textContent = walkText(
          "Bir kez daha bak ve başka bir yanıt dene.",
          "Take another look and try another answer.",
        );
      }
    });
    choices.append(button);
  });
  quiz.append(question, choices, feedback, collectionLink);
  item.querySelector("label").before(quiz);
}

function mountWalks() {
  const tabs = document.querySelector("#route-tabs");
  const panel = document.querySelector("#route");
  const story = document.querySelector("#story");
  const unsavedProgress = new Map();
  let refreshProgress;
  const activeWalkKey = "palimpsest.active-walk.v1";
  let current = walks[0];
  try {
    const previous = sessionStorage.getItem(activeWalkKey);
    current = walks.find((walk) => walk.id === previous) ?? walks[0];
  } catch {}
  function completedStops(walk) {
    if (unsavedProgress.has(walk.id)) return unsavedProgress.get(walk.id);
    try {
      const stored = JSON.parse(
        localStorage.getItem("palimpsest-walk-" + walk.id),
      );
      if (Array.isArray(stored))
        return walk.stops.flatMap((_, i) => (stored.includes(i) ? [i] : []));
    } catch {}
    return [];
  }
  function updateStoryLink() {
    const link = story.querySelector("#story-walk");
    const walk = walks.find((item) => item.id === link?.dataset.walk);
    if (!walk) return;
    const done = completedStops(walk);
    const next = walk.stops.find((_, i) => !done.includes(i));
    const [name, , , slug] = next ?? walk.stops[0];
    const action = !next
      ? walkText("Yürüyüşü yeniden gez", "Revisit walk")
      : done.length
        ? walkText("Yürüyüşe devam et", "Continue walk")
        : walkText("Yürüyüşe başla", "Start walk");
    link.href = "#walk-" + walk.id + "-" + slug;
    link.textContent = action + " · " + name;
    link.hidden = false;
  }
  story.addEventListener("story-rendered", updateStoryLink);
  story.addEventListener("click", (event) => {
    const link = event.target.closest("#story-walk");
    if (
      link &&
      link.hash === location.hash &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      openLinkedStop();
    }
  });
  function show() {
    globalThis.PalimpsestListening?.stop();
    const { id, name, city, title, color, stops, walk } = current;
    const key = "palimpsest-walk-" + id;
    const checked = completedStops(current);
    tabs
      .querySelectorAll("button")
      .forEach((button, i) =>
        button.setAttribute("aria-pressed", walks[i] === current),
      );
    panel.style.setProperty("--route-color", color);
    panel.innerHTML = `
      <div class="walk-header"><div><div class="tag">${name} · ${city}</div><h3>${title}</h3><p>${walk}</p></div>
      <div class="route-art" aria-hidden="true"><i></i><i></i><i></i></div></div>
      <p id="progress" role="status"></p><progress max="3" aria-label="${walkText("Tamamlanan duraklar", "Completed stops")}"></progress>
      <ol class="stops">${stops
        .map(
          ([label, detail, url, slug], i) => `
      <li><h4 id="walk-${id}-${slug}" tabindex="-1">${label}</h4><p>${detail}</p>
      <a href="${url}" target="_blank" rel="noopener noreferrer">${walkText("Kaynağı aç", "Open source")}</a>
      <button type="button" data-share-stop="${slug}">${walkText("Durağı paylaş", "Share stop")}</button>
      <span class="stop-share-status" role="status"></span>
      <label><input type="checkbox" data-stop="${i}" ${checked.includes(i) ? "checked" : ""}> ${walkText("Durağı tamamladım", "I’ve completed this stop")}</label></li>`,
        )
        .join("")}</ol>
      <p>${walkText("Yürüyüşleri ücretsiz kaydedip internet olmadan gezebilirsin.", "Save the walks for free to use them offline.")}</p>
      <button id="download">${walkText("Çevrimdışı paketi hazırla", "Save walks for offline use")}</button>
      <p id="offline-status" role="status">${walkText("Durak metinleri paketlenir. Dış kaynak sayfaları bağlantı gerektirir.", "Stop descriptions are saved on this device. External sources need an internet connection.")}</p>`;
    if (id === "wychwood")
      mountWychwoodStudy(panel.querySelector(".walk-header"));
    if (stops.some((stop) => stop[4]?.point)) {
      const credit = document.createElement("p");
      const link = document.createElement("a");
      link.href = parkPointSource;
      link.textContent = "Grün Stadt Zürich";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      credit.append(walkText("Park konumları · ", "Park map points · "), link);
      panel.querySelector(".walk-header p").after(credit);
    }
    panel.querySelectorAll(".stops > li").forEach((item, index) => {
      const clue = stops[index][4];
      if (clue) mountFieldClue(item, clue, renderFinds);
      mountObservations(item, renderNotebookIndex);
    });
    const boxes = [...panel.querySelectorAll("[data-stop]")];
    if (globalThis.PalimpsestListening) {
      panel.querySelectorAll(".stops li").forEach((item, index) => {
        const [name, clue, source] = stops[index];
        const host = new URL(source).hostname;
        item
          .querySelector("a")
          .after(
            PalimpsestListening.control(
              name +
                ". " +
                clue +
                " " +
                walkText("Kaynak: ", "Source: ") +
                host,
              walkText("İpucunu dinle", "Listen to clue"),
              name,
            ),
          );
      });
    }
    panel.querySelectorAll("[data-share-stop]").forEach((button) => {
      const heading = button.closest("li").querySelector("h4");
      const status = button.nextElementSibling;
      button.setAttribute(
        "aria-label",
        button.textContent + ": " + heading.textContent,
      );
      button.addEventListener("click", async () => {
        const item = button.closest("li");
        const source = item.querySelector("a").href;
        const text = [
          city + " · " + name,
          heading.textContent,
          item.querySelector("p").textContent,
          source,
        ].join("\n");
        const payload = { title: heading.textContent, text };
        const publishedLink = publishedStopURL(location.href, heading.id);
        if (publishedLink) payload.url = publishedLink;
        const message = publishedLink ? text + "\n" + publishedLink : text;
        status.replaceChildren();
        try {
          if (typeof navigator.share === "function") {
            await navigator.share(payload);
          } else {
            await navigator.clipboard.writeText(message);
            status.textContent = walkText(
              "Durak ve kaynağı kopyalandı.",
              "Stop and source copied.",
            );
          }
        } catch (error) {
          if (error.name === "AbortError") return;
          const field = document.createElement("textarea");
          field.readOnly = true;
          field.value = message;
          field.setAttribute(
            "aria-label",
            walkText("Kopyalanabilir durak", "Stop to copy"),
          );
          status.replaceChildren(field);
          field.focus();
          field.select();
        }
      });
    });
    const displayProgress = (done) => {
      boxes.forEach((box, i) => {
        box.checked = done.includes(i);
      });
      panel.querySelector("progress").value = done.length;
      panel.querySelector("#progress").textContent =
        done.length + walkText(" / 3 durak", " / 3 stops");
    };
    boxes.forEach((box, index) =>
      box.addEventListener("change", () => {
        globalThis.PalimpsestListening?.stop();
        const previous = completedStops(current);
        const done = stops.flatMap((_, i) =>
          (i === index ? box.checked : previous.includes(i)) ? [i] : [],
        );
        displayProgress(done);
        try {
          localStorage.setItem(key, JSON.stringify(done));
          unsavedProgress.delete(id);
        } catch {
          unsavedProgress.set(id, done);
          panel.querySelector("#progress").textContent += walkText(
            " · Bu oturumda saklanıyor.",
            " · Saved for this session only.",
          );
        }
        updateStoryLink();
      }),
    );
    displayProgress(checked);
    refreshProgress = () => displayProgress(completedStops(current));
    panel.querySelector("#download").addEventListener("click", async () => {
      const status = panel.querySelector("#offline-status");
      if (!("serviceWorker" in navigator)) {
        status.textContent = walkText(
          "Çevrimdışı paket için sayfayı HTTPS veya localhost üzerinden aç.",
          "To save the offline pack, open this page over HTTPS or on localhost.",
        );
        return;
      }
      try {
        await verifyOfflineWalkPack();
        status.textContent = walkText(
          "Yürüyüşler hazır. Bu sayfayı internet olmadan yeniden açabilirsin.",
          "Your walks are ready. You can reopen this page offline.",
        );
      } catch {
        status.textContent = walkText(
          "Paket hazırlanamadı. Bağlantıyı kontrol edip tekrar dene.",
          "The pack couldn’t be saved. Check your connection and try again.",
        );
      }
    });
  }
  for (const walk of walks) {
    const button = document.createElement("button");
    button.textContent = walk.name;
    button.addEventListener("click", () => {
      if (findStop(location.hash))
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      current = walk;
      try {
        sessionStorage.setItem(activeWalkKey, walk.id);
      } catch {}
      show();
    });
    tabs.append(button);
  }
  // Make earlier observations discoverable even when a new visit starts on a different walk.
  function renderNotebookIndex() {
    const section = document.getElementById("noted-stops");
    if (!section) return;
    const nav = section.querySelector("nav");
    nav.replaceChildren();
    section.hidden = true;
    let notes;
    try {
      notes = readObservations();
    } catch {
      return;
    }
    const counts = new Map();
    for (const note of notes)
      counts.set(note.stopID, (counts.get(note.stopID) ?? 0) + 1);
    for (const [id, count] of counts) {
      const target = findStop("#" + id);
      if (!target) continue;
      const link = document.createElement("a");
      link.href = "#" + id;
      link.textContent =
        target.walk.name + " · " + target.label + " (" + count + ")";
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        history.replaceState(history.state, "", link.hash);
        openLinkedStop();
        const details = document
          .getElementById(id)
          .closest("li")
          .querySelector("details");
        details.open = true;
        details.querySelector("summary").focus();
      });
      nav.append(link);
    }
    section.hidden = !nav.childElementCount;
  }
  function renderFinds() {
    const section = document.getElementById("found-cards");
    const list = section.querySelector("ul");
    for (const walk of walks) {
      for (const [label, , url, slug, clue] of walk.stops) {
        if (!clue) continue;
        const id = "walk-" + walk.id + "-" + slug;
        const card = document.getElementById("find-" + id);
        if (!hasFieldFind(id)) {
          card?.remove();
          continue;
        }
        if (card) continue;
        const entry = document.createElement("li");
        entry.id = "find-" + id;
        entry.style.setProperty("--route-color", walk.color);
        const neighborhood = document.createElement("span");
        neighborhood.className = "tag";
        neighborhood.textContent = walk.name;
        const heading = document.createElement("h4");
        const link = document.createElement("a");
        link.href = "#" + id;
        link.textContent = label;
        heading.append(link);
        const finding = document.createElement("p");
        finding.textContent = clue.finding;
        const source = document.createElement("a");
        source.href = url;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.textContent =
          walkText("Kaynak · ", "Source · ") + new URL(url).hostname;
        entry.append(neighborhood, heading, finding, source);
        list.append(entry);
      }
    }
    section.hidden = !list.childElementCount;
    document.getElementById("finds-shortcut").hidden = section.hidden;
  }

  function findStop(hash) {
    for (const walk of walks) {
      for (const stop of walk.stops) {
        const id = "walk-" + walk.id + "-" + stop[3];
        if (hash === "#" + id) return { walk, id, label: stop[0] };
      }
    }
    return null;
  }

  function openLinkedStop() {
    const target = findStop(location.hash);
    if (!target) return false;
    current = target.walk;
    show();
    document.getElementById(target.id).focus();
    return true;
  }

  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === "palimpsest-walk-" + current.id)
      refreshProgress();
    if (event.key === null || event.key.startsWith("palimpsest-walk-"))
      updateStoryLink();
    if (event.key === null || event.key.startsWith(findPrefix)) {
      renderFinds();
      for (const item of panel.querySelectorAll(".stops > li")) {
        if (
          event.key === null ||
          event.key === findPrefix + item.querySelector("h4").id
        )
          item.dispatchEvent(new Event("field-find-changed"));
      }
    }
    if (event.key !== null && !event.key.startsWith(observationPrefix)) return;
    renderNotebookIndex();
    for (const view of panel.querySelectorAll(
      "details[data-observations][open]",
    )) {
      view.dispatchEvent(new Event("observations-changed"));
    }
  });
  window.addEventListener("hashchange", openLinkedStop);
  renderFinds();
  if (!openLinkedStop()) show();
  updateStoryLink();
  renderNotebookIndex();
}
mountWalks();
