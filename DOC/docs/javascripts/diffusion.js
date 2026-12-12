// A solvable diffusion on two points. Replay each seeded experiment independently of the frame rate.
(function () {
  "use strict";
  const T = 8,
    rho = Math.SQRT1_2,
    beta = 0.5,
    h = (0.75 * Math.log(3)) / 12;
  function level(t) {
    const a = 2 ** (-t / 2),
      v = 1 - 2 ** -t;
    return { a, v, sd: Math.sqrt(v) };
  }
  const normal = (x, s = 1) => Math.exp(-0.5 * (x / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
  function evidence(t, x) {
    const { a, v, sd } = level(t);
    const left = 0.5 * normal(x + a, sd),
      right = 0.5 * normal(x - a, sd);
    const logOdds = (2 * a * x) / v;
    const plus = 1 / (1 + Math.exp(-logOdds));
    const mean = Math.tanh(logOdds / 2);
    const noise = (x - a * mean) / sd;
    return { left, right, plus, mean, noise, score: -noise / sd };
  }
  function bridge(t) {
    const before = level(t - 1),
      { v } = level(t);
    return { A: (before.a * beta) / v, B: (rho * before.v) / v, variance: (beta * before.v) / v };
  }
  function reverse(t, x, u, z) {
    const { A, B, variance } = bridge(t),
      { plus, mean } = evidence(t, x);
    const label = u < plus ? 1 : -1;
    return {
      label,
      draw: A * label + B * x + Math.sqrt(variance) * z,
      mean: A * mean + B * x,
      variance: variance + A * A * (1 - mean * mean),
    };
  }
  function uniform(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
  }
  const gaussian = (rand) => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  function forwardBatch(seed) {
    const rand = uniform(seed);
    return Array.from({ length: 72 }, (_, i) => {
      const path = [i % 2 ? 1 : -1];
      for (let t = 1; t <= T; t++) path.push(rho * (path[t - 1] + gaussian(rand)));
      return path;
    });
  }
  function reverseBatch(seed, spread) {
    const rand = uniform(seed);
    // Generate terminal states independently of the draws used to sample earlier states.
    const { a, sd } = level(T);
    const starts = Array.from({ length: 24 }, () => a * (rand() < 0.5 ? 1 : -1) + sd * gaussian(rand));
    return starts.map((x) => {
      const labels = [],
        sample = [spread ? x : 0],
        means = sample.slice();
      for (let t = T; t >= 1; t--) {
        const step = reverse(t, sample.at(-1), rand(), gaussian(rand));
        labels.push(step.label);
        sample.push(step.draw);
        means.push(reverse(t, means.at(-1), 0.5, 0).mean);
      }
      return { sample, means, labels };
    });
  }

  const violet = "var(--df-violet)",
    teal = "var(--df-teal)",
    orange = "var(--df-amber)",
    ink = "currentColor",
    paper = "var(--md-default-bg-color)";
  const f = (x, n = 3) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n).replace("-", "−");
  const percent = (x) => f(x * 100, 1) + "%";
  const text = (x, y, s, c = ink, anchor = "middle") =>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}">${s}</text>`;
  const line = (x, y, u, v, c = ink, dash = "", opacity = 1, thickness = 1) =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${thickness}" stroke-dasharray="${dash}" opacity="${opacity}"/>`;
  const point = (x, y, c, r = 3.4, opacity = 1) =>
    `<circle cx="${x}" cy="${y}" fill="${c}" r="${r}" opacity="${opacity}"/>`;
  const diamond = (x, y, c = orange) =>
    `<path d="M${x} ${y - 6}l6 6-6 6-6-6Z" fill="${c}" stroke="${paper}" stroke-width="1.4"/>`;
  const curve = (pts, c, width = 2, dash = "", opacity = 1) =>
    `<polyline points="${pts.map((p) => p.map((x) => +x.toFixed(2)).join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const legend = (items) =>
    '<div class="df-key">' +
    items.map(([c, s]) => `<span style="color:${c}">${s}</span>`).join("") +
    "</div>";
  const readings = (items) =>
    '<div class="df-values">' +
    items
      .map(
        ([name, value, c = ink]) =>
          `<div><span>${name}</span><strong style="color:${c}">${value}</strong></div>`
      )
      .join("") +
    "</div>";
  const svg = (w, height, label, art) =>
    `<svg role="img" viewBox="0 0 ${w} ${height}" aria-label="${label}">${art}</svg>`;

  // The two coloured densities already include their prior mass of one half.
  function density(w, t, cursor) {
    const limit = cursor === undefined ? 5 : 4;
    const X = (x) => 25 + ((x + limit) * (w - 42)) / (2 * limit),
      Y = (p) => 140 - p * 265;
    let g = "";
    for (const i of [-limit, -2, 0, 2, limit])
      g += line(X(i), 15, X(i), 140, ink, "", 0.12) + text(X(i), 157, i);
    for (const p of [0, 0.2, 0.4])
      g +=
        line(X(-limit), Y(p), X(limit), Y(p), ink, "", p ? 0.12 : 0.42) + text(21, Y(p) + 4, p, ink, "end");
    if (t === 0) {
      for (const s of [-1, 1]) {
        const c = s < 0 ? violet : teal;
        g +=
          line(X(s), 140, X(s), Y(0.5), c, "", 0.9, 3) +
          point(X(s), Y(0.5), c, 4) +
          text(X(s) + s * 9, Y(0.5) + 7, "½", c, s < 0 ? "end" : "start");
      }
    } else {
      const series = Array.from({ length: limit * 40 + 1 }, (_, i) => {
        const x = i / 20 - limit,
          { left, right } = evidence(t, x);
        return [X(x), left, right, left + right];
      });
      for (const [index, c, dash] of [
        [1, violet, ""],
        [2, teal, "5 3"],
        [3, ink, ""],
      ]) {
        const pts = series.map((row) => [row[0], Y(row[index])]);
        if (index !== 3)
          g += `<polygon fill="${c}" opacity=".12" points="${X(-limit)},140 ${pts.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" ")} ${X(limit)},140"/>`;
        g += curve(pts, c, index === 3 ? 2.6 : 2, dash);
      }
      if (cursor !== undefined) {
        const { left, right } = evidence(t, cursor),
          x = X(cursor);
        g += line(x, 7, x, 140, orange, "4 3", 1, 2);
        g += point(x, Y(left), violet, 6) + point(x, Y(right), teal, 3.6);
      }
    }
    return { g, X };
  }

  function forward(t, seed, w, tr) {
    const { a, sd } = level(t),
      rows = forwardBatch(seed);
    const { g, X } = density(w, t);
    let dots = "";
    for (let j = 0; j < 2; j++) {
      const c = j ? teal : violet,
        y = 188 + 44 * j;
      dots += text(21, y + 4, j ? "+1" : "−1", c, "end") + line(X(-5), y, X(5), y, ink, "", 0.14);
      rows.forEach((p, i) => {
        if (i % 2 !== j) return;
        const x = X(p[t]);
        const pos = y + (((i >> 1) % 9) - 4) * 3.5;
        dots += `<circle class="df-particle" style="--df-shift:${X(p[t ? t - 1 : t]) - x}px" cx="${x}" cy="${pos}" r="2.65" fill="${c}" opacity=".75"/>`;
      });
    }
    const label =
      t === 0
        ? tr("两处各一半概率", "Two equal probability masses")
        : tr("实线总高度是两组密度之和", "Total density is the sum of the two groups");
    return (
      legend([
        [violet, tr("● 源于 −1", "● From −1")],
        [teal, tr("┄ 源于 +1", "┄ From +1")],
        [ink, t ? tr("━ 总密度", "━ Total density") : tr("离散概率", "Discrete mass")],
      ]) +
      svg(w, 256, label + " · t = " + t, g + dots) +
      readings([
        [tr("左组中心", "Left center"), f(-a, t === 8 ? 4 : 3), violet],
        [tr("右组中心", "Right center"), f(a, t === 8 ? 4 : 3), teal],
        [tr("组内标准差", "Group SD"), f(sd)],
      ]) +
      `<p class="df-caption">${t === 0 ? tr("两组各 36 个点，同组的横坐标相同。", "36 dots in each group. Same x within each group.") : t <= 2 ? tr("每个点都加了新噪声。两种来源已经有重叠。", "Each dot gets fresh noise. The two groups already overlap.") : tr("颜色记录来处。只看横坐标，越来越难分清来源。", "Color tracks origin. Position alone tells you less and less.")}</p>`
    );
  }

  function posterior(n, t, seed, w, tr) {
    const x = n * h,
      { plus, mean, noise, score } = evidence(t, x),
      { g } = density(w, t, x);
    const rand = uniform(seed);
    const draws = Array.from({ length: 20 }, () => rand() < plus);
    const count = draws.filter(Boolean).length;
    const lo = 33,
      hi = w - 33,
      X = (z) => lo + ((hi - lo) * (z + 1)) / 2;
    let art = g + line(lo, 204, hi, 204, ink, "", 0.55, 2);
    for (const s of [-1, 1]) {
      const c = s < 0 ? violet : teal,
        p = s < 0 ? 1 - plus : plus;
      art +=
        point(X(s), 204, c, 17 * Math.sqrt(p), 0.23) +
        point(X(s), 204, c, 4) +
        text(X(s), 181, percent(p), c) +
        text(X(s), 239, s === 1 ? "+1" : "−1", c);
    }
    art += text(X(0), 239, "0") + line(X(0), 199, X(0), 209) + diamond(X(mean), 204);
    draws.forEach((pos, i) => {
      const px = 14 + (i * (w - 28)) / 19,
        r = Math.min(5, (w - 30) / 52);
      art += pos
        ? `<rect x="${px - r}" y="${259 - r}" width="${2 * r}" height="${2 * r}" rx="1" fill="${teal}"/>`
        : point(px, 259, violet, r);
    });
    const label =
      tr("来自 +1 的概率 ", "Probability of +1 ") +
      percent(plus) +
      tr("，条件均值 ", ", conditional mean ") +
      f(mean);
    const direction = score > 0 ? "→" : score < 0 ? "←" : "·";
    const local =
      tr("预测噪声 ", "Predicted noise ") +
      f(noise) +
      "　" +
      tr("分数 ", "Score ") +
      f(score) +
      " " +
      direction;
    return (
      legend([
        [violet, tr("● 来自 −1", "● From −1")],
        [teal, tr("■ 来自 +1", "■ From +1")],
        [orange, tr("┆ 观测　◆ 均值", "┆ Observed　◆ Mean")],
      ]) +
      svg(w, 276, label, art) +
      readings([
        [tr("抽到 −1", "Draws of −1"), 20 - count, violet],
        [tr("条件均值", "Mean"), f(mean), orange],
        [tr("抽到 +1", "Draws of +1"), count, teal],
      ]) +
      `<p class="df-caption">${label}${tr("。底行是 20 次抽样。", ". The bottom row shows 20 draws.")}<span class="df-detail">${local}</span></p>`
    );
  }

  function paths(k, spread, seed, w, tr) {
    const runs = reverseBatch(seed, spread);
    const X = (i) => 30 + ((w - 53) * i) / T,
      Y = (y) => 128 - 27 * y;
    let g = "";
    for (const i of [-4, -2, -1, 0, 1, 2, 4]) {
      const special = Math.abs(i) === 1;
      g +=
        line(X(0), Y(i), X(T), Y(i), special ? orange : ink, special ? "4 3" : "", special ? 0.82 : 0.15) +
        text(22, Y(i) + 4, i, special ? orange : ink, "end");
    }
    for (let i = 0; i <= 8; i++) g += text(X(i), 257, T - i, i === k ? orange : ink);
    g += line(X(k), 11, X(k), 242, ink, "2 4", 0.62);
    for (const mode of ["sample", "means"]) {
      const exact = mode === "sample",
        c = exact ? violet : teal;
      for (const run of runs) {
        const pts = run[mode].slice(0, k + 1).map((x, i) => [X(i), Y(x)]);
        if (k) g += curve(pts, c, exact ? 1.4 : 2, exact ? "" : "4 3", spread || exact ? 0.26 : 0.92);
        g += point(...pts.at(-1), c, 3.2, 0.7);
        if (!spread && !exact) break;
      }
    }
    // Follow one of the 24 draws so the conditional choice behind each new point stays visible.
    const first = runs[0],
      t = T - k + 1;
    let detail = tr("粗紫线跟踪第一条抽样路径。", "Follow the bold purple path for one draw at each step.");
    if (k) {
      const selected = first.sample.slice(0, k + 1).map((x, i) => [X(i), Y(x)]);
      g += curve(selected, violet, 2.6);
      const [u, v] = selected.at(-1);
      g += point(u, v, paper, 5.7) + point(u, v, violet, 4.3);
      const old = first.sample[k - 1],
        next = first.sample[k];
      const odds = percent(evidence(t, old).plus);
      const chosen = first.labels[k - 1] === 1 ? "+1" : "−1";
      detail = tr(
        `粗紫线 · 从 ${f(old)} 出发，选 +1 的概率为 ${odds}。这步选中 ${chosen}，走到 ${f(next)}。`,
        `Bold path · From ${f(old)}, the chance of +1 is ${odds}. Drew ${chosen}, then moved to ${f(next)}.`
      );
    }
    const avg = (mode) => runs.reduce((v, row) => v + Math.abs(row[mode][k]), 0) / runs.length;
    const n = runs.filter((row) => row.sample[k] === 1).length;
    const summary =
      k === T
        ? tr(
            `精确抽样得到 ${24 - n} 个 −1、${n} 个 +1。逐步取均值的终点都落在两者之间。`,
            `Exact sampling ends at −1 for ${24 - n} paths and +1 for ${n}. Every mean path ends between them.`
          )
        : spread
          ? tr("相同的 24 个起点，两套反向规则。", "The same 24 starts, two reverse rules.")
          : tr(
              "24 条路径从 0 出发。逐步取均值一直停在 0。",
              "24 paths start at zero. Taking each mean stays at zero."
            );
    return (
      legend([
        [violet, tr("━ 精确抽样", "━ Exact draws")],
        [teal, tr("┄ 逐步取均值", "┄ Mean steps")],
        [orange, tr("┄ 干净值", "┄ Clean values")],
      ]) +
      svg(w, 270, summary, g) +
      readings([
        ["t", T - k],
        [tr("抽样 |x| 均值", "Draws · avg |x|"), f(avg("sample")), violet],
        [tr("均值法 |x| 均值", "Means · avg |x|"), f(avg("means")), teal],
      ]) +
      `<p class="df-caption">${summary}<span class="df-detail">${detail}</span></p>`
    );
  }
  const seeds = [1973, 7711, 48326, 3251, 1926, 17001, 15532, 9913];
  if (typeof module !== "undefined")
    module.exports = {
      level,
      evidence,
      bridge,
      reverse,
      forwardBatch,
      reverseBatch,
      forward,
      posterior,
      paths,
      seeds,
      h,
    };
  if (typeof document === "undefined") return;

  function mount(root) {
    const tr = (a, b) => (document.documentElement.lang.startsWith("zh") ? a : b);
    const scene = root.dataset.diffusion;
    const posteriorView = scene === "posterior",
      reverseView = scene === "reverse";
    const title = posteriorView
      ? tr("同一个观测，两种来源", "One observation, two origins")
      : reverseView
        ? tr("从第 8 步往回走", "Going back from step 8")
        : tr("两组点逐渐重叠", "Two groups start to overlap");
    const min = posteriorView ? -24 : 0,
      max = posteriorView ? 24 : T;
    const choices = posteriorView
      ? [
          [2, "t = 2"],
          [1, "t = 1"],
          [8, "t = 8"],
        ]
      : reverseView
        ? [
            [false, tr("全部从 0 出发", "All start at 0")],
            [true, tr("从 q₈ 抽起点", "Start from q₈")],
          ]
        : [];
    const stops = posteriorView ? [-12, 0, 12] : [];
    const label = posteriorView
      ? tr("观测值 x", "Observed x")
      : reverseView
        ? tr("已退步数", "Steps back")
        : tr("加噪步数 t", "Noise step t");
    const panel = document.createElement("section");
    panel.className = "df-panel";
    panel.setAttribute("aria-label", title);
    panel.innerHTML = `<div class="df-head"><strong>${title}</strong><button type="button" class="df-expand"></button></div>
    <div class="df-run"><button type="button" class="df-play"></button>
    <label><b></b><input type="range" min="${min}" max="${max}" step="1" aria-label="${label}"></label></div>
    ${choices.length ? `<div class="df-options" role="group" aria-label="${posteriorView ? tr("加噪步数", "Noise step") : tr("起点", "Initial state")}">${choices.map(([, name], i) => `<button type="button" data-opt="${i}">${name}</button>`).join("")}</div>` : ""}
    <div class="df-art"></div>
    <div class="df-keys">${posteriorView ? stops.map((n) => `<button type="button" data-n="${n}">${n ? "≈ " + f(h * n) : "0"}</button>`).join("") : `<button type="button" data-by="-1">${tr("上一步", "Back")}</button><button type="button" data-by="1">${tr("下一步", "Next")}</button>`}
    <button type="button" class="df-seed">${tr("换一组", "New draws")}</button>
    <button type="button" class="df-reset">${tr("复位", "Reset")}</button></div>`;
    const modal = document.createElement("dialog");
    modal.className = "df-modal";
    modal.setAttribute("aria-label", title);
    root.replaceChildren(panel, modal);
    const one = (selector) => panel.querySelector(selector),
      all = (selector) => [...panel.querySelectorAll(selector)];
    const art = one(".df-art"),
      slider = one("input"),
      play = one(".df-play"),
      expand = one(".df-expand");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let n = 0,
      index = 0,
      batch = 0,
      direction = 1,
      width = 0;
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer = null;
    function draw() {
      const w = Math.max(230, Math.min(820, art.clientWidth));
      width = w;
      const read = posteriorView
        ? "x " + (n ? "≈ " + f(n * h) : "= 0")
        : reverseView
          ? tr("已退 ", "Back ") + n + " / 8"
          : "t = " + n;
      one(".df-run b").textContent = read;
      slider.value = n;
      all("[data-opt]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.opt === index)));
      all("[data-by]").forEach((b) => (b.disabled = n + +b.dataset.by < min || n + +b.dataset.by > max));
      all("[data-n]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
      const choice = choices[index]?.[0];
      const seed = seeds[batch];
      art.innerHTML = posteriorView
        ? posterior(n, choice, seed, w, tr)
        : reverseView
          ? paths(n, choice, seed, w, tr)
          : forward(n, seed, w, tr);
      const summary = one(".df-caption").textContent;
      const values = all(".df-values > div")
        .map((el) => el.firstElementChild.textContent + " " + el.lastElementChild.textContent)
        .join(" · ");
      slider.setAttribute("aria-valuetext", read + " · " + values + " · " + summary);
      one(".df-seed").textContent = tr("换一组", "New draws") + " · " + (batch + 1);
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      expand.textContent = modal.open ? tr("收起", "Close") : tr("放大", "Expand");
      const active = playing && (visible || modal.open) && !document.hidden && root.isConnected;
      panel.classList.toggle("df-running", active);
      if (!active) return;
      const delay = posteriorView
        ? stops.includes(n)
          ? 1900
          : Math.abs(n) === max
            ? 900
            : 115
        : n === max
          ? 3000
          : 1550;
      timer = setTimeout(() => {
        if (posteriorView) {
          if (n === max || n === min) direction = n === max ? -1 : 1;
          n += direction;
        } else n = n === max ? 0 : n + 1;
        draw();
        sync();
      }, delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    const manually = (fn) => () => {
      pause();
      fn();
      draw();
    };
    slider.onpointerdown = pause;
    slider.oninput = manually(() => (n = +slider.value));
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    all("[data-opt]").forEach((b) => (b.onclick = manually(() => (index = +b.dataset.opt))));
    all("[data-n]").forEach((b) => (b.onclick = manually(() => (n = +b.dataset.n))));
    all("[data-by]").forEach(
      (b) => (b.onclick = manually(() => (n = Math.max(min, Math.min(max, n + Number(b.dataset.by))))))
    );
    one(".df-seed").onclick = manually(() => (batch = (batch + 1) % seeds.length));
    one(".df-reset").onclick = manually(() => {
      n = index = batch = 0;
      direction = 1;
    });
    expand.onclick = () => {
      if (modal.open) {
        modal.close();
        return;
      }
      root.style.minHeight = root.offsetHeight + "px";
      modal.append(panel);
      modal.showModal();
      draw();
      sync();
      expand.focus({ preventScroll: true });
    };
    modal.onclose = () => {
      root.prepend(panel);
      root.style.minHeight = "";
      draw();
      sync();
      expand.focus({ preventScroll: true });
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.close();
    };
    const viewport = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      sync();
    });
    const size = new ResizeObserver(() => {
      if (Math.max(230, Math.min(820, art.clientWidth)) !== width) draw();
    });
    draw();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => [n, index, batch],
      valid: ([x,i,b]) => x>=min && x<=max && i>=0 && i<Math.max(1,choices.length)
        && b>=0 && b<seeds.length,
      restore: ([x,i,b]) => {
        pause();
        n=x; index=i; batch=b;
        draw();
      },
    });
    viewport.observe(root);
    size.observe(art);
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    return () => {
      pause();
      if (modal.open) modal.close();
      viewport.disconnect();
      size.disconnect();
      reduced.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let clean = [];
  function init() {
    clean.forEach((stop) => stop());
    clean = [...document.querySelectorAll("[data-diffusion]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
