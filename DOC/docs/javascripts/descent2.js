// Five pitch controls, three training readings and five separate sound checks.
(() => {
  "use strict";
  const count = (n) => Array.from({ length: n }, (_, i) => i);
  const letters = ["A", "B", "C", "D", "E"];
  const sum = (xs) => xs.reduce((s, v) => s + v, 0);
  const sq = (x) => x * x;
  const dot = (a, b) => sum(a.map((v, i) => v * b[i]));
  const fmt = (x, digits = 3) => String(Number(x.toFixed(digits))).replace("-", "−");
  const distances = [0.5, 0.25, 1];
  const truth = [2, 1, 0, 0, 0];
  // Fit only the recorded rows. Their supports are disjoint, so each
  // surviving row contributes one direction. A zero row still incurs loss.
  function fit(p, h = 0.5, delta = 1) {
    const rows = [[1,0,0,0,0], [0,1,0,0,0], [0,0,h,1,1]].map((r) => r.slice(0, p));
    const readings = [2, 1, delta];
    const powers = rows.map((r) => dot(r, r));
    const w = Array(5).fill(0);
    rows.forEach((r, j) => {
      if (powers[j]) r.forEach((x, i) => { w[i] += readings[j] * x / powers[j]; });
    });
    const fitted = rows.map((r) => dot(r, w));
    const train = sum(fitted.map((y, i) => sq(y - readings[i]))) / rows.length;
    const rank = powers.filter((v) => v > 0).length;
    return { w, last: fitted[2], train, power: powers[2], p, rank, test: probes(w).test };
  }
  // All displayed weights have small denominators. Avoid showing a rounded
  // vector whose dot product seems to contradict the perfect training fit.
  function weightLabel(w) {
    for (let den = 1; den <= 40; den++) {
      const num = Math.round(w * den);
      if (Math.abs(w * den - num) < 1e-10) return fmt(num) + (den === 1 ? "" : "/" + den);
    }
    return "≈" + fmt(w);
  }
  function probes(w, u = 1, v = 1) {
    const errors = [-1, -1, -1, -u, -v].map((x, i) => x * (w[i] - truth[i]));
    const parts = errors.map((r) => sq(r) / 5);
    return { errors, parts, test: sum(parts) };
  }
  function onLine(step, delta) {
    const d = step / 10, c = 2 * (delta - d);
    const best = fit(4, 0.5, delta).w.slice(2, 4);
    const norm2 = sq(c) + sq(d);
    return { c, d, best, norm2, test: norm2 / 5 };
  }

  const line = (name, val) => '<div class="ddn-line"><span>' + name + "</span><b>" + val + "</b></div>";
  const svg = (height, body) => '<svg viewBox="0 0 246 ' + height + '" aria-hidden="true">' + body + "</svg>";
  const pos = (n) => +n.toFixed(4);
  const label = (x, y, value, css = "") => '<text class="' + css + '" x="' + pos(x) +
    '" y="' + pos(y) + '" text-anchor="middle" dominant-baseline="middle">' + value + "</text>";
  const path = (d, cls) => '<path d="' + d + '" class="ddn-' + cls + '" fill="none"/>';
  const circle = (x, y, r, cls) => '<circle cx="' + pos(x) + '" cy="' + pos(y) +
    '" r="' + r + '" class="ddn-' + cls + '"/>';
  const rect = (x, y, w, h, cls) => '<rect x="' + pos(x) + '" y="' + pos(y) +
    '" width="' + pos(w) + '" height="' + pos(h) + '" rx="2" class="ddn-' + cls + '"/>';
  const key = (...items) => '<div class="ddn-key">' + items.map(([c, v]) =>
    '<b class="ddn-' + c + '">' + v + "</b>").join("") + "</div>";

  function curveFrame(p, h, delta, t) {
    const data = count(5).map((j) => fit(j + 1, h, delta)), now = data[p - 1];
    const ceiling = data[2].test > 1 ? 4 : 1;
    const X = (i) => 46 + 44 * i, Y = (n) => pos(142 - n * 124 / ceiling);
    const marks = [0, 0.5, 1].map((v) => path("M32 " + Y(v * ceiling) + "H235", "grid") +
      label(14, Y(v * ceiling), fmt(v * ceiling))).join("");
    const series = (name, n) => data.slice(0, n).map((d, i) =>
      (i ? "L" : "M") + X(i) + " " + Y(d[name])).join("");
    const coords = data.map((d, i) => {
      const x = X(i), y = Y(d.train), cls = "ddn-" + (i + 1 === p ? "active" : i < p ? "done" : "later");
      return '<g class="' + cls + '">' + rect(x - 5.6, y - 5.6, 11.2, 11.2, "square") +
        circle(x, Y(d.test), 3.6, "test") + "</g>" + label(x, 165, i + 1, i + 1 === p ? "ddn-bold" : "");
    }).join("");
    const plot = svg(177,
      rect(X(p - 1) - 16, 6, 32, 170, "focus") + marks +
      path(series("train", 5), "train ddn-later") + path(series("test", 5), "risk ddn-later") +
      path(series("train", p), "train") + path(series("test", p), "risk") + coords + label(14, 165, "p"));
    const previous = data[p === 1 ? 4 : p - 2];
    const dials = now.w.map((w, i) => '<span class="' + (i < p ? "ddn-set" : "ddn-off") + '">' +
      letters[i] + '<i><em style="--ddn-prior:' + pos(25 * previous.w[i]) + '%;height:' + pos(25 * w) + '%"></em></i><b>' +
      (i < p ? weightLabel(w) : "–") + "</b></span>").join("");
    const legend = key(["teal", "□ " + t("训练", "Train")], ["violet", "● " + t("测试", "Test")]);
    const art = legend + plot + '<div class="ddn-caption">' + t("学到的权重", "Fitted weights") +
      '</div><div class="ddn-dials">' + dials + "</div>";
    const title = t("均方误差", "Mean squared error");
    const details = line(t("训练误差", "Train MSE"), fmt(now.train)) +
      line(t("第 3 行预测", "Row 3 prediction"), fmt(now.last)) + line(t("训练矩阵的秩", "Training rank"), now.rank);
    const verdict = t("测试误差 ", "Test MSE ") + fmt(now.test);
    const why = p === 1
      ? t("没有 B 的权重。测试时单独转动 B，模型少算了它的作用。", "B has no weight yet. The model misses the effect of turning B alone.")
      : delta === 0
        ? t("第 3 行读数为零。从 B 加入起，训练和测试都准确。", "Row 3 reads zero. Once B is available, training and test predictions are both exact.")
        : p === 2
          ? t("只差第 3 行。保留这个偏差，反而能答对全部测试点。", "Only row 3 is wrong. Leaving its error alone gets every test right.")
          : p === 3
            ? t("C 独自补足读数。只转 C 测试时，模型会预测出本不存在的效果。", "C alone explains the reading. Turning C alone now gives a spurious effect.")
            : t("训练依旧全对。多个权重分担了第 3 行的偏差，单独测试时影响更小。", "The fit stays exact. Sharing the discrepancy across weights reduces its effect on separate tests.");
    const summary = [title, verdict, t("训练 ", "Train ") + fmt(now.train),
      t("第 3 行预测 ", "Row 3 prediction ") + fmt(now.last), t("秩 ", "Rank ") + now.rank,
      t("权重 ", "Weights ") + now.w.slice(0, p).map((v, i) => letters[i] + " " + weightLabel(v)).join(", "), why].join(". ");
    return { title, art, details, verdict, why, summary };
  }

  function weightsFrame(step, delta, t) {
    const { c, d, best, norm2, test } = onLine(step, delta);
    const [bc, bd] = best;
    const hit = step === Math.round(10 * bd);
    const X = (x) => pos(112 + x * 54), Y = (y) => pos(106 - y * 54);
    const xy = (x, y) => X(x) + " " + Y(y);
    const grid = [0, 0.5, 1, 1.5].map((n) =>
      path("M32 " + Y(n) + "H228", n ? "grid" : "axis") + label(14, Y(n), n)).join("") +
      [-1, 0, 1, 2].map((n) => path("M" + X(n) + " 21V110", n ? "grid" : "axis") +
        label(X(n), 126, fmt(n))).join("");
    const start = Math.max(-1.47, 2 * (delta - 1.55)), end = 2 * delta + 0.08;
    const l = path("M" + xy(start, delta - start / 2) + "L" + xy(end, delta - end / 2), "allowed");
    const guide = path("M" + xy(0, d) + "H" + X(c) + "V" + Y(0), "guide");
    // Equal coordinate scales make the perpendicular visible in both layouts.
    const distance = path("M" + xy(0, 0) + "L" + xy(c, d), "radius") +
      path("M" + xy(0, 0) + "L" + xy(bc, bd), "short") +
      path("M" + xy(bc, bd) + "m-3 6l6 3 3-6", "angle");
    const point = circle(X(bc), Y(bd), 4.1, "best") +
      circle(X(c), Y(d), 6.6, "cursor") + circle(X(0), Y(0), 2.5, "origin");
    const plot = svg(137, grid + label(112, 10, "d", "ddn-bold") + label(237, 106, "c", "ddn-bold") +
      guide + l + distance + point);
    const legend = key(["orange", "○ " + t("当前", "Current")], ["teal", "● " + t("最近", "Nearest")]);
    const title = t("能拟合的权重", "Weights that fit");
    const equation = fmt(c) + " ÷ 2 + " + fmt(d) + " = " + fmt(delta);
    const art = legend + plot + '<div class="ddn-formula">' + equation + "</div>";
    const verdict = "c = " + fmt(c) + " · d = " + fmt(d);
    const details = line("c² + d²", fmt(norm2)) + line(t("训练误差", "Train MSE"), "0") +
      line(t("测试误差", "Test MSE"), fmt(test));
    const why = hit
      ? t("橙圈套住青点。到原点的线段垂直于紫线，长度最短。", "The ring surrounds the teal dot. The shortest segment from the origin is perpendicular to the violet line.")
      : d === 0
        ? t("D 还没出力，C 独自承担全部偏差。沿紫线往左走试试。", "D contributes nothing. C absorbs the full discrepancy. Try moving left along the violet line.")
        : d > delta
          ? t("D 已经给得太多，只能让 C 反向抵消。仍能拟合，权重却变长了。", "D overshoots, so C has to cancel some of it. The fit stays exact but the vector grows.")
          : d < bd
            ? t("往左走，C 省下的平方比 D 新增的多，直到碰到青点。", "Move left toward the teal dot. The drop in C’s square outweighs the increase in D’s.")
            : t("已经越过青点。D 承担更多，权重的平方和开始上升。", "Past the teal dot, shifting more to D increases the sum of squares.");
    const summary = [title, verdict, equation, t("最近点 ", "Nearest ") + best.map((v) => fmt(v)).join(", "),
      t("平方和 ", "Sum of squares ") + fmt(norm2), t("训练误差 0，测试误差 ", "Train MSE 0, test MSE ") +
      fmt(test), why].join(". ");
    return { title, art, details, verdict, why, summary };
  }

  function probesFrame(v, u, t) {
    const results = [3, 4, 5].map((p) => probes(fit(p).w, u, v));
    const Y = (y) => pos(161 - 66 * y);
    const grid = [0, 1, 2].map((n) => path("M29 " + Y(n) + "H243", "grid") + label(14, Y(n), n)).join("");
    const bars = results.map(({ test, parts }, i) => {
      const x = 64 + 70 * i;
      let base = 0;
      const body = parts.slice(2).map((amount, j) => {
        base += amount;
        if (!amount) return "";
        const h = 66 * amount;
        // The E bar animates from its previous height. Only put white text
        // inside it when the full label also fits at the start of the tween.
        const startHeight = j === 2 ? h * sq((v - 1) / v) : h;
        return rect(x - 21, Y(base), 42, h, ["low", "mid", "high"][j]) +
          (startHeight >= h / 2 + 9 ? label(x, Y(base) + h / 2, letters[2 + j], "ddn-inside") : "");
      }).join("");
      return body + label(x, Y(test) - 11, fmt(test), "ddn-bold") + label(x, 178, i + 3);
    }).join("");
    const title = t("测试均方误差", "Test mean squared error");
    const art = key(["violet", "C × 1"], ["teal", "D × " + u], ["orange", "E × " + v]) +
      svg(189, grid + '<g style="--ddn-ratio:' + pos(sq((v - 1) / v)) + '">' + bars + "</g>" + label(14, 178, "p"));
    const saved = results[1].test - sum(results[2].parts.slice(2, 4));
    const cost = results[2].parts[4];
    const verdict = "4 → 5 " + (cost > saved ? t("误差上升", "MSE rises") : t("误差下降", "MSE falls"));
    const numerators = results[2].errors.slice(2).map((e) => Math.round(-9 * e));
    const benefit = t("C、D 省下", "Saved on C and D");
    const extra = t("E 新增", "Cost on E");
    const details = line(benefit, fmt(saved)) + line(extra, fmt(cost)) +
      '<b class="ddn-caption">' + t("p = 5 时的预测", "Predictions at p = 5") + "</b>" +
      numerators.map((n, i) => line(letters[2 + i], "−" + n + " / 9")).join("");
    const why = cost > saved
      ? t("E 增加的损失超过 C、D 省下的部分。权重更短，测试却更差。", "The cost on E exceeds the savings on C and D. A shorter weight vector now does worse.")
      : u === 3
        ? t("D 放大后，第四个参数反而有害。第五个参数还能分走一些影响。", "A stronger D makes the fourth parameter hurt. The fifth can still spread some of that effect.")
        : t("加入 E 后，C、D 省下的损失超过 E 带来的损失。再加大 E 试试。", "After adding E, savings on C and D exceed the new cost on E. Try a larger E.");
    const summary = [title, ...results.map((r, i) => "p = " + (3 + i) + ", " + fmt(r.test)),
      benefit + " " + fmt(saved), extra + " " + fmt(cost),
      t("p = 5 时的预测 ", "Predictions at p = 5 ") + numerators.map((n, i) =>
        letters[2 + i] + " −" + n + "/9").join(", "), verdict, why].join(". ");
    return { title, art, details, verdict, why, summary };
  }
  function config(kind, t) {
    if (kind === "curve") return {
      title: t("逐个加入特征", "One feature at a time"),
      min: 1, max: 5, start: 1, delay: 3200,
      describe: (p) => "p = " + p,
      groups: [
        [t("第 3 行读数", "Row 3 reading"), ["1", "0"]],
        [t("第 3 行的 C", "C in row 3"), ["0.5", "0.25", "1"]],
      ],
      draw: ([p, m, n]) => curveFrame(p, distances[n], 1 - m, t),
    };
    if (kind === "weights") return {
      title: t("分摊一次偏差", "Share the discrepancy"),
      min: 0, max: 12, start: 0, delay: 1900,
      describe: (k) => "d = " + fmt(k / 10),
      groups: [[t("第 3 行读数", "Row 3 reading"), ["1", "0.5"]]],
      draw: ([k, m]) => weightsFrame(k, m ? 0.5 : 1, t),
    };
    if (kind === "probes") return {
      title: t("改变测试幅度", "Change the sound check"),
      min: 1, max: 6, start: 1, delay: 2900,
      describe: (v) => t("E 幅度 ", "E size ") + v,
      groups: [[t("D 幅度", "D size"), ["1", "3"]]],
      draw: ([v, m]) => probesFrame(v, m ? 3 : 1, t),
    };
  }
  function mount(root) {
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => zh ? cn : en;
    const kind = root.dataset.descent2, o = config(kind, t);
    if (!o) return () => {};
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const initial = [o.start, ...o.groups.map(() => 0)];
    let state = initial.slice(), timer, visible = false, page = true, alive = true;
    let playing = !media.matches && !globalThis.EasyMotion?.paused;
    const button = (key, label) => '<button type="button" class="ddn-' + key + '">' + label + "</button>";
    root.innerHTML = '<div class="ddn-head"><strong>' + o.title + "</strong><div>" +
      button("play", "") + button("reset", t("复位", "Reset")) + "</div></div>" +
      o.groups.map(([title, items], i) =>
        '<div class="ddn-controls" role="group" aria-label="' + title + '"><span>' + title + "</span>" +
        items.map((name) => button("pick" + i, name)).join("") + "</div>").join("") +
      '<div class="ddn-tools">' + button("prev", "−") +
      '<label><span></span><input type="range" min="' + o.min + '" max="' + o.max + '" step="1"></label>' +
      button("next", "+") + "</div>" +
      '<div class="ddn-layout" aria-hidden="true"><div><strong class="ddn-title"></strong>' +
      '<div class="ddn-art"></div></div><div class="ddn-side"><div class="ddn-verdict"></div>' +
      '<div class="ddn-data"></div><div class="ddn-note"></div></div></div>' +
      '<div class="ddn-reader" role="status" aria-atomic="true"></div>';
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", o.title);
    const get = (name) => root.querySelector(".ddn-" + name);
    const many = (name) => Array.from(root.querySelectorAll(".ddn-" + name));
    const play = get("play"), reader = get("reader"), slider = root.querySelector("input");
    const prev = get("prev"), next = get("next"), picks = o.groups.map((_, i) => many("pick" + i));
    prev.setAttribute("aria-label", t("上一步", "Previous step"));
    next.setAttribute("aria-label", t("下一步", "Next step"));
    function draw() {
      const f = o.draw(state), value = o.describe(state[0]);
      const choices = o.groups.map(([key, items], i) => key + " " + items[state[i + 1]]);
      slider.value = state[0];
      slider.setAttribute("aria-valuetext", value);
      root.querySelector("label span").textContent = value;
      prev.setAttribute("aria-disabled", String(state[0] === o.min));
      next.setAttribute("aria-disabled", String(state[0] === o.max));
      picks.forEach((group, i) => group.forEach((el, j) =>
        el.setAttribute("aria-pressed", String(state[i + 1] === j))));
      get("title").textContent = f.title;
      get("art").innerHTML = f.art;
      get("verdict").textContent = f.verdict;
      get("data").innerHTML = f.details;
      get("note").textContent = f.why;
      reader.textContent = [value, ...choices, f.summary].join(". ");
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.dataset.playing = String(playing);
      reader.setAttribute("aria-live", playing ? "off" : "polite");
      const running = alive && playing && visible && page && !document.hidden;
      root.classList.toggle("ddn-running", running);
      if (running) timer = setTimeout(() => {
        if (!alive || !root.isConnected) return;
        state[0] = state[0] === o.max ? o.min : state[0] + 1;
        draw();
        sync();
      }, o.delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    function restore(values) {
      pause();
      state = values.slice();
      draw();
    }
    function jump(v) {
      restore([Math.max(o.min, Math.min(o.max, v)), ...state.slice(1)]);
    }
    play.onclick = () => { playing = !playing; sync(); };
    get("reset").onclick = () => restore(initial);
    prev.onclick = () => jump(state[0] - 1);
    next.onclick = () => jump(state[0] + 1);
    slider.onpointerdown = pause;
    slider.oninput = () => jump(Number(slider.value));
    picks.forEach((group, i) => group.forEach((el, j) => {
      el.onclick = () => {
        const values = state.slice();
        values[i + 1] = j;
        restore(values);
      };
    }));
    const focus = (event) => { if (event.target !== play && playing) pause(); };
    const hide = () => { page = false; sync(); };
    const show = () => { page = true; sync(); };
    const observer = new IntersectionObserver((entries) => {
      if (!alive) return;
      visible = entries.at(-1).isIntersecting;
      sync();
    });
    root.addEventListener("focusin", focus);
    media.addEventListener("change", pause);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    document.addEventListener("visibilitychange", sync);
    observer.observe(root);
    sync();
    draw();
    globalThis.EasyScenes?.register(root, {
      read: () => state.slice(),
      valid: (values) => values.length === initial.length && values.every(Number.isInteger) &&
        values[0] >= o.min && values[0] <= o.max &&
        o.groups.every(([, items], i) => values[i + 1] >= 0 && values[i + 1] < items.length),
      restore,
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener("focusin", focus);
      media.removeEventListener("change", pause);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  if (typeof module !== "undefined") module.exports = {
    fit, probes, onLine, config, mount,
  };
  if (typeof document === "undefined") return;
  let dispose = [];
  function init() {
    dispose.forEach((fn) => fn());
    dispose = Array.from(document.querySelectorAll("[data-descent2]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
