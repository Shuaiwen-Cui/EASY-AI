// Calibration checks for a binary predicted label. A hit means that the
// assigned label was correct. The outcome need not be the positive class.
(() => {
  "use strict";
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const batches = [
    [80, "1101101110"],
    [80, "1110111101"],
    [60, "0101001010"],
    [70, "1111110111"],
    [90, "1111111111"],
  ];
  function reveal(count) {
    const groups = [];
    const rows = batches.slice(0, count).map(([score, bits]) => {
      const hits = sum([...bits].map(Number));
      let g = groups.find((d) => d.score === score);
      if (!g) {
        g = { score, n: 0, hits: 0 };
        groups.push(g);
      }
      g.n += bits.length;
      g.hits += hits;
      return { score, hits, bits };
    });
    groups.forEach((g) => {
      g.expected = (g.score * g.n) / 100;
      g.observed = (100 * g.hits) / g.n;
      g.gap = g.hits - g.expected;
    });
    return { rows, groups: groups.sort((a, b) => a.score - b.score), focus: rows.at(-1).score };
  }

  const data = reveal(batches.length).groups;
  const size = sum(data.map((g) => g.n)),
    correct = sum(data.map((g) => g.hits));
  const brier = (rows, fn) =>
    sum(
      rows.map((g) => {
        const p = fn(g);
        return g.hits * (1 - p) ** 2 + (g.n - g.hits) * p ** 2;
      }),
    ) / size;
  // The reference forecast is fixed at the original album's accuracy.
  // A three-bit mask controls boundaries after 60, 70 and 80.
  // Each step toggles just one boundary, including the loop back to 7.
  const masks = [7, 6, 2, 0, 4, 5, 1, 3];
  function pool(mask, oneMiss = false) {
    const rows = data.map((g) =>
      oneMiss && g.score === 90 ? { ...g, hits: g.hits - 1, gap: g.gap - 1, observed: 90 } : g,
    );
    const raw = brier(rows, (g) => g.score / 100),
      flat = brier(rows, () => correct / size);
    const flatECE = Math.abs(sum(rows.map((g) => g.hits)) - correct) / size;
    const bins = [];
    rows.forEach((g, i) => {
      if (!i || mask & (1 << (i - 1))) bins.push({ scores: [], n: 0, hits: 0, expected: 0, gap: 0 });
      const b = bins.at(-1);
      b.scores.push(g.score);
      for (const key of ["n", "hits", "expected", "gap"]) b[key] += g[key];
    });
    const misses = sum(bins.map((b) => Math.abs(b.gap)));
    return { bins, misses, ece: misses / size, raw, flat, flatECE, groups: rows };
  }

  // Separate calibration data and two disjoint toy test albums.
  const albums = [
    { n: 12, hits: [8, 9] },
    { n: 10, hits: [7, 8] },
    { n: 10, hits: [8, 9] },
  ];
  const temps = Array.from({ length: 9 }, (_, i) => 1 + i / 4);
  function scale(p, T) {
    return 1 / (1 + ((1 - p) / p) ** (1 / T));
  }
  function measure(album, T) {
    const { n, hits } = albums[album];
    const groups = [0.8, 0.9].map((p, i) => {
      const c = scale(p, T),
        k = hits[i];
      return { p, c, n, k, observed: k / n, loss: -k * Math.log(c) - (n - k) * Math.log1p(-c) };
    });
    return { groups, T, nll: sum(groups.map((g) => g.loss)) / (2 * n), accuracy: sum(hits) / (2 * n) };
  }
  const best = temps.reduce((a, b) => (measure(0, a).nll < measure(0, b).nll ? a : b));
  // Test frames never use test labels to choose T.
  const track = temps
    .map((T) => [0, T])
    .concat([
      [0, best],
      [1, best],
      [2, best],
    ]);
  function temperature(step) {
    const [album, T] = track[step];
    return { album, baseline: measure(album, 1), current: measure(album, T), training: measure(0, T) };
  }

  const pct = (x) => Number((100 * x).toFixed(1)) + "%";
  const sign = (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x);
  const pair = (name, value) => `<span>${name}<b>${value}</b></span>`;
  const line = (x, y, u, v, klass = "cal-line") =>
    `<line class="${klass}" x1="${x}" y1="${y}" x2="${u}" y2="${v}"/>`;
  const label = (x, y, s, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  const svg = (h, body) => `<svg viewBox="0 0 300 ${h}" focusable="false" aria-hidden="true">${body}</svg>`;
  function reliabilityPlot(frame, t) {
    const X = (p) => 43 + (p - 30) * 3.36,
      Y = (p) => 249 - (p - 30) * 3.36;
    let g = "";
    for (const p of [30, 40, 50, 60, 70, 80, 90, 100]) {
      g += line(X(p), Y(30), X(p), Y(100)) + line(X(30), Y(p), X(100), Y(p));
      g += label(X(p), 274, p) + label(34, Y(p) + 5, p, "end");
    }
    g += line(X(30), Y(30), X(100), Y(100), "cal-ref");
    for (const { score, observed } of frame.groups) {
      const x = X(score),
        y = Y(observed),
        ref = Y(score);
      g += `<g class="${observed > score ? "cal-under" : "cal-over"}${score === frame.focus ? " cal-latest" : ""}">
        ${line(x, ref, x, y, "cal-stick")}
        <rect x="${x - 4}" y="${ref - 4}" width="8" height="8"/>
        <circle cx="${x}" cy="${y}" r="6"/>
        ${score === frame.focus ? `<circle class="cal-ring" cx="${x}" cy="${y}" r="10"/>` : ""}
      </g>`;
    }
    return `<div class="cal-graph"><strong>${t("纵轴 · 实际答对率 (%)", "Y · Observed accuracy (%)")}</strong>
      ${svg(281, g)}<strong>${t("横轴 · 置信度 (%)", "X · Confidence (%)")}</strong></div>`;
  }
  function reliability(step, t) {
    const frame = reveal(step + 1);
    const cards = batches
      .map(([p, bits], i) => {
        const row = frame.rows[i],
          latest = i === step;
        const tiles = [...bits]
          .map(
            (bit, k) =>
              `<i class="${!row ? "cal-hidden" : bit === "1" ? "cal-check" : "cal-cross"}" style="--cal-index:${k}">${!row ? "·" : bit === "1" ? "✓" : "×"}</i>`,
          )
          .join("");
        return `<div class="cal-roll${latest ? " cal-active" : ""}"><b>${p}%</b>${tiles}<strong>${row ? row.hits + "/10" : "?"}</strong></div>`;
      })
      .join("");
    const g = frame.groups.find((d) => d.score === frame.focus);
    const current = g.hits + "/" + g.n + " = " + g.observed + "%";
    const difference = sign(g.observed - g.score) + " pp";
    const headline = t("本次更新", "Updated") + " · " + g.score + "%";
    const results = `<div class="cal-stats">${pair(headline, current)}${pair(t("实际减预报", "Actual − forecast"), difference)}</div>`;
    const html = `<div class="cal-split"><div>
      <div class="cal-explain">${t("每行 10 张 · ✓ 猜对 · × 猜错", "Ten per row · ✓ correct · × wrong")}</div>
      <div class="cal-rolls">${cards}</div>
      ${results}</div>${reliabilityPlot(frame, t)}</div>`;
    const summary = frame.groups
      .map((d) => d.score + "% → " + d.hits + "/" + d.n + " = " + d.observed + "%")
      .join(" · ");
    return {
      html,
      summary: summary + " · " + headline + " · " + difference,
      note: t(
        "空心方块在理想线上，圆点标实际答对率。外圈标出这次更新。",
        "Squares sit on the ideal line. Dots show observed accuracy. A ring marks the update.",
      ),
    };
  }

  function binning(step, t, oneMiss = false) {
    const { bins, misses, ece, raw, flat, flatECE, groups } = pool(masks[step], oneMiss);
    const labels = [
      t("把握", "Score"),
      t("张数", "Count"),
      t("预期", "Exp."),
      t("答对", "Hits"),
      t("差", "Gap"),
    ];
    const top = [(d) => d.score + "%", (d) => d.n, (d) => d.expected, (d) => d.hits, (d) => sign(d.gap)];
    const rows = top
      .map(
        (get, i) =>
          `<div class="cal-numbers"><span>${labels[i]}</span>${groups
            .map((g) => `<b class="${i !== 4 ? "" : g.gap > 0 ? "cal-under" : "cal-over"}">${get(g)}</b>`)
            .join("")}</div>`,
      )
      .join("");
    const joins = bins
      .map(
        (
          b,
        ) => `<div class="cal-joined ${b.gap > 0 ? "cal-under" : b.gap < 0 ? "cal-over" : "cal-zero"}" style="grid-column:span ${b.scores.length}">
      <b>${sign(b.gap)}</b><span>${b.hits}/${b.n}</span></div>`,
      )
      .join("");
    const expression = bins.map((b) => Math.abs(b.gap)).join(" + ");
    const ratio = `${misses} / ${size} = ${pct(ece)}`;
    const html = `<div class="cal-book">${rows}
      <div class="cal-numbers cal-joins"><span>${t("合并", "Pool")}</span>${joins}</div></div>
      <div class="cal-calc">${t("各箱差值取绝对值再加", "Add the absolute gaps")}<b>${expression}${bins.length > 1 ? " = " + misses : ""}</b></div>
      <div class="cal-total">ECE = ${ratio}</div>
      <div class="cal-compare"><span></span><b>ECE</b><b>Brier</b>
      <span>${t("原始预报", "Original")}</span><strong>${pct(ece)}</strong><strong>${raw.toFixed(4)}</strong>
      <span>${t("全报 76%", "Flat 76%")}</span><strong>${pct(flatECE)}</strong><strong>${flat.toFixed(4)}</strong></div>`;
    const summary = bins
      .map(
        (b) =>
          b.scores.join("%, ") +
          "% · " +
          t("预期 ", "expected ") +
          b.expected +
          t("，答对 ", " hits ") +
          b.hits +
          "/" +
          b.n +
          t("，差 ", " gap ") +
          sign(b.gap),
      )
      .join(" · ");
    const note = oneMiss
      ? t(
          "90% 这一组改为答对 9 张。对照组仍然全报 76%。",
          "Nine hits in the 90% group. The comparison still reports 76% for every photo.",
        )
      : misses === 0
        ? t(
            "各箱合计都吻合。切开 65% 这条边界，检查是否有相反的差值互相抵消。",
            "Each pooled count matches. Split at 65% to uncover offsetting gaps.",
          )
        : t(
            "每个色框上方是整箱的差，下方是答对张数除以总张数。",
            "Each box shows the pooled gap above its hit count and total.",
          );
    return {
      html,
      note,
      summary:
        summary +
        " · ECE " +
        ratio +
        " · Brier " +
        raw.toFixed(4) +
        t(" · 全报 76%", " · Flat 76%") +
        " · ECE " +
        pct(flatECE) +
        " · Brier " +
        flat.toFixed(4),
    };
  }
  function lossCurve(now, t) {
    const X = (x) => 50 + (x - 1) * 113,
      Y = (y) => 142 - (y - 0.59) * 1250;
    let body = "";
    for (const y of [0.6, 0.64, 0.68]) {
      body += line(X(1), Y(y), X(3), Y(y)) + label(44, Y(y) + 5, y.toFixed(2), "end");
    }
    for (const x of [1, 1.5, 2, 2.5, 3]) body += label(X(x), 163, x);
    const points = Array.from({ length: 81 }, (_, i) => {
      const x = 1 + i / 40;
      return X(x) + "," + Y(measure(0, x).nll);
    });
    body +=
      line(X(best), Y(0.59), X(best), Y(0.68), "cal-ref") +
      `<polyline class="cal-curve" points="${points.join(" ")}"/>
       <circle class="cal-pointer" cx="${X(now.T)}" cy="${Y(now.nll)}" r="6"/>`;
    return `<div class="cal-graph"><strong>${t("校准集上的平均对数损失", "Mean log loss on calibration data")}</strong>
      ${svg(171, body)}<span>T = ${now.T} · ${t("损失", "Loss")} ${now.nll.toFixed(4)}</span></div>`;
  }
  function compareHeat(step, t) {
    const { album, baseline, current, training } = temperature(step);
    const names = t(["校准集", "相册 A", "相册 B"], ["Calibration", "Album A", "Album B"]);
    const status = album === 0 && step !== temps.length ? t("试算", "Trying") : t("已锁定", "Locked");
    const title = names[album] + " · " + status + " T = " + current.T;
    const rows = current.groups
      .map(
        ({ p, c, n, k, observed }, index) =>
          `<div class="cal-band">
      <div><strong>${pct(p)} → ${pct(c)}</strong><span>${k}/${n} = ${pct(observed)}</span></div>
      <div class="cal-track"><i style="--cal-previous:var(--cal-end${index});width:${c * 100}%"></i><b style="left:${observed * 100}%"></b></div></div>`,
      )
      .join("");
    const loss = baseline.nll.toFixed(4) + " → " + current.nll.toFixed(4);
    const acc = pct(current.accuracy);
    const html = `<div class="cal-split"><div><strong>${title}</strong>
      <div class="cal-explain">${t("色条是调整后的把握，竖线是实际答对率。", "A bar shows adjusted confidence. The tick marks actual accuracy.")}</div>
      ${rows}<div class="cal-results">${pair(t("平均对数损失", "Mean log loss"), loss)}${pair(t("答对率", "Accuracy"), acc)}</div></div>
      ${lossCurve(training, t)}</div>`;
    const note =
      album === 0 && step !== temps.length
        ? t(
            "只用校准集试温度。曲线上的圆点越低，平均对数损失越小。",
            "Try temperatures on the calibration set only. A lower dot means lower mean log loss.",
          )
        : t(
            "用校准集选定 T = 2。检验时温度固定，曲线仍来自校准集。",
            "Calibration selected T = 2. Tests keep it fixed. The curve still uses calibration data.",
          );
    const summary =
      title +
      " · " +
      current.groups
        .map((g) => pct(g.p) + " → " + pct(g.c) + ", " + g.k + "/" + g.n + " = " + pct(g.observed))
        .join(" · ") +
      t(" · 平均对数损失 ", " · Mean log loss ") +
      loss +
      t(" · 答对率 ", " · Accuracy ") +
      acc;
    return { html, note, summary };
  }

  function makeScene(kind, zh) {
    const t = (cn, en) => (zh ? cn : en);
    if (kind === "reliability")
      return {
        title: t("揭晓照片标签", "Reveal photo labels"),
        steps: batches.length,
        delay: 3600,
        groups: [
          {
            label: t("已核对的照片数", "Photos checked"),
            items: [10, 20, 30, 40, 50].map((n, i) => ({
              label: String(n),
              active: (s) => s === i,
              go: () => i,
            })),
          },
        ],
        draw: (s) => reliability(s, t),
      };
    if (kind === "bins")
      return {
        title: t("让相反的差相遇", "When gaps cancel"),
        steps: masks.length,
        delay: 4200,
        groups: [
          {
            label: t("分箱方案", "Grouping"),
            items: [7, 2, 0].map((v, i) => ({
              label: t(["四箱", "两箱", "一箱"], ["Four bins", "Two bins", "One bin"])[i],
              active: (s) => masks[s] === v,
              go: () => masks.indexOf(v),
            })),
          },
          {
            label: t("点亮的边界分开两侧", "Active cuts separate neighbors"),
            items: [65, 75, 85].map((c, i) => ({
              label: c + "%",
              active: (s) => !!(masks[s] & (1 << i)),
              go: (s) => masks.indexOf(masks[s] ^ (1 << i)),
            })),
          },
        ],
        draw: (s, oneMiss) => binning(s, t, oneMiss),
      };
    return {
      title: t("先调温度，再检验", "Tune, then test"),
      steps: track.length,
      delay: 2200,
      range: t("校准温度", "Calibration temperature"),
      groups: [
        {
          label: t("检验时只用选定的温度", "Tests use the selected temperature"),
          items: t(["试温度", "锁定", "相册 A", "相册 B"], ["Fit", "Lock", "Test A", "Test B"]).map(
            (label, i) => ({
              label,
              active: (s) => (i === 0 ? s < temps.length : s === temps.length + i - 1),
              go: () => (i === 0 ? 0 : temps.length + i - 1),
            }),
          ),
        },
      ],
      draw: (s) => compareHeat(s, t),
    };
  }

  function mount(root) {
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const kind = root.dataset.calibration;
    const scene = makeScene(kind, zh);
    const controls = scene.groups
      .map(
        ({ label, items }, i) =>
          `<div class="cal-choice" role="group" aria-label="${label}"><span>${label}</span>
      <div style="--cal-columns:${items.length}">${items.map((item, j) => `<button type="button" data-cal-item="${i}-${j}">${item.label}</button>`).join("")}</div></div>`,
      )
      .join("");
    const slider = scene.range
      ? `<label class="cal-range">
      <span>T</span><input type="range" aria-label="${scene.range}" min="1" max="3" step="0.25">
      <b data-cal-t></b></label>`
      : "";
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", scene.title);
    root.innerHTML = `<div class="cal-bar"><strong>${scene.title}</strong>
      <div><button type="button" data-cal-play></button>
      <button type="button" data-cal-reset>${t("复位", "Reset")}</button></div></div>
      <div class="cal-content">${controls}${slider}
      <div class="cal-visual" aria-hidden="true"></div>
      ${kind === "bins" ? `<button type="button" data-cal-flip>${t("90% 组少答对一张", "One fewer hit at 90%")}</button>` : ""}
      <div class="cal-walk"><button type="button" data-cal-prev aria-label="${t("上一步", "Previous step")}">←</button>
      <span data-cal-key></span><button type="button" data-cal-next aria-label="${t("下一步", "Next step")}">→</button></div>
      <div class="cal-explain" data-cal-note></div>
      <div class="cal-summary" aria-atomic="true"></div></div>`;
    const get = (selector) => root.querySelector(selector);
    const button = get("[data-cal-play]"),
      range = get("input");
    const flip = kind === "bins" ? get("[data-cal-flip]") : null;
    const summary = get(".cal-summary");
    const visual = get(".cal-visual"),
      note = get("[data-cal-note]");
    const picks = Array.from(root.querySelectorAll("[data-cal-item]"), (el) => {
      const [group, item] = el.dataset.calItem.split("-").map(Number);
      return { el, ...scene.groups[group].items[item] };
    });
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused;
    let step = 0,
      previous = 0,
      oneMiss = false,
      visible = false,
      active = true,
      timer;
    function render() {
      const frame = scene.draw(step, oneMiss);
      if (flip) flip.setAttribute("aria-pressed", String(oneMiss));
      root.dataset.calStep = String(step);
      if (range)
        temperature(previous).current.groups.forEach((g, i) =>
          root.style.setProperty("--cal-end" + i, g.c * 100 + "%"),
        );
      previous = step;
      visual.innerHTML = frame.html;
      summary.textContent = frame.summary;
      note.textContent = frame.note;
      get("[data-cal-key]").textContent = step + 1 + " / " + scene.steps;
      for (const { el, active } of picks) el.setAttribute("aria-pressed", String(active(step)));
      if (range) {
        const T = track[step][1];
        range.value = T;
        range.disabled = step >= temps.length;
        range.setAttribute("aria-valuetext", "T = " + T);
        get("[data-cal-t]").textContent = T;
      }
    }
    function sync() {
      clearTimeout(timer);
      button.dataset.playing = String(playing);
      button.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      summary.setAttribute("aria-live", playing ? "off" : "polite");
      const moving = active && playing && visible && !document.hidden;
      root.dataset.calMoving = String(moving);
      if (!moving) return;
      const hold = kind === "temperature" && (step >= temps.length || track[step][1] === best) ? 2 : 1;
      timer = setTimeout(() => {
        step = (step + 1) % scene.steps;
        render();
        sync();
      }, hold * scene.delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    function move(to) {
      pause();
      step = (to + scene.steps) % scene.steps;
      render();
    }
    button.onclick = () => {
      playing = !playing;
      sync();
    };
    if (flip) {
      flip.onfocus = pause;
      flip.onclick = () => {
        pause();
        oneMiss = !oneMiss;
        render();
      };
    }
    get("[data-cal-reset]").onclick = () => {
      oneMiss = false;
      move(0);
    };
    get("[data-cal-prev]").onclick = () => move(step - 1);
    get("[data-cal-next]").onclick = () => move(step + 1);
    get("[data-cal-prev]").onfocus = get("[data-cal-next]").onfocus = pause;
    for (const { el, go } of picks) {
      el.onclick = () => move(go(step));
      el.onfocus = pause;
    }
    if (range) {
      range.onpointerdown = range.onfocus = pause;
      range.oninput = () => {
        if (!range.disabled) move(temps.indexOf(+range.value));
      };
    }
    const observer = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => flip ? [step, +oneMiss] : [step],
      valid: ([s, miss]) => s >= 0 && s < scene.steps && (!flip || miss === 0 || miss === 1),
      restore([s, miss]) {
        oneMiss = Boolean(miss);
        previous = s;
        move(s);
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", pause);
    };
  }
  if (typeof module !== "undefined")
    module.exports = { batches, reveal, masks, pool, scale, measure, track, temperature, makeScene };
  if (typeof document === "undefined") return;
  let cleanups = [];
  function init() {
    cleanups.forEach((fn) => fn());
    cleanups = Array.from(document.querySelectorAll("[data-calibration]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
