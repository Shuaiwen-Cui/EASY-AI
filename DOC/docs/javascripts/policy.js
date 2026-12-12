(function policyLesson() {
  "use strict";
  // Actions encoded as X=1 (B) and X=0 (A). All cases are on-policy.
  const sigmoid = (t) => 1 / (1 + Math.exp(-t));
  const outcomeLabels = ["A · 2", "B · 0", "B · 6"];
  const tickets = [0, 0, 1, 2];
  const names = ["A₁", "A₂", "B₀", "B₆"];
  const probabilities = [0.25, 0.5, 0.75];
  const bases = [0, 2.5, 8];
  const methods = ["mean", "loo", "fixed", "standard"];
  const sum = (a) => a.reduce((r, v) => r + v, 0);
  function stats(items) {
    const mean = sum(items.map((d) => d.prob * d.g));
    const variance = sum(items.map((d) => d.prob * (d.g - mean) ** 2));
    return { mean, variance };
  }
  function outcome(index, p, b) {
    const x = Number(index !== 0),
      r = [2, 0, 6][index];
    const z = x - p,
      w = r - b,
      g = w * z;
    return { index, x, r, b, z, w, g, prob: x ? p / 2 : 1 - p };
  }
  function step(index, b) {
    const entry = outcome(index, 0.5, b);
    const theta = 0.4 * entry.g;
    return { ...entry, theta, next: sigmoid(theta) };
  }
  function baseline(p, b) {
    const rows = outcomeLabels.map((_, i) => outcome(i, p, b));
    const best = sum(rows.map((d) => d.prob * d.z * d.z * d.r)) / sum(rows.map((d) => d.prob * d.z * d.z));
    return { p, b, rows, best, reward: sum(rows.map((d) => d.prob * d.r)), ...stats(rows) };
  }
  function pair(i, j, method) {
    const rewards = [i, j].map((k) => outcome(tickets[k], 0.5, 0).r);
    const avg = sum(rewards) / 2;
    const sd = Math.sqrt(sum(rewards.map((r) => (r - avg) ** 2)) / 2);
    const rows = [i, j].map((k, l) => {
      const b = method === "fixed" ? 2.5 : method === "loo" ? rewards[1 - l] : avg;
      const d = outcome(tickets[k], 0.5, b);
      // In the standardized case zero spread gives zero weight by convention.
      const w = method === "standard" ? (sd === 0 ? 0 : d.w / sd) : d.w;
      return { ...d, k, w, g: d.z * w };
    });
    return { i, j, rows, avg, sd, g: (rows[0].g + rows[1].g) / 2 };
  }
  function group(method, copy) {
    const cells = Array.from({ length: 16 }, (_, k) => {
      const i = Math.floor(k / 4),
        j = k % 4;
      const prob = copy ? (i === j ? 0.25 : 0) : 1 / 16;
      return { ...pair(i, j, method), prob };
    });
    const moments = stats(cells);
    return { cells, ...moments, bias: moments.mean - 0.25 };
  }
  function initial(kind) {
    return {
      frame: kind === "group" ? 3 : 0,
      which: 1,
      base: 1,
      policy: 1,
      zoom: false,
      method: 0,
      copy: false,
    };
  }
  function bounds(kind, s) {
    if (kind === "step") return [0, 4];
    if (kind === "baseline") return s.zoom ? [8, 12] : [0, 32];
    return [0, s.copy ? 3 : 15];
  }
  const num = (v, n = 8) => String(+v.toFixed(n)).replace("-", "−");
  const signed = (v) => (v > 0 ? "+" + num(v) : num(v));
  const par = (v) => (v < 0 ? "(" + num(v) + ")" : num(v));
  const percent = (p) => num(100 * p, 2) + "%";
  const tone = (v) => (v < 0 ? "red" : v > 0 ? "teal" : "ink");
  const txt = (x, y, s, c = "ink", bold = false) =>
    `<text x="${x}" y="${y}" text-anchor="middle" class="pgx-${c}${bold ? " pgx-bold" : ""}">${s}</text>`;
  const tile = (x, y, w, h, c, r = 5, solid = false) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="pgx-${c} ${solid ? "pgx-solid" : "pgx-tint"}"/>`;
  const line = (d, c = "line", weight = 1.5, dashed = false) =>
    `<path d="${d}" class="pgx-${c} pgx-stroke" stroke-width="${weight}" ${dashed ? 'stroke-dasharray="4 4"' : ""}/>`;
  const dot = (x, y, c, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" class="pgx-${c} pgx-dot"/>`;
  function chart(height, marks, parts, note, info) {
    const spoken = info + ". " + parts.map(([label, value]) => label + " " + value).join(". ");
    return {
      svg: `<svg role="img" aria-label="${spoken}" viewBox="0 0 336 ${height}" xmlns="http://www.w3.org/2000/svg">${marks}</svg>`,
      parts,
      note,
      spoken,
    };
  }
  function stepView(s, t) {
    const f = s.frame,
      d = step(s.which, bases[s.base]);
    const next = f >= 4 ? d.next : 0.5;
    const policyBar = (y, p, title) => {
      const split = 8 + 320 * (1 - p);
      return (
        txt(60, y, title, "muted", true) +
        txt(221, y, `A ${percent(1 - p)}    B ${percent(p)}`, "ink", true) +
        tile(8, y + 9, split - 8, 18, "purple", 4, true) +
        tile(split, y + 9, 328 - split, 18, "amber", 4, true) +
        line(`M${split} ${y + 6}v24`, "ink", 2.2)
      );
    };
    const notes = [
      t(
        "先固定这一次的结果。每次回放都从 A、B 各一半开始。",
        "Fix one outcome. Every replay starts with equal chances for A and B."
      ),
      t(
        "选 B 时 X 为 1，选 A 时 X 为 0。从 X 减去选 B 的概率。",
        "X is 1 for B and 0 for A. Subtract the probability of B from X."
      ),
      t(
        "奖励减基线，也就是这次比参照值高出多少。",
        "Subtract the baseline to see how far this reward is above or below it."
      ),
      t(
        "两项相乘。正数把策略推向 B，负数推向 A。",
        "Multiply the two terms. Positive favors B, negative favors A."
      ),
      d.g === 0
        ? t("这次没有更新。把基线改成 2.5 再看。", "No update on this draw. Try a baseline of 2.5.")
        : t(
            `θ 变为 ${num(d.theta)}。下次选 B 的概率${d.g > 0 ? "升" : "降"}到 ${percent(d.next)}。`,
            `The new θ is ${num(d.theta)}. B’s chance ${d.g > 0 ? "rises" : "falls"} to ${percent(d.next)}.`
          ),
    ];
    let art = policyBar(19, 0.5, t("更新前", "Before"));
    art += txt(
      168,
      72,
      `${d.x ? "B" : "A"}    ·    X = ${d.x}    ·    R = ${d.r}`,
      d.x ? "amber" : "purple",
      true
    );
    const terms = [
      ["z = X − p", `${d.x} − 0.5 = ${num(d.z)}`, d.z],
      ["R − b", `${d.r} − ${num(d.b)} = ${num(d.w)}`, d.w],
    ];
    terms.forEach(([label, value, n], i) => {
      const x = 85 + i * 166,
        active = f > i,
        c = active ? tone(n) : "muted";
      art +=
        tile(x - 77, 85, 154, 60, c, 8) +
        txt(x, 105, label, c, true) +
        txt(x, 132, active ? value : "…", c, true) +
        line(`M${x} 146L${i ? 193 : 143} 162`, active ? c : "line", 2);
    });
    const mult = `g = ${par(d.w)} × ${par(d.z)} = ${num(d.g)}`;
    art += txt(168, 182, f >= 3 ? mult : "g = (R − b) × z", f >= 3 ? tone(d.g) : "muted", true);
    const end = 168 + (f >= 3 ? d.g : 0) * 36;
    art += line("M24 207H312", "line", 3) + line("M168 194V218", "ink");
    if (f >= 3) art += line(`M168 207H${end}`, tone(d.g), 7) + dot(end, 207, tone(d.g), 6);
    art +=
      txt(41, 235, "−4 · A", "purple", true) +
      txt(168, 235, "0", "muted") +
      txt(294, 235, "B · +4", "amber", true);
    art +=
      tile(8, 248, 320, 31, "purple", 7) +
      txt(
        168,
        269,
        f === 4 ? `θ′ = 0 + 0.4 × ${par(d.g)} = ${num(d.theta)}` : "θ′ = θ + 0.4 × g",
        "purple",
        true
      );
    art += policyBar(304, next, f === 4 ? t("更新后", "After") : t("待更新", "Pending"));
    art += line("M168 308V335", "ink", 1.4, true);
    return chart(
      342,
      art,
      [
        [t("本次 g", "This g"), f >= 3 ? signed(d.g) : "…"],
        [t("新 θ", "New θ"), f >= 4 ? num(d.theta) : "…"],
        [t("新 p", "New p"), f >= 4 ? percent(d.next) : "…"],
      ],
      notes[f],
      `${outcomeLabels[s.which]}, p = 0.5, b = ${d.b}, X = ${d.x}` +
        (f >= 1 ? `. z = ${num(d.z)}` : "") +
        (f >= 2 ? `. R − b = ${num(d.w)}` : "")
    );
  }

  function baselineView(s, t) {
    const p = probabilities[s.policy],
      b = s.frame / 4;
    const data = baseline(p, b);
    const low = baseline(p, data.best).variance;
    const [start, end] = s.zoom ? [2, 3] : [0, 8];
    const range = s.zoom ? 0.12 : 9;
    const X = (n) => 43 + (270 * (n - start)) / (end - start);
    const excess = (varG) => (s.zoom ? varG - low : varG);
    const Y = (v) => 321 - (112 * excess(v)) / range;
    let art = "";
    const desc = [];
    const header = [t("结果", "Draw"), "P", "g", "P × g"];
    const xs = [34, 94, 172, 273];
    header.forEach((label, i) => (art += txt(xs[i], 19, label, "muted", true)));
    data.rows.forEach((row, i) => {
      const y = 29 + i * 38;
      const term = row.prob * row.g;
      const c = tone(row.g);
      art +=
        tile(5, y, 326, 33, i === 0 ? "purple" : "amber", 7) +
        txt(xs[0], y + 21, outcomeLabels[i], i === 0 ? "purple" : "amber", true) +
        txt(xs[1], y + 21, num(row.prob)) +
        txt(xs[2], y + 21, num(row.g), c, true) +
        txt(xs[3], y + 21, num(term), c, true);
      desc.push(`${outcomeLabels[i]}, P = ${num(row.prob)}, g = ${num(row.g)}, P × g = ${num(term)}`);
    });
    art += line("M220 143H326", "muted", 1.4) + txt(272, 163, `Σ = ${num(data.mean)}`, "teal", true);
    art += txt(95, 163, t("按概率加权", "Weighted sum"), "muted");
    art +=
      txt(86, 191, s.zoom ? t("额外方差", "Excess variance") : t("梯度方差", "Variance of g"), "ink", true) +
      txt(251, 191, `b = ${num(b)}`, "purple", true);
    for (const y of [0, range / 2, range]) {
      const v = 321 - (112 * y) / range;
      art += line(`M43 ${v}H313`, "line", 1.4) + txt(20, v + 5, num(y), "muted");
    }
    for (let i = 0; i <= 4; i++) {
      const x = start + (i * (end - start)) / 4;
      art += line(`M${X(x)} 321v5`, "muted") + txt(X(x), 343, num(x), "muted");
    }
    const points = Array.from({ length: 81 }, (_, i) => {
      const x = start + (i * (end - start)) / 80;
      return `${i ? "L" : "M"}${X(x)} ${Y(baseline(p, x).variance)}`;
    });
    art += line(points.join(""), "ink", 2.4);
    const x0 = X(data.best),
      y0 = Y(low);
    art += line(`M${x0} 205V321`, "teal", 2, true) + dot(x0, y0, "teal", 7.5);
    const x = X(b),
      y = Y(data.variance);
    art += line(`M${x} ${y}V321`, "purple", 1.5) + dot(x, y, "purple", 5);
    const note = s.zoom
      ? t(
          `只看 b 从 2 到 3。纵轴扣除了最低方差 ${num(low)}。紫点高出 ${num(data.variance - low)}。`,
          `Zoom to b from 2 to 3. After subtracting the minimum variance of ${num(low)}, the purple dot is ${num(data.variance - low)} above it.`
        )
      : t(
          `紫点是当前方差。青色虚线标出最优 b = ${num(data.best)}，此时方差为 ${num(low)}。`,
          `Purple marks the current variance. The teal guide marks the best b = ${num(data.best)}, where variance is ${num(low)}.`
        );
    return chart(
      352,
      art,
      [
        [t("平均奖励 J", "Mean R"), num(data.reward)],
        [t("平均梯度", "Mean g"), num(data.mean)],
        [t("梯度方差", "Var g"), num(data.variance)],
      ],
      note,
      `p = ${p}, b = ${b}. ` + desc.join(". ")
    );
  }

  function groupView(s, t) {
    const how = methods[s.method];
    const all = group(how, s.copy);
    const selected = s.copy ? s.frame * 5 : s.frame;
    const cell = all.cells[selected];
    const [a, b] = cell.rows;
    const avg = `(${num(a.g)} + ${par(b.g)}) ÷ 2 = ${num(cell.g)}`;
    const count = s.copy ? 4 : 16;
    const title = `${names[cell.i]} + ${names[cell.j]}`;
    let note;
    if (s.copy) {
      note = t(
        "只抽第一张，第二张照抄。只剩对角线上 4 格，每格概率 1/4。",
        "Draw once and copy it. Only four diagonal cells remain, each with probability 1/4."
      );
    } else if (how === "standard") {
      note =
        cell.sd === 0
          ? t(
              "两局同分，组内标准差为 0。这里约定两项权重都取 0，避开除零。",
              "Equal rewards give zero spread. By convention both weights are zero to avoid division by zero."
            )
          : t(
              `组均值 ${num(cell.avg)}，总体标准差 ${num(cell.sd)}。从每份奖励减去均值，再除以这个标准差。`,
              `Group mean ${num(cell.avg)}, population SD ${num(cell.sd)}. Subtract the mean and divide by this SD.`
            );
    } else {
      note =
        how === "mean"
          ? t(
              `两局都减去同一个均值 ${num(cell.avg)}。每局的奖励也参与了自己的基线。`,
              `Both subtract the mean ${num(cell.avg)}. Each reward enters its own baseline.`
            )
          : how === "loo"
            ? t(
                "两局互换奖励作基线。每局都只减去另一局的奖励。",
                "Swap the rewards to form baselines. Each draw subtracts only the other reward."
              )
            : t(
                "每局都减去抽签前定好的 2.5。均值和方差按整组梯度统计。",
                "Both use 2.5 fixed before sampling. The statistics describe the pair’s gradient."
              );
    }
    const detail = cell.rows.map((r) => [names[r.k], `${r.r} − ${num(r.b)}`, num(r.w), num(r.z), num(r.g)]);
    const parts = [
      [t(`${count} 格平均`, `Mean (${count})`), num(all.mean)],
      [t("偏差", "Bias"), num(all.bias)],
      [t("方差", "Variance"), num(all.variance)],
    ];
    const spoken =
      title +
      ". " +
      detail
        .map((row) => `${row[0]}. R − b = ${row[1]}, w = ${row[2]}, z = ${row[3]}, g = ${row[4]}`)
        .join(". ") +
      ". " +
      avg +
      ". " +
      parts.map(([x, v]) => x + " " + v).join(". ");
    return { title, all, selected, detail, avg, parts, note, spoken };
  }
  function draw(kind, s, zh) {
    const t = (cn, en) => (zh ? cn : en);
    return { step: stepView, baseline: baselineView, group: groupView }[kind](s, t);
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      sigmoid,
      outcome,
      step,
      baseline,
      pair,
      group,
      initial,
      bounds,
      draw,
      probabilities,
      bases,
      methods,
    };
  if (typeof document === "undefined") return;

  function mount(root) {
    const kind = root.dataset.policy;
    if (!["step", "baseline", "group"].includes(kind)) return;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const one = kind === "step",
      base = kind === "baseline",
      two = kind === "group";
    const q = (selector) => root.querySelector(selector);
    const title = one
      ? t("一局怎样改变选 B 的概率", "How a single draw changes the chance of B")
      : base
        ? t("基线、平均梯度和方差", "Baseline, mean gradient and variance")
        : t("两局合成的梯度", "Gradient from a pair of draws");
    const phases = t(
      ["选动作", "算 z", "减基线", "算 g", "改概率"],
      ["Draw", "Find z", "Center", "Find g", "Update p"]
    );
    const userMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const button = (key, text, extra = "") =>
      `<button type="button" data-pgx="${key}" ${extra}>${text}</button>`;
    const menu = (id, text, labels) =>
      `<div role="group" aria-label="${text}" class="pgx-picks pgx-${id}" style="--pgx-n:${labels.length}">${labels.map((label, j) => button(id + j, label)).join("")}</div>`;
    const setting = one
      ? menu("which", t("本局结果", "Outcome"), outcomeLabels) +
        menu(
          "base",
          t("基线", "Baseline"),
          bases.map((b) => "b = " + b)
        )
      : base
        ? menu(
            "policy",
            t("选择 B 的概率", "Probability of B"),
            probabilities.map((p) => "p = " + p)
          ) +
          menu("jump", t("基线取值", "Baseline presets"), ["b = 0", "b = J", "b*", "b = 8"]) +
          button("zoom", t("放大谷底 · b 从 2 到 3", "Zoom near minimum · b from 2 to 3"))
        : menu(
            "method",
            t("奖励处理", "Reward weights"),
            t(
              ["组内均值", "留一法", "固定 2.5", "组内标准化"],
              ["Group mean", "Leave one out", "Fixed 2.5", "Standardize"]
            )
          ) +
          menu(
            "copy",
            t("如何抽两局", "How to draw the pair"),
            t(["独立抽两局", "复制第一局"], ["Independent", "Copy first"])
          );
    const matrix = two
      ? `<div class="pgx-directions">${t("行选第一局，列选第二局。点格子看计算。", "Rows give draw one, columns draw two. Pick a cell.")}</div>
      <div class="pgx-grid" role="group" aria-label="${t("有序组合", "Ordered pairs")}">
      <span>↘</span>${names.map((name, i) => `<span class="pgx-col${i}">${name}</span>`).join("")}
      ${names.map((name, i) => `<span class="pgx-row${i}">${name}</span>` + names.map((_, j) => button("cell" + (4 * i + j), "")).join("")).join("")}
      </div>
      <div class="pgx-detail" role="table" aria-label="${t("每局的梯度", "Gradients for the individual draws")}"></div>
      <div class="pgx-average"></div>`
      : "";
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", title);
    root.innerHTML = `<div class="pgx-tools">
      ${button("play", "")}${button("back", t("上一步", "Back"))}${button("next", t("下一步", "Next"))}${button("reset", t("复位", "Reset"))}
    </div>
    <div class="pgx-rail"><input type="range" step="1" aria-label="${base ? t("基线 b", "Baseline b") : one ? t("步骤", "Step") : t("两局组合", "Pair of draws")}"><b></b></div>
    <div class="pgx-settings">${setting}</div>
    ${two ? matrix : '<div class="pgx-plot"></div>'}
    <div class="pgx-results"></div><div class="pgx-note"></div>
    <div class="pgx-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const btn = (key) => q(`[data-pgx="${key}"]`);
    const range = q("input"),
      play = btn("play");
    let s = initial(kind),
      playing = !userMotion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      destroyed = false,
      timer;
    function pressed(id, n, selected) {
      for (let i = 0; i < n; i++) btn(id + i).setAttribute("aria-pressed", String(i === selected));
    }
    function grid(view) {
      view.all.cells.forEach((cell, i) => {
        const el = btn("cell" + i);
        const text = cell.prob ? signed(cell.g) : "—";
        el.textContent = text;
        el.disabled = !cell.prob;
        el.setAttribute(
          "aria-label",
          t(
            `第一局 ${names[cell.i]}，第二局 ${names[cell.j]}，平均梯度 ${text}`,
            `First ${names[cell.i]}, second ${names[cell.j]}, mean gradient ${text}`
          )
        );
        el.setAttribute("aria-pressed", String(i === view.selected));
        el.className = "pgx-" + tone(cell.g);
        el.style.setProperty("--pgx-fill", cell.prob ? (Math.abs(cell.g) / 2) * 18 + 5 + "%" : "0%");
      });
      for (let j = 0; j < 4; j++) {
        q(".pgx-row" + j).classList.toggle("pgx-hot", j === Math.floor(view.selected / 4));
        q(".pgx-col" + j).classList.toggle("pgx-hot", j === view.selected % 4);
      }
      const header = [t("票", "Draw"), "R − b", "w", "z", "g"];
      q(".pgx-detail").innerHTML = [header, ...view.detail]
        .map(
          (row, j) =>
            `<div role="row">${row.map((n) => `<span role="${!j ? "columnheader" : "cell"}">${n}</span>`).join("")}</div>`
        )
        .join("");
      q(".pgx-average").textContent = view.avg;
    }
    function sync() {
      clearTimeout(timer);
      if (destroyed) return;
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.dataset.playing = String(playing);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      const [min, max] = bounds(kind, s);
      const hold = base && (s.zoom || [0, 9, 10, 11, 32].includes(s.frame));
      const delay = one ? (s.frame === 4 ? 4700 : 2700) : two ? 2600 : hold ? 2250 : 520;
      timer = setTimeout(() => {
        s.frame = s.frame === max ? min : s.frame + 1;
        render();
      }, delay);
    }
    function render(manual = false) {
      if (manual) playing = false;
      const [min, max] = bounds(kind, s);
      range.min = min;
      range.max = max;
      range.value = s.frame;
      const view = draw(kind, s, zh);
      const text = one
        ? `${s.frame + 1}/5 · ${phases[s.frame]}`
        : base
          ? "b = " + num(s.frame / 4)
          : view.title;
      range.setAttribute("aria-valuetext", text);
      q(".pgx-rail b").textContent = text;
      if (one) {
        pressed("which", 3, s.which);
        pressed("base", 3, s.base);
      } else if (base) {
        pressed("policy", 3, s.policy);
        btn("zoom").setAttribute("aria-pressed", String(s.zoom));
        btn("zoom").textContent = s.zoom
          ? t("回到完整曲线 · b 从 0 到 8", "Full curve · b from 0 to 8")
          : t("放大谷底 · b 从 2 到 3", "Zoom near minimum · b from 2 to 3");
      } else {
        pressed("method", 4, s.method);
        pressed("copy", 2, Number(s.copy));
        grid(view);
      }
      if (!two) q(".pgx-plot").innerHTML = view.svg;
      q(".pgx-results").innerHTML = view.parts.map(([label, n]) => `<div>${label}<b>${n}</b></div>`).join("");
      q(".pgx-note").textContent = view.note;
      if (manual) q(".pgx-live").textContent = [text, view.spoken, view.note].join(". ");
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      const [min, max] = bounds(kind, s);
      if (playing && s.frame === max) s.frame = min;
      render(!playing);
    };
    btn("reset").onclick = () => {
      s = initial(kind);
      render(true);
    };
    for (const [id, by] of [
      ["back", -1],
      ["next", 1],
    ]) {
      btn(id).onclick = () => {
        const [min, max] = bounds(kind, s);
        s.frame += by;
        if (s.frame > max) s.frame = min;
        if (s.frame < min) s.frame = max;
        render(true);
      };
    }
    range.onpointerdown = () => {
      playing = false;
      sync();
    };
    range.oninput = () => {
      s.frame = Number(range.value);
      render(true);
    };
    const pick = (id, n, set) => {
      for (let i = 0; i < n; i++)
        btn(id + i).onclick = () => {
          set(i);
          render(true);
        };
    };
    if (one) {
      pick("which", 3, (i) => {
        s.which = i;
        s.frame = 4;
      });
      pick("base", 3, (i) => {
        s.base = i;
        s.frame = 4;
      });
    } else if (base) {
      pick("policy", 3, (i) => (s.policy = i));
      pick("jump", 4, (i) => {
        const p = probabilities[s.policy];
        s.frame = 4 * [0, 2 + p, 3 - p, 8][i];
        if (i === 0 || i === 3) s.zoom = false;
      });
      btn("zoom").onclick = () => {
        s.zoom = !s.zoom;
        if (s.zoom && (s.frame < 8 || s.frame > 12)) s.frame = 4 * (3 - probabilities[s.policy]);
        render(true);
      };
    } else {
      pick("method", 4, (i) => (s.method = i));
      pick("copy", 2, (i) => {
        if (Boolean(i) === s.copy) return;
        s.frame = i ? Math.floor(s.frame / 4) : 5 * s.frame;
        s.copy = Boolean(i);
      });
      pick("cell", 16, (i) => (s.frame = s.copy ? Math.floor(i / 4) : i));
      for (let j = 0; j < 16; j++) {
        btn("cell" + j).onkeydown = (ev) => {
          if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
          const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -4, ArrowDown: 4 }[ev.key];
          if (!delta) return;
          ev.preventDefault();
          const next = j + (s.copy ? 5 * Math.sign(delta) : delta);
          if (next < 0 || next >= 16) return;
          if (!s.copy && Math.abs(delta) === 1 && Math.floor(j / 4) !== Math.floor(next / 4)) return;
          btn("cell" + next).focus();
        };
      }
    }
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const motion = () => {
      if (userMotion.matches) {
        playing = false;
        sync();
      }
    };
    document.addEventListener("visibilitychange", sync);
    userMotion.addEventListener("change", motion);
    render();
    const settings = one ? ["which", "base"] : base ? ["policy", "zoom"] : ["method", "copy"];
    const pack = ([frame,i,j]) => ({frame, [settings[0]]: i, [settings[1]]: one ? j : Boolean(j)});
    globalThis.EasyScenes?.register(root, {
      read: () => [s.frame, s[settings[0]], Number(s[settings[1]])],
      valid: ([frame,i,j]) => {
        const [low,high] = bounds(kind, pack([frame,i,j]));
        return frame>=low && frame<=high && i>=0 && i<(two ? 4 : 3) && j>=0 && j<(one ? 3 : 2);
      },
      restore: values => { Object.assign(s, pack(values)); render(true); },
    });
    observer.observe(root);
    return () => {
      destroyed = true;
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      userMotion.removeEventListener("change", motion);
    };
  }
  let dispose = [];
  function initialize() {
    dispose.forEach((stop) => stop());
    dispose = Array.from(document.querySelectorAll("[data-policy]"), mount).filter(Boolean);
  }
  if (typeof document$ !== "undefined") document$.subscribe(initialize);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
