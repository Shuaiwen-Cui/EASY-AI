(() => {
  "use strict";

  // Integer percentages avoid accidentally rounding an exact rank up.
  function radius(errors, percent) {
    const k = Math.ceil(((errors.length + 1) * percent) / 100);
    const q = k <= 0 ? -Infinity : k > errors.length ? Infinity : [...errors].sort((a, b) => a - b)[k - 1];
    return { k, q };
  }
  function cards(tied = false, target = 80) {
    const scores = [0, 1, 2, 3, 4, 5, 6, 7, tied ? 7 : 8, 9];
    return scores.map((score, i) => {
      const observed = scores.filter((_, j) => i !== j);
      const { k, q } = radius(observed, target);
      return { observed, score, k, q, hit: score <= q };
    });
  }
  function series(shift = true) {
    const block = [2, 1, 3, 8, 2, 5, 9, 0, 6, 4];
    return block.concat(block.map((v) => v + (shift ? 8 : 0)));
  }
  function replay(errors) {
    const history = [0, 1, 2, 3, 4, 5, 6, 7, 9];
    const fixed = radius(history, 80).q;
    let alpha = 20;
    return errors.map((score) => {
      const rolling = radius(history, 80).q;
      const { k, q } = radius(history, 100 - alpha);
      const hit = score <= q;
      const next = alpha + (hit ? 2 : -8);
      const row = { score, fixed, rolling, alpha, k, q, hit, next };
      history.shift();
      history.push(score);
      alpha = next;
      return row;
    });
  }

  const ink = {
    purple: "var(--a-line)",
    good: "var(--a-teal)",
    bad: "var(--a-red)",
    gold: "var(--a-tan)",
    grid: "var(--a-grid)",
    paper: "var(--md-default-bg-color)",
  };
  const resultColor = (hit) => (hit ? ink.good : ink.bad);
  const show = (value) => (value === Infinity ? "∞" : value);
  const interval = (q) => (q === Infinity ? "[0, ∞)" : `[${Math.max(0, 20 - q)}, ${20 + q}]`);
  const stat = (caption, value, color) => `<div>${caption}<b style="color:${color}">${value}</b></div>`;
  const line = (x, y, a, b, stroke, width = 1, extra = "") =>
    `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const label = (x, y, value, color = "currentColor", align = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${align}" style="color:${color}">${value}</text>`;
  function rankView(t, stage, state) {
    const all = cards(state.alt, state.target);
    const { score, k, q, hit, observed } = all[state.frame - 1];
    const mark = resultColor(hit);
    const total = all.filter((d) => d.hit).length;
    const end = 5 * Math.min(10, q);
    const pos = 50 + score * 5;
    stage.innerHTML = `
      <div class="cf-scene">
        <div class="cf-key"><strong>${t("揭晓后回放 · 留出哪一张？", "Replay · Which card is held out?")}</strong>
          <span>${t("✓ 盖住　× 漏掉", "✓ covered　× missed")}</span></div>
        <div class="cf-cards" aria-hidden="true">${all
          .map(
            (d, i) =>
              `<div style="--cf-color:${resultColor(d.hit)}" class="${i + 1 === state.frame ? "cf-held" : ""}"><b>${d.score}</b><span>${d.hit ? "✓" : "×"}</span></div>`,
          )
          .join("")}</div>
        <div class="cf-key"><strong>${t("剩下 9 个误差，末尾补 ∞", "9 remaining errors, then ∞")}</strong><b style="color:${ink.purple}">k = ${k}</b></div>
        <div class="cf-cards cf-ordered" role="img" aria-label="${observed.join(", ")}, ∞">${[
          ...observed,
          Infinity,
        ]
          .map(
            (v, i) =>
              `<div class="${i + 1 === k ? "cf-k" : ""}"><span>${i + 1}</span><b>${show(v)}</b></div>`,
          )
          .join("")}</div>
        <div class="cf-key"><strong>${t("页数 · 预测 20", "Pages · prediction 20")}</strong>
          <b style="color:${mark}">${hit ? t("✓ 盖住", "✓ Covered") : t("× 漏掉", "× Missed")} · ${t("实际", "actual")} ${20 + score}</b></div>
        <div class="cf-axis" aria-hidden="true">
          <div class="cf-band" style="left:${50 - end}%;right:${50 - end}%">${q === Infinity ? "<span>‹</span><span>›</span>" : ""}</div>
          ${[10, 15, 20, 25, 30].map((v) => `<span style="left:${(v - 10) * 5}%">${v}</span>`).join("")}
          <i style="left:${pos}%;--cf-color:${mark}"></i>
        </div>
      </div>
      <div class="readings">
        ${stat(t("半径 q", "Radius q"), show(q), ink.purple)}
        ${stat(t("预测区间", "Interval"), interval(q), ink.purple)}
        ${stat(t("轮流留出", "All turns"), total + " / 10", ink.good)}
      </div>
      <div class="step-note">${t(
        `第 ${state.frame} 张的误差为 ${score}。${score} ${hit ? "≤" : ">"} ${show(q)}，${hit ? "区间内" : "区间外"}。`,
        `Card ${state.frame} has error ${score}. ${score} ${hit ? "≤" : ">"} ${show(q)} → ${hit ? "inside" : "outside"}.`,
      )}</div>`;
  }

  function driftView(t, stage, state) {
    const count = state.frame;
    const rows = replay(series(!state.alt)).slice(0, count);
    const now = rows[count - 1];
    const W = Math.max(230, stage.clientWidth - 22);
    const dx = (W - 30) / 20;
    const x = (i) => 24 + (i + 0.5) * dx;
    const y = (s) => 180 - s * 8;
    // Show the error on the same scale as the radii. Infinity gets its own marker.
    const split = x(9.5);
    let svg = `<rect x="${split}" width="${10 * dx}" y="22" height="158" fill="${ink.gold}" opacity=".055"/>
      ${label(x(4.5), 15, t("前 10 天", "Days 1–10"))}
      ${label(x(14.5), 15, state.alt ? t("原样重复", "Repeat") : t("每天多读 8 页", "+8 pages/day"), ink.gold)}
      ${line(split, 22, split, 180, ink.gold, 1, 'stroke-dasharray="3 3"')}`;
    for (const n of [0, 7, 12, 17]) {
      svg +=
        label(18, y(n) + 4, n, n === 7 ? ink.gold : "currentColor", "end") +
        line(
          24,
          y(n),
          W - 6,
          y(n),
          n === 7 ? ink.gold : ink.grid,
          n === 7 ? 1.8 : 1,
          n === 7 ? 'stroke-dasharray="5 3"' : "",
        );
    }
    for (const day of [1, 5, 10, 15, 20]) svg += label(x(day - 1), 199, day);
    svg += `<rect x="${x(count - 1) - dx / 2}" y="22" width="${dx}" height="158" fill="${ink.purple}" opacity=".09"/>`;
    rows.forEach((row, i) => {
      const center = x(i),
        top = row.q === Infinity ? 35 : y(row.q);
      svg +=
        line(center, y(0), center, top, ink.purple, dx * 0.62, 'opacity=".19"') +
        line(center - dx * 0.31, top, center + dx * 0.31, top, ink.purple, 2);
      if (row.q === Infinity) svg += label(center, 31, "∞", ink.purple);
      const s = y(row.score),
        r = Math.min(dx * 0.29, 4.2);
      svg += row.hit
        ? `<circle cx="${center}" cy="${s}" r="${r}" fill="${ink.good}" stroke="${ink.paper}" stroke-width=".75"/>`
        : line(center - r, s - r, center + r, s + r, ink.bad, 2.3) +
          line(center - r, s + r, center + r, s - r, ink.bad, 2.3);
    });
    const covered = (key) => rows.filter((row) => row.score <= row[key]).length + " / " + count;
    const unbounded = rows.filter((row) => row.q === Infinity).length;
    stage.innerHTML = `<div class="cf-scene">
      <div class="cf-key"><strong>${t("误差与半径 · 页", "Error and radius · pages")}</strong>
      <span>${t("横轴为天数", "Horizontal axis · day")}</span></div>
      <div class="cf-legend">
        <span style="color:${ink.gold}">┄ ${t("固定 7", "Fixed 7")}</span>
        <span style="color:${ink.purple}">▮ ${t("自适应半径", "Adaptive radius")}</span>
        <span style="color:${ink.good}">● ${t("盖住", "Inside")}</span>
        <span style="color:${ink.bad}">× ${t("漏掉", "Outside")}</span></div>
      <svg viewBox="0 0 ${W} 206" aria-hidden="true">${svg}</svg>
      <div class="cf-key"><strong>${t("今日误差", "Error today")} ${now.score}</strong><b style="color:${ink.purple}">${t("自适应区间", "Adaptive interval")} ${interval(now.q)}</b></div>
      <div class="cf-key"><span>${t("滚动半径", "Rolling radius")} ${now.rolling}</span>
        <span style="color:${ink.purple}">${t("自适应", "Adaptive")} · k = ${now.k} → q = ${show(now.q)}</span></div>
      <div class="cf-feedback" style="--cf-color:${resultColor(now.hit)}">
       <span>α<sub>t</sub> = ${now.alpha}%</span>→<b>${now.hit ? t("盖住 +2", "Hit +2") : t("漏掉 −8", "Miss −8")}</b>→<span>${t("明日", "Next")} ${now.next}%</span>
      </div>
    </div>
    <div class="readings">
      ${stat(t("固定", "Fixed"), covered("fixed"), ink.gold)}
      ${stat(t("滚动", "Rolling"), covered("rolling"), "currentColor")}
      ${stat(t("自适应", "Adaptive"), covered("q"), ink.purple)}
    </div>
    <div class="step-note">${t(`累计盖住的天数 ↑　自适应区间有 ${unbounded} 天没有上限。`, `Days covered above · Adaptive intervals without an upper limit — ${unbounded}`)}</div>`;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { radius, cards, series, replay, rankView, driftView };
  }
  if (typeof document === "undefined") return;

  function mount(root) {
    const zh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const rank = root.dataset.conformal === "rank";
    const initial = rank ? 9 : 1;
    const max = rank ? 10 : 20;
    const view = rank ? rankView : driftView;
    const targets = [50, 75, 80, 90, 95];
    const state = { frame: initial, alt: false, target: 80 };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const name = rank ? t("留出的卡片", "Held-out card") : t("回放天数", "Day");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer;
    root.classList.add("ai-act");
    root.setAttribute("role", "group");
    root.setAttribute(
      "aria-label",
      rank
        ? t("轮流留出一张误差卡", "Hold out one error card at a time")
        : t("阅读日记逐日回放", "Reading diary replay"),
    );
    const modes = rank
      ? [t("无同分", "Distinct"), t("两个 7", "Two 7s")]
      : [t("第 11 天起多读", "Read more from day 11"), t("原样重复", "Repeat")];
    root.innerHTML = `<div class="run">
      <button class="play-toggle" type="button"></button>
      <label><span class="reading"></span><input type="range" min="1" max="${max}" step="1" aria-label="${name}"></label>
    </div>
    <div class="adjust">
      <div><button type="button" data-step="-1" aria-label="${t("上一步", "Previous")}">←</button>
      <button type="button" data-step="1" aria-label="${t("下一步", "Next")}">→</button>
      <button type="button" data-reset>${t("重置", "Reset")}</button></div>
      ${rank ? `<label>${t("目标", "Target")}<select>${targets.map((v) => `<option value="${v}">${v}%</option>`).join("")}</select></label>` : ""}
      <div>${modes.map((v, i) => `<button type="button" data-mode="${i}">${v}</button>`).join("")}</div>
    </div>
    <div class="stage"></div>`;
    const get = (selector) => root.querySelector(selector);
    const play = get(".play-toggle"),
      stage = get(".stage"),
      slider = get("input"),
      select = get("select");
    const modesEls = root.querySelectorAll("[data-mode]");
    function draw() {
      slider.value = state.frame;
      get(".reading").textContent =
        (rank ? t("卡片 ", "Card ") : t("第 ", "Day ")) + state.frame + (!rank && zh ? " 天" : "");
      if (select) select.value = state.target;
      modesEls.forEach((el, i) => el.setAttribute("aria-pressed", String(Boolean(i) === state.alt)));
      if (rank) {
        const old = stage.querySelector(".cf-band"),
          dot = stage.querySelector(".cf-axis i");
        if (old) stage.style.setProperty("--cf-old-edge", old.style.left);
        if (dot) stage.style.setProperty("--cf-old-pos", dot.style.left);
      }
      view(t, stage, state);
    }
    function step(delta) {
      state.frame = ((state.frame - 1 + max + delta) % max) + 1;
      draw();
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      stage.setAttribute("aria-live", playing ? "off" : "polite");
      if (playing && visible && !document.hidden) {
        const delay = rank ? (state.frame === initial ? 3100 : 1550) : state.frame === max ? 3800 : 1300;
        timer = setTimeout(() => {
          step(1);
          sync();
        }, delay);
      }
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.oninput = () => {
      pause();
      state.frame = +slider.value;
      draw();
    };
    slider.onpointerdown = pause;
    root.querySelectorAll("[data-step]").forEach(
      (el) =>
        (el.onclick = () => {
          pause();
          step(+el.dataset.step);
        }),
    );
    get("[data-reset]").onclick = () => {
      pause();
      Object.assign(state, { frame: initial, alt: false, target: 80 });
      draw();
    };
    if (select) {
      select.onpointerdown = pause;
      select.onchange = () => {
        pause();
        state.target = +select.value;
        draw();
      };
    }
    modesEls.forEach(
      (el, i) =>
        (el.onclick = () => {
          pause();
          state.alt = Boolean(i);
          draw();
        }),
    );
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    let width = stage.clientWidth;
    const resize = new ResizeObserver(() => {
      if (active && width !== stage.clientWidth) {
        width = stage.clientWidth;
        draw();
      }
    });
    resize.observe(root);
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    draw();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => rank ? [state.frame, +state.alt, state.target] : [state.frame, +state.alt],
      valid: ([frame, alt, target]) =>
        frame >= 1 && frame <= max && (alt === 0 || alt === 1) && (!rank || targets.includes(target)),
      restore([frame, alt, target = 80]) {
        pause();
        Object.assign(state, { frame, alt: Boolean(alt), target });
        draw();
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", pause);
    };
  }
  let cleanups = [];
  function init() {
    cleanups.forEach((fn) => fn());
    cleanups = Array.from(document.querySelectorAll("[data-conformal]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
