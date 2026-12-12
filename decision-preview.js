// A small first-party preview. No network, tracking, cookies or storage.
(() => {
  const root = document.querySelector("[data-preview]");
  if (!root) return;
  const trip = root.dataset.preview === "wayfare";
  const lang = navigator.language.split("-")[0];
  const labels = {
    en: [
      "When can I cover the trip?",
      "Low estimate",
      "High estimate",
      "Already saved",
      "Saved each month",
      "Use one currency for all amounts. Monthly savings stay constant.",
      "Months to cover the range",
      "When should I start?",
      "Gift date",
      "Days to make or find it",
      "Delivery days",
      "Allow extra days for weekends or holidays.",
      "Start by",
      "Time is short. Try a local or shared experience.",
      "Check the numbers and date.",
      "Calculate",
      "Only in this tab. Nothing is sent.",
      "Open in the App Store",
      "No monthly savings. The full range is not covered.",
    ],
    tr: [
      "Seyahat bütçem ne zaman hazır olur?",
      "Alt tahmin",
      "Üst tahmin",
      "Birikim",
      "Her ay ayrılan tutar",
      "Tüm tutarları aynı para biriminde gir. Aylık birikim sabit kabul edilir.",
      "Bütçenin tamamlanması için gereken ay",
      "Hazırlığa ne zaman başlamalıyım?",
      "Hediye tarihi",
      "Hazırlama veya bulma süresi (gün)",
      "Teslimat süresi (gün)",
      "Tatil ve hafta sonları için ek süre bırak.",
      "En geç başlama tarihi",
      "Süre kısa. Yerel bir hediye veya ortak bir deneyim düşün.",
      "Tutarları ve tarihi kontrol et.",
      "Hesapla",
      "Yalnızca bu sekmede hesaplanır. Veriler gönderilmez.",
      "App Store’da aç",
      "Aylık birikim yok. Üst tutar henüz karşılanmıyor.",
    ],
    de: [
      "Wann reicht mein Reisebudget?",
      "Untere Schätzung",
      "Obere Schätzung",
      "Schon gespart",
      "Monatliche Sparrate",
      "Eine Währung für alle Beträge und eine konstante Sparrate.",
      "Monate bis zum Sparziel",
      "Wann sollte ich anfangen?",
      "Geschenkdatum",
      "Vorbereitung in Tagen",
      "Versand in Tagen",
      "Wochenenden und Feiertage einplanen.",
      "Spätestens beginnen am",
      "Die Zeit ist knapp. Wie wäre es mit einem gemeinsamen Erlebnis?",
      "Zahlen und Datum prüfen.",
      "Berechnen",
      "Die Eingaben bleiben in diesem Tab.",
      "Im App Store öffnen",
      "Ohne Sparrate bleibt ein Teil des Budgets offen.",
    ],
    fr: [
      "Quand pourrai-je partir ?",
      "Estimation basse",
      "Estimation haute",
      "Épargne actuelle",
      "Épargne mensuelle",
      "Une seule devise et une épargne mensuelle constante.",
      "Nombre de mois nécessaires",
      "Quand commencer ?",
      "Date du cadeau",
      "Préparation en jours",
      "Livraison en jours",
      "Prévoyez une marge pour les jours fériés et les week-ends.",
      "Commencez au plus tard le",
      "Délai court. Pensez à une activité ensemble.",
      "Vérifiez les chiffres et la date.",
      "Calculer",
      "Les données restent dans cet onglet.",
      "Voir sur l’App Store",
      "Sans épargne mensuelle, le budget reste incomplet.",
    ],
    es: [
      "¿Cuándo podré pagar el viaje?",
      "Coste mínimo",
      "Coste máximo",
      "Ahorro actual",
      "Ahorro mensual",
      "Usa una sola moneda y un ahorro mensual constante.",
      "Meses necesarios",
      "¿Cuándo empezar?",
      "Fecha del regalo",
      "Días de preparación",
      "Días de envío",
      "Añade margen para festivos y fines de semana.",
      "Empieza a más tardar el",
      "Queda poco tiempo. Prueba una experiencia compartida.",
      "Revisa los números y la fecha.",
      "Calcular",
      "Los datos se quedan en esta pestaña.",
      "Ver en el App Store",
      "Sin ahorro mensual no se cubre todo el presupuesto.",
    ],
    ja: [
      "旅行費用はいつ貯まる？",
      "見積下限",
      "見積上限",
      "現在の貯蓄額",
      "毎月の積立額",
      "同じ通貨を使用し、毎月の積立額は一定とします。",
      "必要な月数",
      "準備はいつから？",
      "贈る日",
      "準備日数",
      "配送日数",
      "週末や祝日を考慮してください。",
      "準備開始の期限",
      "時間が足りません。一緒に楽しめる体験も候補に。",
      "数値と日付を確認してください。",
      "計算する",
      "入力内容は送信されません。",
      "App Storeで見る",
      "積立額がゼロのため、上限額に届きません。",
    ],
  };
  const locale = Object.hasOwn(labels, lang) ? lang : "en",
    t = labels[locale];
  root.lang = locale;
  function add(parent, tag, value = "") {
    const e = document.createElement(tag);
    e.textContent = value;
    parent.append(e);
    return e;
  }
  const title = add(root, "h2", t[trip ? 0 : 7]);
  title.id = "preview-title";
  root.setAttribute("aria-labelledby", title.id);
  add(root, "p", t[trip ? 5 : 11]);
  const fields = add(root, "div");
  const inputs = (trip ? [1, 2, 3, 4] : [8, 9, 10]).map((i) => {
    const input = add(add(fields, "label", t[i]), "input");
    input.type = i === 8 ? "date" : "text";
    input.autocomplete = "off";
    input.required = true;
    if (i !== 8) {
      input.inputMode = trip ? "decimal" : "numeric";
      input.maxLength = 13;
    }
    return input;
  });
  const action = add(root, "button", t[15]);
  action.type = "button";
  const result = add(root, "output");
  result.setAttribute("aria-live", "polite");
  add(root, "small", t[16]);
  const link = add(root, "a", (trip ? "Wayfare" : "Bestow") + " · " + t[17]);
  link.href =
    "https://apps.apple.com/app/id" + (trip ? "6806310199" : "6806310182");
  link.rel = "noreferrer";
  link.hidden = true;
  const day = 86400000;
  function today() {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function clear() {
    result.textContent = "";
    link.hidden = true;
  }
  function calculate() {
    clear();
    const values = inputs.map((i) => i.value.trim());
    const error = () => {
      result.textContent = t[14];
    };
    if (trip) {
      if (!values.every((v) => /^\d{1,10}([.,]\d{1,2})?$/.test(v)))
        return error();
      const [low, high, saved, rate] = values.map((v) =>
        Math.round(Number(v.replace(",", ".")) * 100),
      );
      if (high < low || high === 0) return error();
      const months = (n) => Math.ceil(Math.max(0, n - saved) / (rate || 1));
      const a = months(low),
        b = months(high);
      result.textContent =
        !rate && saved < high
          ? t[18]
          : t[6] + " · " + (a === b ? a : a + "–" + b);
    } else {
      const target = inputs[0].valueAsNumber;
      if (
        !Number.isFinite(target) ||
        target < today() ||
        !values.slice(1).every((v) => /^\d{1,3}$/.test(v))
      )
        return error();
      const start = target - (Number(values[1]) + Number(values[2])) * day;
      result.textContent =
        start < today()
          ? t[13]
          : t[12] +
            " · " +
            new Intl.DateTimeFormat(locale, {
              dateStyle: "long",
              timeZone: "UTC",
            }).format(start);
    }
    link.hidden = false;
  }
  root.addEventListener("input", clear);
  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") {
      e.preventDefault();
      calculate();
    }
  });
  action.addEventListener("click", calculate);
  root.hidden = false;
})();
