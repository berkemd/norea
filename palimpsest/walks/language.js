(() => {
  const supported = new Set(["tr", "en"]);
  const preferenceKey = "palimpsest.walkLanguage.v1";
  const url = new URL(window.location.href);
  let preferred = url.searchParams.get("lang");
  if (!supported.has(preferred)) {
    try {
      preferred = localStorage.getItem(preferenceKey);
    } catch {
      // The URL also carries an explicit choice when storage is unavailable.
    }
  }
  if (!supported.has(preferred)) {
    const languages = navigator.languages?.length
      ? navigator.languages
      : [navigator.language];
    preferred =
      languages
        .map((tag) => tag.toLowerCase().split("-")[0])
        .find((language) => supported.has(language)) ?? "en";
  }
  document.documentElement.lang = preferred;
  if (preferred === "en") {
    for (const node of document.querySelectorAll("[data-en]")) {
      node.textContent = node.dataset.en;
    }
    for (const node of document.querySelectorAll("[data-en-label]")) {
      node.setAttribute("aria-label", node.dataset.enLabel);
    }
  }

  const picker = document.getElementById("walk-language");
  picker.value = preferred;
  picker.hidden = false;
  picker.addEventListener("change", () => {
    const language = picker.value;
    if (!supported.has(language)) return;
    try {
      localStorage.setItem(preferenceKey, language);
    } catch {
      // Navigation still works with the language in the address.
    }
    const target = new URL(window.location.href);
    target.searchParams.set("lang", language);
    window.location.replace(target);
  });
})();

// Speak only with an explicitly local voice for the displayed language.
(() => {
  const speech = window.speechSynthesis;
  if (!speech || !window.SpeechSynthesisUtterance) return;
  const language = document.documentElement.lang;
  const tr = language === "tr";
  let active;
  let unavailable = false;
  const failedVoices = new Set();

  function localVoice() {
    if (unavailable) return;
    const voices = speech
      .getVoices()
      .filter(
        (voice) =>
          voice.localService === true &&
          !failedVoices.has(voice.voiceURI) &&
          voice.lang.toLowerCase().split(/[-_]/)[0] === language,
      );
    // Some Apple browsers list novelty voices first when no default is flagged.
    return (
      voices.find((voice) => voice.default) ??
      voices.find((voice) => voice.name === (tr ? "Yelda" : "Samantha")) ??
      voices[0]
    );
  }

  function stop() {
    if (!active) return;
    const previous = active;
    active = undefined;
    clearTimeout(previous.startTimer);
    previous.reset();
    speech.cancel();
  }

  function refresh() {
    const voice = localVoice();
    if (active && !voice) stop();
    for (const button of document.querySelectorAll("[data-walk-listen]")) {
      button.hidden = !voice;
    }
  }

  function control(text, label, name) {
    const group = document.createElement("span");
    group.className = "walk-listen";
    const button = document.createElement("button");
    const feedback = document.createElement("span");
    feedback.setAttribute("role", "status");
    feedback.hidden = true;
    button.type = "button";
    button.dataset.walkListen = "";
    button.hidden = !localVoice();
    const reset = () => {
      button.textContent = label;
      button.setAttribute("aria-label", label + " · " + name);
    };
    reset();
    button.addEventListener("click", () => {
      const wasActive = active?.button === button;
      stop();
      feedback.textContent = "";
      feedback.hidden = true;
      if (wasActive) return;
      const voice = localVoice();
      if (!voice) {
        refresh();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      const finish = (failure) => {
        if (active?.utterance !== utterance) return;
        clearTimeout(active.startTimer);
        active = undefined;
        reset();
        if (failure) {
          feedback.hidden = false;
          feedback.textContent = tr
            ? "Bu cihazda ses çalınamadı."
            : "This device could not play the audio.";
          if (
            [
              "synthesis-unavailable",
              "synthesis-failed",
              "not-allowed",
              "not-started",
            ].includes(failure)
          ) {
            unavailable = true;
          } else if (
            ["voice-unavailable", "language-unavailable"].includes(failure)
          ) {
            failedVoices.add(voice.voiceURI);
          }
          if (!localVoice()) {
            if (document.activeElement === button) {
              feedback.tabIndex = -1;
              feedback.focus();
            }
            refresh();
          }
        }
      };
      utterance.onstart = () => {
        if (active?.utterance === utterance) clearTimeout(active.startTimer);
      };
      utterance.onend = () => finish();
      utterance.onerror = (event) => finish(event?.error ?? "synthesis-failed");
      const startTimer = setTimeout(() => {
        if (active?.utterance !== utterance) return;
        finish("not-started");
        speech.cancel();
      }, 10000);
      active = { button, utterance, reset, startTimer };
      button.textContent = tr ? "Seslendirmeyi durdur" : "Stop listening";
      button.setAttribute("aria-label", button.textContent + " · " + name);
      try {
        speech.speak(utterance);
      } catch {
        finish("synthesis-failed");
      }
    });
    group.append(button, feedback);
    return group;
  }

  speech.addEventListener("voiceschanged", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else refresh();
  });
  window.PalimpsestListening = { control, stop };
})();
