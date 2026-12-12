/* Enumerate the observed pools exactly. The probability plot uses a separate,
   specified sampling law. No random trials are hidden behind the animation. */
(() => {
  "use strict";
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pct = (x) => {
    if (x > 0 && x < 0.00005) return "&lt;0.01%";
    if (x < 1 && x > 0.99995) return "&gt;99.99%";
    return (100 * x).toFixed(2).replace(/\.?0+$/, "") + "%";
  };
  const colors = ["var(--pk-t)", "var(--pk-o)", "var(--pk-r)"];
  const symbols = ["✓", "!", "×"];
  const records = [
    [
      [14, 4],
      [11, 8],
      [11, 7],
      [14, 9],
      [14, 5],
      [10, 3],
    ],
    [
      [14, 4],
      [11, 8],
      [14, 9],
    ],
    [
      [14, 4],
      [10, 8],
      [12, 7],
      [14, 9],
      [14, 5],
      [10, 3],
    ],
    [
      [11, 4],
      [11, 8],
      [11, 7],
      [11, 9],
      [11, 5],
      [11, 3],
    ],
  ];
  const makeCards = (index, fix = false) =>
    records[index].map(([value, score], i) => ({
      id: i + 1,
      value,
      score: fix && i === 3 ? 6 : score,
      ok: value === 11,
    }));
  function verdict(cards, vote) {
    const votes = new Map();
    for (const { value } of cards) votes.set(value, (votes.get(value) || 0) + 1);
    const weight = (card) => (vote ? votes.get(card.value) : card.score);
    // Strict inequality retains the earliest occurrence when votes tie.
    const pick = cards.reduce((best, card) => (weight(card) > weight(best) ? card : best));
    const hit = cards.some((c) => c.ok);
    return { pick, hit, kind: pick.ok ? 0 : hit ? 1 : 2, votes };
  }
  function tickets(k, mode) {
    const cards = makeCards(0, mode === 2);
    return { cards, ...verdict(cards.slice(0, k), mode === 1) };
  }
  function pool(k, index = 0) {
    const cards = makeCards(index);
    const n = cards.length,
      c = cards.filter((v) => v.ok).length;
    if (!Number.isInteger(k) || k < 1 || k > n) throw new RangeError("Require 1 ≤ k ≤ n");
    const groups = [],
      counts = [0, 0, 0];
    function grow(first, subset) {
      if (subset.length === k) {
        const { pick, kind } = verdict(subset, false);
        groups.push({ ids: subset.map((c) => c.id), pick, kind });
        counts[kind]++;
        return;
      }
      for (let i = first; i <= n - (k - subset.length); i++) grow(i + 1, subset.concat(cards[i]));
    }
    grow(0, []);
    const total = groups.length;
    return {
      cards,
      n,
      c,
      groups,
      counts,
      total,
      hit: (total - counts[2]) / total,
      selected: counts[0] / total,
      plug: 1 - (1 - c / n) ** k,
    };
  }
  function risk(k, p, q, rho) {
    const freshHit = 1 - (1 - p) ** k;
    const freshPick = (1 - q) ** k - (1 - p - q) ** k;
    const mix = (x) => rho * p + (1 - rho) * x;
    const hit = mix(freshHit),
      selected = mix(freshPick);
    return { hit, selected, miss: hit - selected, none: 1 - hit };
  }
  const status = (t, i) =>
    [t("选对", "Picked right"), t("有对却选错", "Missed a hit"), t("全错", "All wrong")][i];
  const result = (t, ok) => (ok ? t("正确", "Correct") : t("错误", "Incorrect"));
  const badge = (a, b, color) => `<div><span>${a}</span><b style="color:${color}">${b}</b></div>`;
  const stats = (items) => `<div class="pk-stats">${items.join("")}</div>`;
  function ticketFrame(t, { k, mode }) {
    const { cards, pick, hit, kind, votes } = tickets(k, mode);
    const rows = cards
      .map(({ id, value, score, ok }) => {
        const seen = id <= k,
          winning = seen && (mode === 1 ? value === pick.value : id === pick.id);
        const color = ok ? colors[0] : colors[2],
          count = mode === 1 ? votes.get(value) : score;
        const bar = seen
          ? `<span><i style="width:${(100 * count) / (mode === 1 ? 6 : 10)}%;background:${color}"></i></span>${count}`
          : "—";
        const rank = winning ? t("，胜出", ", winning") : "";
        const answer = seen ? value + " " + result(t, ok) : t("未揭开", "Not yet shown");
        return `<div class="pk-row${winning ? " pk-winning" : ""}${seen ? "" : " pk-hidden"}${id === k ? " pk-current" : ""}" role="row">
        <span role="cell" aria-label="${id}${rank}">${winning ? "★ " : ""}${id}</span>
        <b role="cell" aria-label="${answer}" style="color:${seen ? color : "inherit"}">${seen ? (ok ? "✓ " : "× ") + value : "?"}</b>
        <div role="cell" class="pk-points">${bar}</div></div>`;
      })
      .join("");
    const info =
      mode === 1
        ? [...votes].map(([value, count]) => value + " × " + count).join("　")
        : t("得分最高", "Top score") + " · #" + pick.id + "　" + pick.score + " / 10";
    return {
      plot: `<div role="table" aria-label="${t("按生成顺序揭开卡片", "Cards in generation order")}" class="pk-list">
        <div class="pk-row pk-label" role="row"><span role="columnheader">${t("卡", "Card")}</span><span role="columnheader">${t("答案", "Answer")}</span><span role="columnheader">${mode === 1 ? t("该答案总票数", "Votes for answer") : t("验证器打分", "Verifier score")}</span></div>${rows}</div>`,
      details:
        `<div class="pk-note">${info}</div>` +
        stats([
          badge(
            t("有答对吗", "Any correct?"),
            hit ? t("有", "Yes") : t("没有", "No"),
            hit ? colors[0] : colors[2],
          ),
          badge(t("★ 交卷", "★ Submit"), pick.value, "currentColor"),
          badge(t("结果", "Result"), status(t, kind), colors[kind]),
        ]),
    };
  }
  const subsetMsg = (t, { ids, pick, kind }) =>
    t("组合", "Set") +
    " " +
    ids.join(" · ") +
    t("，选第 ", ", pick #") +
    pick.id +
    t(" 张", "") +
    " → " +
    pick.value +
    "　" +
    status(t, kind);
  function poolFrame(t, { k, batch }) {
    const data = pool(k, batch);
    const { cards, n, c, groups, counts, total, hit, selected, plug } = data;
    const poolCards = cards
      .map(
        (card) => `<div data-id="${card.id}" role="img"
      aria-label="${t("卡号", "Card ")}${card.id}, ${result(t, card.ok)}, ${t("得分", "score ")}${card.score}"><span>#${card.id}</span>
      <b style="color:${card.ok ? colors[0] : colors[2]}">${card.ok ? "✓" : "×"}</b>
      <span>${card.score}</span></div>`,
      )
      .join("");
    const cells = groups
      .map(
        (group, i) => `<button type="button" data-set="${i}" data-kind="${group.kind}"
      aria-label="${subsetMsg(t, group)}" aria-pressed="false" style="--pk-hue:${colors[group.kind]}">
      <b>${symbols[group.kind]}</b> ${group.ids.join("")}</button>`,
      )
      .join("");
    const legend = counts
      .map((count, i) => `<span style="color:${colors[i]}">${symbols[i]} ${status(t, i)} ${count}</span>`)
      .join("");
    return {
      data,
      plot: `<div class="pk-pool">
        <div class="pk-deck"><div><span>${t("卡号", "ID")}</span><span>${t("对错", "Key")}</span><span>${t("分数", "Score")}</span></div>${poolCards}</div>
        <div class="pk-legend">${legend}</div>
        <div class="pk-sets" style="--pk-cols:${Math.min(total, k <= 3 ? 4 : k === 4 ? 3 : 2)}" role="group" aria-label="${t("选一个组合查看交卷", "Choose a set to see the submission")}">${cells}</div>
        <div class="pk-focus" role="status">${t("点任意组合，查看选中哪张卡。", "Tap a set to see the winning card.")}</div></div>`,
      details:
        `<div class="pk-note">n = ${n}　c = ${c}　k = ${k}<br>${t("有正确答案", "With a hit")} ${total - counts[2]}/${total}　·　${t("交卷答对", "Picked right")} ${counts[0]}/${total}</div>` +
        stats([
          badge("pass@" + k, pct(hit), colors[0]),
          badge(t("交卷答对", "Picked right"), pct(selected), "var(--pk-p)"),
          badge(t("代入 c/n", "Plug in c/n"), pct(plug), "currentColor"),
        ]),
    };
  }
  function riskFrame(t, { k, p, q, rho }, width) {
    const W = Math.max(226, Math.min(500, Math.round(width || 270)));
    const H = W < 320 ? 194 : 220;
    const points = list(16, (i) => risk(i + 1, p, q, rho));
    const now = points[k - 1],
      purple = "var(--pk-p)";
    const x = (n) => +(36 + ((W - 51) * (n - 1)) / 15).toFixed(3),
      y = (v) => +(H - 28 - (H - 44) * v).toFixed(3);
    const path = (field) => points.map((v, i) => x(i + 1) + "," + y(v[field])).join(" ");
    const dots = (field) => points.map((v, i) => [x(i + 1), y(v[field])]);
    const shaded = [...dots("hit"), ...dots("selected").reverse()].map((d) => d.join(",")).join(" ");
    const text = (u, v, label, anchor = "middle") =>
      `<text x="${u}" y="${v}" text-anchor="${anchor}">${label}</text>`;
    let drawing = "";
    for (const value of [0, 0.5, 1]) {
      drawing +=
        `<path d="M36 ${y(value)}H${x(16)}" stroke="currentColor" opacity=".28"/>` +
        text(29, y(value) + 4, value * 100, "end");
    }
    for (const i of [1, 4, 8, 12, 16]) drawing += text(x(i), H - 8, i);
    drawing +=
      text(17, H - 8, "k") +
      `<path d="M${x(k)} 11V${y(0)}" stroke="currentColor" stroke-dasharray="2 3"/>
      <polygon points="${shaded}" fill="${colors[1]}" fill-opacity=".16"/>
      <polyline points="${path("hit")}" fill="none" stroke="${colors[0]}" stroke-width="2.7"/>
      <polyline points="${path("selected")}" fill="none" stroke="${purple}" stroke-width="2.5" stroke-dasharray="5 3"/>
      <circle cx="${x(k)}" cy="${y(now.hit)}" r="6.2" fill="var(--pk-bg)" stroke="${colors[0]}" stroke-width="2.5"/>
      <rect x="${x(k) - 3.6}" y="${y(now.selected) - 3.6}" width="7.2" height="7.2" fill="${purple}"/>`;
    const hit = t("有答对", "Hit"),
      picked = t("选对", "Pick"),
      lost = t("漏选", "Missed");
    const alt = `k = ${k}, ${hit} ${pct(now.hit)}, ${picked} ${pct(now.selected)}, ${lost} ${pct(now.miss)}`;
    const boxes = list(8, (i) => {
      const type = i < 8 * p ? 0 : i < 8 * (p + q) ? 1 : 2;
      return `<span style="--pk-hue:${colors[type]}">${["✓", "!", "×"][type]}</span>`;
    }).join("");
    return {
      plot: `<div class="pk-draw">
        <div class="pk-chips" aria-hidden="true">${boxes}</div>
        <div class="pk-legend"><span style="color:${colors[0]}">✓ ${t("正确", "Right")} ${8 * p}/8</span><span style="color:${colors[1]}">! ${t("高分错", "Trap")} ${8 * q}/8</span><span style="color:${colors[2]}">× ${t("低分错", "Other")} ${8 * (1 - p - q)}/8</span></div>
        <div class="pk-legend"><span style="color:${colors[0]}">○ ${hit} (%)</span><span style="color:${purple}">■ ${picked} (%)</span><span style="color:${colors[1]}">▧ ${lost}</span></div>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${drawing}</svg></div>`,
      details: stats([
        badge(hit, pct(now.hit), colors[0]),
        badge(picked, pct(now.selected), purple),
        badge(lost, pct(now.miss), colors[1]),
      ]),
    };
  }

  const config = (t) => ({
    tickets: {
      name: t("六张答题卡", "Six answer cards"),
      start: { k: 1, mode: 0 },
      max: () => 6,
      presets: [1, 2, 3, 4, 5, 6],
      draw: ticketFrame,
      delay: 2250,
      controls: [
        [
          "mode",
          t("交卷规则", "Select"),
          [
            [0, t("最高分", "Top score")],
            [1, t("投票", "Vote")],
            [2, t("修正 4 号", "Fix #4")],
          ],
        ],
      ],
    },
    pool: {
      name: t("枚举所有抽法", "Every possible subset"),
      start: { k: 2, batch: 0 },
      max: (s) => records[s.batch].length,
      presets: [1, 2, 3, 4, 5, 6],
      draw: poolFrame,
      delay: 3250,
      controls: [
        [
          "batch",
          t("总数 / 答对数", "Total / correct"),
          [
            [0, "6 / 2"],
            [1, "3 / 1"],
            [2, "6 / 0"],
            [3, "6 / 6"],
          ],
        ],
      ],
    },
    risk: {
      name: t("生成与选择的概率", "Generating and selecting"),
      start: { k: 1, p: 2 / 8, q: 1 / 8, rho: 0 },
      max: () => 16,
      presets: [1, 2, 4, 8, 16],
      draw: riskFrame,
      delay: 780,
      controls: [
        ["p", t("正确 p", "Right p"), [1, 2, 4].map((v) => [v / 8, v + "/8"])],
        ["q", t("高分错 q", "Trap q"), [0, 1, 2, 4].map((v) => [v / 8, v + "/8"])],
        [
          "rho",
          t("整批复制 ρ", "Copy batch ρ"),
          [
            [0, "0"],
            [0.5, "½"],
            [1, "1"],
          ],
        ],
      ],
    },
  });
  if (typeof module !== "undefined" && module.exports) module.exports = { tickets, pool, risk, config };
  if (typeof document === "undefined") return;
  function mount(root) {
    const zh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const key = root.dataset.passk,
      info = config(t)[key];
    if (!info) return () => {};
    const state = { ...info.start };
    let focus = -1;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      active = true,
      timer,
      frame;
    root.classList.add("ai-act");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", info.name);
    const group = ([field, label, items]) =>
      `<div class="pk-set" role="group" aria-label="${label}">${field === "k" ? "" : `<b>${label}</b>`}${items.map(([v, name]) => `<button type="button" data-pk="${field}" data-num="${v}">${name}</button>`).join("")}</div>`;
    root.innerHTML = `<div class="pk-head">
      <button class="pk-play" type="button"></button>
      <label><b></b><input type="range" min="1" max="${info.max(state)}" step="1" aria-label="${t("候选数 k", "Candidates k")}"></label>
      <button data-reset type="button">${t("复位", "Reset")}</button>
    </div>
    <div class="pk-controls">
      ${group(["k", t("候选数 k", "Candidates k"), info.presets.map((n) => [n, "k=" + n])])}
      ${info.controls.map(group).join("")}
    </div>
    <div class="pk-plot"></div>
    <div class="pk-details" aria-atomic="true"></div>`;
    const get = (selector) => root.querySelector(selector);
    const play = get(".pk-play"),
      slider = get("input"),
      value = get(".pk-head b"),
      plot = get(".pk-plot"),
      details = get(".pk-details"),
      marks = root.querySelectorAll("[data-pk]");
    function render() {
      const max = info.max(state);
      state.k = Math.min(state.k, max);
      slider.max = max;
      slider.value = state.k;
      value.textContent = "k = " + state.k;
      slider.setAttribute("aria-valuetext", value.textContent);
      marks.forEach((b) => {
        b.disabled = b.dataset.pk === "k" && +b.dataset.num > max;
        b.setAttribute("aria-pressed", String(state[b.dataset.pk] === +b.dataset.num));
      });
      focus = -1;
      frame = info.draw(t, state, plot.clientWidth - 22);
      plot.innerHTML = frame.plot;
      details.innerHTML = frame.details;
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      root.dataset.moving = String(active && playing && visible && !document.hidden);
      details.setAttribute("aria-live", playing ? "off" : "polite");
      if (!active || !playing || !visible || document.hidden) return;
      const hold = key === "risk" && info.presets.includes(state.k) ? 2 : 1;
      timer = setTimeout(() => {
        state.k = state.k === info.max(state) ? 1 : state.k + 1;
        render();
        sync();
      }, info.delay * hold);
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.onfocus = slider.onpointerdown = pause;
    slider.oninput = () => {
      pause();
      state.k = +slider.value;
      render();
    };
    marks.forEach(
      (b) =>
        (b.onclick = () => {
          pause();
          state[b.dataset.pk] = +b.dataset.num;
          render();
        }),
    );
    get("[data-reset]").onclick = () => {
      pause();
      Object.assign(state, info.start);
      render();
    };
    function highlight(index) {
      focus = index;
      const selected = frame.data.groups[index];
      plot.querySelectorAll("[data-set]").forEach((b) =>
        b.setAttribute("aria-pressed", String(+b.dataset.set === index))
      );
      plot.querySelectorAll("[data-id]").forEach((c) => {
        c.classList.toggle("pk-active", selected.ids.includes(+c.dataset.id));
        c.classList.toggle("pk-winner", selected.pick.id === +c.dataset.id);
      });
      get(".pk-focus").textContent = subsetMsg(t, selected);
    }
    if (key === "pool") {
      plot.onfocusin = plot.onpointerdown = pause;
      plot.onclick = (e) => {
        const target = e.target.closest("[data-set]");
        if (!target) return;
        pause();
        highlight(+target.dataset.set);
      };
    }
    const observer = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(root);
    let width = plot.clientWidth;
    const resize = new ResizeObserver(() => {
      if (active && width !== plot.clientWidth) {
        width = plot.clientWidth;
        render();
      }
    });
    if (key === "risk") resize.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    // Store probabilities in eighths and the copy rate in halves. The pool
    // has a separate, optional selected subset, indexed within the given k.
    globalThis.EasyScenes?.register(root, {
      read: () => key === "tickets" ? [state.k, state.mode] :
        key === "pool" ? [state.k, state.batch, focus] :
        [state.k, 8 * state.p, 8 * state.q, 2 * state.rho],
      valid: ([k, a, b, r]) => {
        if (k < 1) return false;
        if (key === "pool") return a >= 0 && a < records.length && k <= records[a].length &&
          b >= -1 && b < pool(k, a).groups.length;
        if (k > info.max()) return false;
        return key === "tickets" ? a >= 0 && a <= 2 :
          [1, 2, 4].includes(a) && [0, 1, 2, 4].includes(b) && r >= 0 && r <= 2;
      },
      restore: ([k, a, b, r]) => {
        pause();
        state.k = k;
        if (key === "tickets") state.mode = a;
        else if (key === "pool") state.batch = a;
        else Object.assign(state, { p: a / 8, q: b / 8, rho: r / 2 });
        render();
        if (key === "pool" && b >= 0) highlight(b);
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-passk]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
