const copyByLanguage = {
  tr: {
    gateLanguage: "English",
    gateIntro: "Baş anatomisini üç düzlemde inceleyin. Bu eğitim aracı, gerçek bir insan kadavrasından alınan BT, MR ve doku kesiti fotoğrafı içerir. Görüntüler devam etmeyi seçtiğinizde açılır.",
    gateOpen: "Kesitleri aç",
    gateBack: "Geri dön",
    gateSourceTitle: "Eğitim kaynağı",
    gateSource: "NLM Visible Human Project arşivinden tek donör. Üç düzlem aynı baş BT hacmini kullanır. Yan yana inceleme aynı kaynak kesit numarasından seçili görüntüler sunar.",
    sourceLink: "NLM veri kaynağı",
    termsLink: "NLM kullanım koşulları",
    gateLimitsTitle: "Kullanım sınırları",
    gateLimits: "Arşiv verisi ve bu eğitim amaçlı uyarlama, NLM’nin mevcut en güncel veya en doğru verisini yansıtmayabilir. Görüntü türleri arasında piksel eşleme doğrulanmadı. Hasta tanısı veya tedavisi için kullanmayın. NLM bu aracı onaylamaz.",
    loading: "Kesitler yükleniyor…",
    failure: "Kesitler yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",
    viewerBack: "Görüntüleri kapat",
  },
  en: {
    gateLanguage: "Türkçe",
    gateIntro: "Explore head anatomy in three planes. This teaching tool includes CT, MRI and tissue section photographs from a real human cadaver. Images open only after you choose to continue.",
    gateOpen: "Open the sections",
    gateBack: "Go back",
    gateSourceTitle: "Educational source",
    gateSource: "One donor from the NLM Visible Human Project archive. The three planes use the same head CT volume. The side-by-side reader shows selected images from the same source section number.",
    sourceLink: "NLM data source",
    termsLink: "NLM terms and conditions",
    gateLimitsTitle: "Scope and limitations",
    gateLimits: "The archived data and this educational adaptation may not reflect the most current or accurate data available from NLM. Pixel registration across image types has not been verified. Do not use this tool for patient diagnosis or treatment. NLM does not endorse this tool.",
    loading: "Loading the sections…",
    failure: "The sections could not load. Check your connection and try again.",
    viewerBack: "Close images",
  },
};

const token = new URL(location.href).searchParams.get("lang");
const entryLanguage = token === "en" || token === "tr" ? token : navigator.language.startsWith("tr") ? "tr" : "en";
const get = (id) => document.getElementById(id);
const entry = get("entry");
const viewer = get("viewer");
const button = get("gateOpen");
const status = get("gateStatus");
function localizeGate(language) {
  document.documentElement.lang = language;
  for (const [id, value] of Object.entries(copyByLanguage[language])) {
    if (get(id)) get(id).textContent = value;
  }
}
localizeGate(entryLanguage);
get("gateLanguage").onclick = () => {
  localizeGate(document.documentElement.lang === "tr" ? "en" : "tr");
  status.textContent = "";
};
function loadReader() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "./readers.js";
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error("Reader unavailable"));
    };
    document.head.append(script);
  });
}
async function readData(name) {
  const response = await fetch(name);
  if (!response.ok) throw new Error("Data unavailable");
  return response.json();
}
button.onclick = async () => {
  button.disabled = true;
  get("gateLanguage").disabled = true;
  const current = copyByLanguage[document.documentElement.lang];
  status.textContent = current.loading;
  try {
    const [slices, volume] = await Promise.all([
      readData("./sliceImages.json"),
      readData("./volumeAssets.json"),
      loadReader(),
    ]);
    viewer.replaceChildren(get("readerTemplate").content.cloneNode(true));
    const close = get("viewerBack");
    const updateClose = () => {
      close.textContent = copyByLanguage[document.documentElement.lang].viewerBack;
    };
    close.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set("lang", document.documentElement.lang);
      location.replace(url);
    };
    updateClose();
    new MutationObserver(updateClose).observe(document.documentElement, { attributeFilter: ["lang"] });
    globalThis.openReaders(slices, volume);
    entry.hidden = true;
    viewer.hidden = false;
    close.focus();
  } catch {
    viewer.replaceChildren();
    status.textContent = current.failure;
  } finally {
    button.disabled = false;
    get("gateLanguage").disabled = false;
  }
};
