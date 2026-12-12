// Each player exposes a small, fixed tuple of integers. A bookmarked figure
// restores data locally. State never selects a DOM action or supplies markup.
(() => {
  "use strict";
  const registrations = new WeakMap();
  const chosen = new WeakSet();
  const idPattern = /^[a-z][a-z0-9-]{1,54}$/;
  const numberPattern = /^(0|-?[1-9][0-9]{0,8})$/;
  function acceptable(adapter, values, length) {
    return Array.isArray(values) && values.length === length && length > 0 && length <= 16 &&
      values.every(n => Number.isSafeInteger(n) && Math.abs(n) <= 1e8) &&
      adapter.valid(values);
  }
  function encode(href, key, adapter) {
    const values = adapter.read();
    if (!idPattern.test(key) || !acceptable(adapter, values, values.length)) return null;
    const url = new URL(href);
    if (url.searchParams.has("lab")) for (const k of ["lab", "x", "mode"]) url.searchParams.delete(k);
    url.searchParams.set("scene", [key, ...values].join("."));
    url.hash = "figure-" + key;
    return url.href;
  }
  function decode(href, key, adapter) {
    if (!idPattern.test(key)) return null;
    const url = new URL(href);
    const args = url.searchParams.getAll("scene");
    if (args.length !== 1 || args[0].length > 232 || url.hash !== "#figure-" + key) return null;
    const [name,...raw] = args[0].split(".");
    if (name !== key || !raw.every(s => numberPattern.test(s))) return null;
    const values = raw.map(Number);
    return acceptable(adapter, values, adapter.read().length) ? values : null;
  }
  if (typeof module !== "undefined") module.exports = {encode, decode};
  if (typeof document === "undefined") return;

  function link(root, href) {
    const adapter = registrations.get(root);
    return adapter ? encode(href, root.id.slice(7), adapter) : null;
  }
  function isPaused(root) {
    return chosen.has(root) && registrations.has(root) && root.querySelector("button[data-playing]")?.dataset.playing === "false";
  }
  function register(root, adapter) {
    if (!root?.id?.startsWith("figure-")) return;
    const key = root.id.slice(7);
    const lang = document.documentElement.lang.startsWith("zh") ? 0 : 1;
    const t = (...pair) => pair[lang];
    registrations.set(root, adapter);
    // Some components remount after navigation. Keep only their new controls.
    if (root.nextElementSibling?.classList.contains("scene-tools")) root.nextElementSibling.remove();
    const tools = document.createElement("div");
    tools.className = "scene-tools";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "scene-copy";
    button.setAttribute("aria-controls", root.id);
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 15l6-6m-4 10-1 1a5 5 0 0 1-7-7l3-3a5 5 0 0 1 7 0m0-5 1-1a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-7 0"/></svg>';
    button.append(t("复制这一帧的链接", "Copy frame link"));
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    const field = document.createElement("div");
    field.hidden = true;
    tools.append(status,button,field);
    root.after(tools);
    const saved = decode(location.href, key, adapter);
    if (saved) {
      root.dataset.bookmarked = "";
      adapter.restore(saved);
      chosen.add(root);
      status.textContent = t("已恢复定格画面", "Saved frame restored");
    } else if (location.hash === "#" + root.id && new URL(location.href).searchParams.has("scene")) {
      status.textContent = t("链接参数无效，已使用初始设置。", "Invalid settings. Using defaults.");
    }
    let serial = 0;
    function clear() {
      ++serial;
      status.textContent = "";
      field.replaceChildren();
      field.hidden = true;
    }
    function remember() {
      if (!root.isConnected || !isPaused(root)) return;
      for (const nav of document.querySelectorAll("a.md-select__link[hreflang]")) {
        const target = link(root, nav.href);
        if (target && target !== nav.href) nav.href = target;
      }
    }
    // A pair is legible even with scripting disabled. Enhance the two
    // readings only when the exact state is accepted by this player.
    const guide = tools.nextElementSibling;
    const presets = [];
    function highlight() {
      const state = isPaused(root) ? adapter.read().join(".") : "";
      for (const pick of presets) {
        pick.setAttribute("aria-pressed", String(pick.dataset.values === state));
      }
    }
    if (guide?.matches(".scene-guide")) {
      for (const item of guide.querySelectorAll(".pair-option")) {
        const raw = item.dataset.values.split(".");
        const values = raw.map(Number);
        if (!raw.every(x => numberPattern.test(x)) ||
            !acceptable(adapter, values, adapter.read().length)) continue;
        const pick = document.createElement("button");
        pick.className = item.className;
        pick.dataset.values = item.dataset.values;
        pick.type = "button";
        pick.setAttribute("aria-controls",root.id);
        pick.append(...item.childNodes);
        item.replaceWith(pick);
        presets.push(pick);
        pick.onclick = () => {
          clear();
          chosen.add(root);
          globalThis.EasyMotion?.remember(root);
          adapter.restore(values.slice());
          highlight();
          remember();
          status.textContent = t("已定格画面 ", "Paused on frame ") + pick.querySelector("i").textContent;
        };
      }
      if (presets.length && !guide.querySelector(".pair-how")) {
        const hint = document.createElement("span");
        hint.className = "pair-how";
        const see = document.createElement("a");
        see.href = "#" + root.id;
        see.textContent = t("回看图 ↑", "View figure ↑");
        hint.append(t("点 A 或 B 定格　", "Select A or B to pause · "), see);
        guide.querySelector("strong").after(hint);
      }
    }
    function sync() {
      chosen.add(root);
      clear();
      queueMicrotask(() => {highlight(); remember();});
    }
    highlight();
    for (const kind of ["input","change","click","pointerup","keyup"]) root.addEventListener(kind,sync,true);
    if (saved) remember();
    button.onclick = async () => {
      chosen.add(root);
      root.querySelector('button[data-playing="true"]')?.click();
      clear();
      const token = serial;
      remember();
      const url = link(root, location.href);
      if (!url) {
        status.textContent = t("当前设置无法保存，请复位后再试。", "Cannot save these settings. Reset and try again.");
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        if (serial !== token) return;
        status.textContent = t("已复制，打开时停在这一帧。", "Copied. Opens paused on this frame.");
        setTimeout(() => { if (serial === token) clear(); }, 4200);
      } catch {
        if (serial !== token) return;
        // A plain HTTP site can still expose the link for manual copying.
        const box = document.createElement("input");
        box.readOnly = true;
        box.value = url;
        box.setAttribute("aria-label", t("复制此链接", "Copy this link"));
        box.onclick = () => box.select();
        const close = document.createElement("button");
        close.type = "button";
        close.textContent = t("关闭", "Close");
        close.onclick = () => { clear(); button.focus({preventScroll:true}); };
        field.replaceChildren(box,close);
        field.hidden = false;
        status.textContent = t("请复制下方链接", "Copy the link below");
        box.focus();
        box.select();
      }
    };
    field.addEventListener("keydown", e => {
      if (e.key === "Escape") { clear(); button.focus({preventScroll:true}); }
    });
  }
  globalThis.EasyScenes = Object.freeze({register,link,isPaused});
})();
