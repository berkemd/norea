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
      "From streetcar repairs to neighbourhood gatherings",
    ),
    color: "#9d521e",
    stops: [
      [
        "601 Christie Street",
        walkText(
          "Christie girişinde eski tramvay onarım hangarlarının uzun cephelerine bak.",
          "At the Christie Street entrance, look along the long façades of the former streetcar repair barns.",
        ),
        "https://www.wychwoodbarns.ca/getting-here",
        "barn-entrance",
      ],
      [
        walkText("Kapalı sokak", "The covered street"),
        walkText(
          "Açık olduğu saatlerde kapalı geçide gir. Hangarın iç hacminin etkinlik mekânı olarak nasıl kullanıldığına bak.",
          "If the covered passage is open, step inside. How is the space inside the barn used for events?",
        ),
        "https://dtah.com/work/artscape-wychwood-barns",
        "repair-barns",
      ],
      [
        "Wychwood Barns Park",
        walkText(
          "Parktan yapıya geri bak. Aynı sahada onarım, etkinlik ve günlük mahalle yaşamının yerini karşılaştır.",
          "From the park, look back at the barns. Compare the space once used for repairs with the space people use for events and everyday neighbourhood life.",
        ),
        "https://www.wychwoodbarns.ca/wychwood-barns-park",
        "barns-park",
      ],
    ],
    walk: walkText(
      "Aynı yapı ve park çevresi. Kapalı geçit erişilemiyorsa kamusal dış alandan devam et.",
      "This walk stays around the barns and the park. If the covered passage is closed, continue through the public outdoor space.",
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
          "Look at the steel structure covered in climbing plants. What shape does it give the park on this former factory site?",
        ),
        "https://www.stadt-zuerich.ch/mfo-park",
        "mfo-park",
      ],
      [
        "Oerliker Park",
        walkText(
          "Belediyenin mahalle haritasıyla parka geç. Buradaki ağaç dizilerini MFO-Park’ın çelik yapısıyla karşılaştır.",
          "Use the city’s neighbourhood map to reach Oerliker Park. Compare the rows of trees here with the steel structure in MFO-Park.",
        ),
        "https://www.stadt-zuerich.ch/content/dam/web/de/planen-bauen/projekte-und-ausschreibungen/dokumente/gebiets-arealentwicklungen/neu-oerlikon/plan-rundgang-neu-oerlikon-2014.pdf",
        "oerliker-park",
      ],
      [
        "Wahlenpark",
        walkText(
          "Parklar ağının son durağında üç mekânın eski sanayi bölgesine nasıl farklı kamusal alanlar eklediğini düşün.",
          "At this last stop, think back over the three parks. What kind of public space does each bring to the former industrial district?",
        ),
        "https://stored-data.stadt-zuerich.ch/internet/mm/home/mm_05/06_05/050602d.html",
        "wahlenpark",
      ],
    ],
    walk: walkText(
      "Parklar arasında kamusal sokaklardan ilerle. Şema navigasyon haritası değildir.",
      "Follow public streets between the parks. The diagram is schematic. Use the city’s map for directions.",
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

function mountWalks() {
  const tabs = document.querySelector("#route-tabs");
  const panel = document.querySelector("#route");
  const activeWalkKey = "palimpsest.active-walk.v1";
  let current = walks[0];
  try {
    const previous = sessionStorage.getItem(activeWalkKey);
    current = walks.find((walk) => walk.id === previous) ?? walks[0];
  } catch {}
  function show() {
    globalThis.PalimpsestListening?.stop();
    const { id, name, city, title, color, stops, walk } = current;
    const key = "palimpsest-walk-" + id;
    let checked = [];
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(stored)) checked = stored;
    } catch {}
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
      <p>${walkText("Üç yürüyüşü de ücretsiz kaydedebilirsin. Her birinde üç durak var.", "Save all three walks for free. Each has three stops.")}</p>
      <button id="download">${walkText("Çevrimdışı paketi hazırla", "Save walks for offline use")}</button>
      <p id="offline-status" role="status">${walkText("Durak metinleri paketlenir. Dış kaynak sayfaları bağlantı gerektirir.", "Stop descriptions are saved on this device. External sources need an internet connection.")}</p>`;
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
    const update = () => {
      const done = boxes.flatMap((box, i) => (box.checked ? [i] : []));
      panel.querySelector("progress").value = done.length;
      panel.querySelector("#progress").textContent =
        done.length + walkText(" / 3 durak", " / 3 stops");
      return done;
    };
    boxes.forEach((box) =>
      box.addEventListener("change", () => {
        globalThis.PalimpsestListening?.stop();
        const done = update();
        try {
          localStorage.setItem(key, JSON.stringify(done));
        } catch {
          panel.querySelector("#progress").textContent += walkText(
            " · Bu oturumda saklanıyor.",
            " · Saved for this session only.",
          );
        }
      }),
    );
    update();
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
          "Üç rota hazır. Bu sayfayı internet olmadan yeniden açabilirsin.",
          "All three walks are ready. You can reopen this page offline.",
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
      if (linkedStop())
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
  function linkedStop() {
    for (const walk of walks) {
      for (const stop of walk.stops) {
        const id = "walk-" + walk.id + "-" + stop[3];
        if (location.hash === "#" + id) return { walk, id };
      }
    }
    return null;
  }

  function openLinkedStop() {
    const target = linkedStop();
    if (!target) return false;
    current = target.walk;
    show();
    document.getElementById(target.id).focus();
    return true;
  }

  window.addEventListener("hashchange", openLinkedStop);
  if (!openLinkedStop()) show();
}
mountWalks();
