// This tab may opt out of autoplay. Never store a page, frame or answer.
(() => {
  const article = document.querySelector("article");
  if (!article) return;
  const key = "easy-ai.autoplay";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const en = !document.documentElement.lang.startsWith("zh");
  const t = (zh, english) => en ? english : zh;
  const figure = 'div[id^="figure-"], [data-reading]';
  const touched = new WeakSet();
  let saved = true;
  function read(fallback) {
    try { return sessionStorage.getItem(key) === "off"; }
    catch { saved = false; return fallback; }
  }
  let off = read(false);
  // Players check this synchronously, before their first visible frame.
  globalThis.EasyMotion = Object.freeze({
    get paused() { return off; },
    remember(root) { touched.add(root); }
  });

  const control = document.createElement("button");
  control.type = "button";
  control.className = "motion-switch";
  control.setAttribute("role", "switch");
  const track = document.createElement("span");
  track.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  control.append(track, label);
  const message = document.createElement("span");
  message.className = "motion-info";
  message.setAttribute("role", "status");

  function reflect() {
    const locked = reduced.matches;
    control.disabled = locked;
    control.setAttribute("aria-checked", String(!off && !locked));
    label.textContent = locked
      ? t("随系统静止", "Reduced motion")
      : saved ? t("本标签页自动播放", "Autoplay in this tab")
              : t("本页自动播放", "Autoplay on this page");
    control.title = locked
      ? t("系统已启用减少动态效果。仍可单独播放。", "Reduced motion is on. Each figure still has a Play button.")
      : saved
        ? t("本标签页内生效。手动调整的画面保持不动。", "Applies to this tab. Frames you adjusted stay paused.")
        : t("浏览器未开放存储。设置仅对当前页生效。", "Storage unavailable. Applies to this page only.");
    control.setAttribute("aria-description", control.title);
  }
  // Route the pause through each player's own timer and accessibility logic.
  // Manual choices, paused bookmarks and explicitly static figures take priority.
  let syncing = false;
  function sync() {
    reflect();
    syncing = true;
    try {
      for (const root of article.querySelectorAll(figure)) {
        const play = root.querySelector("button[data-playing]");
        if (!play) continue;
        const running = play.dataset.playing === "true";
        if (off || reduced.matches) {
          if (running) play.click();
        } else if (!running && !touched.has(root) && root.dataset.autoplay !== "false"
                   && !root.hasAttribute("data-bookmarked")) {
          play.click();
        }
      }
    } finally { syncing = false; }
  }
  function record(e) {
    if (syncing || control.contains(e.target) || (e.type === "keydown" && e.key === "Tab")) return;
    const root = e.target.closest(figure);
    if (root && e.target.closest("button,input,select,[role=button],canvas,svg,[tabindex]")) touched.add(root);
  }
  for (const event of ["input","change","click","pointerdown","keydown"]) {
    article.addEventListener(event, record, true);
  }
  control.addEventListener("click", () => {
    if (reduced.matches) return;
    off = !off;
    try {
      if (off) sessionStorage.setItem(key, "off");
      else sessionStorage.removeItem(key);
      saved = true;
    } catch { saved = false; }
    sync();
    message.textContent = saved
      ? off ? t("本标签页已改为手动播放。", "Autoplay is off for this tab.")
            : t("已恢复自动播放，保留手动选择的画面。", "Autoplay restored. Manually selected frames stay paused.")
      : control.title;
  });
  reduced.addEventListener("change", () => {
    // Let the individual players pause on a system preference change.
    // An OS change must not start previously stationary diagrams.
    reflect();
    message.textContent = control.title;
  });
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    const updated = read(off);
    if (off !== updated) {
      off = updated;
      sync();
    } else reflect();
  });
  function attach() {
    const nav = article.querySelector(".lesson-path > span:last-child, .study-shortcuts");
    const home = article.querySelector("[data-reading]");
    if (!nav && !home) return;
    reflect();
    (nav || home).append(control, message);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attach, {once:true});
  else attach();
})();
