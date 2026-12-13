// Translate an explicit bookmark, or follow the section being read when
// the language control opens. No scroll listeners or stored reading history.
(() => {
  const article = document.querySelector("article");
  // Keep bookmarked sections of the former long roadmap reachable.
  if (article?.querySelector(".atlas-hero")) {
    const oldSection = /^#(?:find|part-[1-6]|b(?:0[1-9]|1[0-2])|infra|principles|examples|paths|bridges|bridge-[a-z]+|python-pack)$/;
    function followCatalogLink() {
      if (oldSection.test(location.hash)) location.replace("BASICS/" + location.hash);
    }
    followCatalogLink();
    addEventListener("hashchange", followCatalogLink);
  }
  // Native popovers dismiss on Escape and outside clicks. Follow a link
  // inside the list without leaving the list over the destination.
  article?.addEventListener("click", event => {
    const link = event.target.closest(".jump-list a");
    if (link) link.closest(".jump-list").hidePopover?.();
  });
  const links = Array.from(document.querySelectorAll(".md-select__link[hreflang]"));
  if (!article || links.length === 0) return;
  const headings = "h2[id],h3[id],h4[id],h5[id]";
  const examples = '#find,#python-pack,[id^="figure-"],[id^="quiz"],[id^="run-example"],[id^="compare-"],[id^="read-output"]';
  const targets = Array.from(article.querySelectorAll(headings + "," + examples));
  function idFor(node) {
    if (node?.id === "practice") return node.dataset.currentCase || node.id;
    return node?.querySelector(":scope > .section-alias")?.id || node?.id || "";
  }
  function explicit() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !article.contains(target)) return null;
    if (target.matches(".section-alias,.practice-alias")) return target.parentElement;
    return targets.includes(target) ? target : null;
  }
  function position() {
    const edge = document.querySelector(".md-header")?.getBoundingClientRect().bottom || 0;
    // During close inspection of a paused lesson, keep the exact frame.
    const active = document.getElementById(new URL(links[0].href).hash.slice(1));
    if ((active?.matches("[data-ai-demo]") && new URL(links[0].href).searchParams.has("lab")) ||
        globalThis.EasyScenes?.isPaused(active)) {
      const box = active.getBoundingClientRect();
      const controls = active.nextElementSibling;
      const guide = controls?.matches(".scene-tools") && controls.nextElementSibling;
      const bottom = guide && guide.matches(".scene-guide") ? guide.getBoundingClientRect().bottom : box.bottom;
      if (bottom > edge && box.top < innerHeight) return active;
    }
    const anchor = explicit();
    if (anchor) {
      const box = anchor.getBoundingClientRect();
      // At the end of an article the last quiz can never reach the header.
      if (box.bottom > edge && box.top < innerHeight) return anchor;
    }
    const mark = edge + Math.min(125, innerHeight * .17);
    let heading = null;
    for (const el of targets) {
      if (el.closest("[hidden]")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top > mark) continue;
      if (el.matches(headings)) heading = el;
      else if (rect.bottom >= mark) return el;
    }
    return heading;
  }

  function pointTo(node) {
    const id = idFor(node);
    for (const link of links) {
      const url = new URL(link.href);
      if (globalThis.EasyScenes?.isPaused(node)) {
        const frozen = EasyScenes.link(node, link.href);
        if (frozen) {
          if (frozen !== link.href) link.href = frozen;
          continue;
        }
      }
      if (url.hash === "#" + id && !url.searchParams.has("scene")) continue;
      url.searchParams.delete("scene");
      if (url.searchParams.has("lab")) {
        for (const key of ["lab","x","mode"]) url.searchParams.delete(key);
      }
      url.hash = id;
      if (url.href !== link.href) link.href = url.href;
    }
  }

  const controls = new Set(links.map(a => a.closest(".md-select") || a));
  for (const control of controls) {
    for (const event of ["pointerenter", "focusin", "click"]) {
      control.addEventListener(event, () => pointTo(position()), true);
    }
  }
  addEventListener("practicechange", () => pointTo(document.getElementById("practice")));
  addEventListener("hashchange", () => pointTo(explicit()));
  if (explicit()) pointTo(explicit());
})();
