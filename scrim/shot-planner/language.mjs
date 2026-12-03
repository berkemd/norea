// Keep form data in this live document. Only the static translation page is requested.
export function switchPlannerLanguage(mount) {
  let path = location.pathname;
  const templates = new Map([[path, document.documentElement.cloneNode(true)]]);
  let editor = mount();
  let request = 0;

  function show(template, url, push) {
    const draft = editor.leave();
    if (push) history.pushState(null, "", url);
    const next = template.cloneNode(true);
    next.querySelectorAll("script").forEach((script) => script.remove());
    document.documentElement.lang = next.lang;
    document.head.replaceChildren(...next.querySelector("head").childNodes);
    document.body.replaceChildren(...next.querySelector("body").childNodes);
    path = url.pathname;
    editor = mount(draft);
    const heading = document.querySelector("h1");
    heading.tabIndex = -1;
    heading.focus();
    window.scrollTo(0, 0);
  }

  document.addEventListener("click", async (event) => {
    const link = event.target.closest?.("nav a[hreflang]");
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      link.target === "_blank"
    )
      return;
    const target = new URL(link.href);
    if (target.origin !== location.origin || target.pathname === path) return;
    event.preventDefault();
    const sequence = ++request;
    try {
      if (!templates.has(target.pathname)) {
        const response = await fetch(target, {
          redirect: "error",
          referrerPolicy: "no-referrer",
        });
        if (!response.ok) throw Error();
        const html = new DOMParser().parseFromString(
          await response.text(),
          "text/html",
        );
        if (
          html.documentElement.lang !== link.hreflang ||
          !html.querySelector("#planner")
        )
          throw Error();
        templates.set(target.pathname, html.documentElement);
      }
    } catch {
      if (request === sequence) editor.languageUnavailable();
      return;
    }
    if (request === sequence)
      show(templates.get(target.pathname), target, true);
  });

  window.addEventListener("popstate", () => {
    ++request;
    const target = new URL(location.href);
    if (target.pathname !== path && templates.has(target.pathname)) {
      show(templates.get(target.pathname), target, false);
    }
  });
}
