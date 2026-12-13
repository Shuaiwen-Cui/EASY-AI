(function matricesLesson() {
  "use strict";
  // Matrix indices are zero-based here. All visible cell labels start at one.
  const base = {
    X: [
      [1, 2, 3],
      [4, 5, 6],
    ],
    W: [
      [1, -1],
      [1, 0],
      [1, 1],
    ],
  };
  const target = [
    [5, 4],
    [16, 1],
  ];
  const transpose = (a) => a[0].map((_, j) => a.map((row) => row[j]));
  function multiply(a, b) {
    if (a[0].length !== b.length) throw new RangeError("Inner dimensions must agree");
    const columns = transpose(b);
    return a.map((row) => columns.map((col) => row.reduce((s, x, k) => s + x * col[k], 0)));
  }
  const reference = multiply(base.X, base.W);
  const sub = (a, b) => a.map((row, i) => row.map((v, j) => v - b[i][j]));
  const G = sub(reference, target);
  const parameters = Object.entries(base).flatMap(([matrix, rows]) =>
    rows.flatMap((row, i) =>
      row.map((initial, j) => ({
        matrix,
        i,
        j,
        initial,
        id: matrix + (i + 1) + (j + 1),
        label: `${matrix}[${i + 1},${j + 1}]`,
      }))
    )
  );
  function vary(id, value) {
    const p = parameters.find((x) => x.id === id);
    const X = base.X.map((r) => [...r]),
      W = base.W.map((r) => [...r]);
    const inputs = { X, W };
    inputs[p.matrix][p.i][p.j] = value;
    const Y = multiply(X, W);
    return { X, W, Y, delta: sub(Y, reference) };
  }
  function trace({ X, W }, row, column) {
    let sum = 0;
    return X[row].map((x, k) => {
      const weight = W[k][column],
        term = x * weight;
      sum += term;
      return { x, weight, term, sum };
    });
  }
  function loss(y) {
    return (
      sub(y, target)
        .flat()
        .reduce((s, v) => s + v * v, 0) / 2
    );
  }
  function probe(id, h) {
    const p = parameters.find((x) => x.id === id);
    const at = (offset) => loss(vary(id, p.initial + offset).Y);
    const contributions = [0, 1].map((t) => {
      const left = p.matrix === "X";
      const row = left ? p.i : t,
        col = left ? t : p.j;
      const factor = left ? base.W[p.j][t] : base.X[t][p.i];
      return { row, col, factor, error: G[row][col], term: G[row][col] * factor };
    });
    const slope = contributions.reduce((sum, item) => sum + item.term, 0);
    const left = at(-h),
      right = at(h),
      center = at(0);
    return { p, h, left, right, center, at, contributions, slope, difference: (right - left) / (2 * h) };
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = {
      base,
      target,
      parameters,
      reference,
      G,
      transpose,
      multiply,
      vary,
      trace,
      loss,
      probe,
    };
  if (typeof document === "undefined") return;

  const tr = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
  const num = (n) => String(Number(n.toFixed(5))).replace("-", "−");
  const factor = (n) => (n < 0 ? `(${num(n)})` : num(n));
  const signed = (n) => (n > 0 ? "+" + num(n) : num(n));
  const cell = (m, i, j) => `${m}[${i + 1},${j + 1}]`;
  const mini = (name, value) => `<div>${name}<strong>${value}</strong></div>`;
  const button = (name, label, extra = "") =>
    `<button type="button" class="mx-${name}" ${extra}>${label}</button>`;
  const labelNames = () => tr(["样本 A", "样本 B"], ["Row A", "Row B"]);
  const metrics = () => tr(["求和", "首尾差"], ["Total", "Gain"]);
  function matrix(name) {
    const output = name === "Y",
      score = name === "X";
    const source = output ? reference : base[name];
    const names = labelNames();
    const columns = output ? metrics() : source[0].map((_, j) => j + 1);
    const title = { X: tr("输入", "Inputs"), W: tr("权重", "Weights"), Y: tr("输出", "Outputs") }[
      name
    ];
    const rowLabel = (i) => (output || score ? names[i] : i + 1);
    return `<div class="mx-array mx-${name}" role="group" aria-label="${name} · ${title}">
     <div class="mx-cap"><b>${name} · ${title}</b><span>${source.length}×${columns.length}</span></div>
     <div class="mx-grid" style="--mx-n:${columns.length}">
       <span></span>${columns.map((c) => `<span>${c}</span>`).join("")}
       ${source
         .map(
           (row, i) =>
             `<span>${rowLabel(i)}</span>${row
               .map(
                 (_, j) =>
                   `<button type="button" data-matrix="${name}" data-i="${i}" data-j="${j}" aria-pressed="false"><b></b>${output ? "<small></small>" : ""}</button>`
               )
               .join("")}`
         )
         .join("")}
     </div></div>`;
  }
  function productScene(root) {
    const q = (s) => root.querySelector(s);
    root.innerHTML = `<div class="mx-tabs">
     ${button("scan", tr("逐格", "Cells"))}
     ${button("sum", tr("逐项累加", "Terms"))}
     ${button("replay", tr("重播本格 ↻", "Replay cell ↻"))}
   </div>
   <div class="mx-board">
     ${matrix("X")}<b class="mx-op">×</b>${matrix("W")}<b class="mx-op mx-equals">=</b>${matrix("Y")}
   </div>
   <div class="mx-caption"></div>
   <div class="mx-detail">
     <div class="mx-lane mx-head" aria-hidden="true">
       <span>k</span><span>X</span><span></span><span>W</span><span></span><span>${tr("乘积", "Term")}</span><span></span><span>${tr("累计", "Sum")}</span>
     </div>
     ${[1, 2, 3].map((k) => `<div class="mx-lane mx-pair"><span>${k}</span><b></b>×<b></b>=<b></b>→<b></b></div>`).join("")}
   </div>
   <div class="mx-running"></div>
   <div class="mx-change">
     <div class="mx-change-head"><b></b><span></span></div>
     <div class="mx-rail">
       ${button("less", "−", `aria-label="${tr("减一", "Subtract one")}"`)}
       <input type="range" min="-6" max="9" step="1">
       ${button("more", "+", `aria-label="${tr("加一", "Add one")}"`)}
     </div>
     <div class="mx-impact"></div>
     <div class="mx-help">${tr("选 X 或 W 中任意一格修改。改选其他输入时，上一格恢复原值。选 Y 看点积。键盘可用方向键在表内移动，回车选中。", "Choose any X or W entry. A different input undoes the last edit. Pick a Y cell for its dot product. Use arrow keys within a matrix and Enter to select.")}</div>
   </div>`;
    const edit = q(".mx-rail input");
    let terms, row, col, part, p, value;
    function select(index) {
      if (terms) part = index;
      else {
        row = Math.floor(index / 2);
        col = index % 2;
        part = 2;
      }
    }
    function reset() {
      terms = false;
      select(0);
      p = parameters.find((v) => v.id === "X12");
      value = p.initial;
    }
    const index = () => (terms ? part : 2 * row + col);
    function paint() {
      const data = vary(p.id, value);
      const list = trace(data, row, col);
      const chosen = cell("Y", row, col);
      q(".mx-scan").setAttribute("aria-pressed", String(!terms));
      q(".mx-sum").setAttribute("aria-pressed", String(terms));
      root.querySelectorAll("[data-matrix]").forEach((btn) => {
        const m = btn.dataset.matrix,
          i = Number(btn.dataset.i),
          j = Number(btn.dataset.j);
        const result = m === "Y",
          x = m === "X",
          v = data[m][i][j];
        const active = result ? i === row && j === col : x ? i === row : j === col;
        const selected = result ? active : p.matrix === m && p.i === i && p.j === j;
        btn.classList.toggle("mx-used", active);
        btn.classList.toggle("mx-current", !result && terms && active && (x ? j : i) === part);
        btn.setAttribute("aria-pressed", String(selected));
        btn.querySelector("b").textContent = num(v);
        let label = `${cell(m, i, j)} = ${num(v)}`;
        if (result) {
          const delta = data.delta[i][j];
          btn.querySelector("small").textContent = "Δ " + signed(delta);
          btn.classList.toggle("mx-shift", delta !== 0);
          label += tr(
            `，${labelNames()[i]}的${metrics()[j]}，比原值变化 ${signed(delta)}`,
            `, ${labelNames()[i]} ${metrics()[j]}, change from original ${signed(delta)}`
          );
        } else {
          if (active) label += tr("，参与点积", ", in dot product");
          label += tr("，选中后可调整", ", select to adjust");
        }
        btn.setAttribute("aria-label", label);
      });
      const title = tr(
        `${chosen} · ${labelNames()[row]}的${metrics()[col]}`,
        `${chosen} · ${labelNames()[row]} · ${metrics()[col]}`
      );
      q(".mx-caption").textContent = title;
      root.querySelectorAll(".mx-pair").forEach((lane, k) => {
        const item = list[k];
        lane.dataset.step = k > part ? "future" : terms && part === k ? "active" : "done";
        lane.querySelectorAll("b").forEach((b, i) => {
          const n = [item.x, item.weight, item.term, item.sum][i];
          b.textContent = k > part && i > 1 ? "·" : num(n);
        });
      });
      const running = list
        .slice(0, part + 1)
        .map((a, k) => (k === 0 ? num(a.term) : (a.term < 0 ? "− " : "+ ") + num(Math.abs(a.term))))
        .join(" ");
      const report = `${part < 2 ? tr("部分和", "Subtotal") : chosen} = ${running} = ${num(list[part].sum)}`;
      q(".mx-running").textContent =
        part === 0 ? tr(`部分和 = ${num(list[0].sum)}`, `Subtotal = ${num(list[0].sum)}`) : report;
      const address = tr(`调整 ${p.label}`, `Edit ${p.label}`);
      q(".mx-change-head b").textContent = address;
      q(".mx-change-head span").textContent = `${num(p.initial)} → ${num(value)}`;
      edit.value = value;
      edit.setAttribute("aria-label", address);
      q(".mx-less").disabled = value <= Number(edit.min);
      q(".mx-more").disabled = value >= Number(edit.max);
      const isX = p.matrix === "X";
      const axis = isX
        ? tr(`第 ${p.i + 1} 行`, `Row ${p.i + 1}`)
        : tr(`第 ${p.j + 1} 列`, `Column ${p.j + 1}`);
      const deltas = isX ? data.delta[p.i] : transpose(data.delta)[p.j];
      const diff = `${axis} · ΔY = (${deltas.map(signed).join(", ")})`;
      q(".mx-impact").textContent = diff;
      const a = list[part];
      const pair = terms ? `${num(a.x)} × ${factor(a.weight)} = ${num(a.term)}.` : "";
      return [title, pair, q(".mx-running").textContent, `${p.label} = ${value}.`, diff].join(" ");
    }
    function bind(render, play) {
      q(".mx-scan").onclick = () => {
        terms = false;
        part = 2;
        render();
      };
      function replay(auto) {
        terms = true;
        part = 0;
        render();
        if (auto) play(true);
      }
      q(".mx-sum").onclick = () => replay(false);
      q(".mx-replay").onclick = () => replay(true);
      const offsets = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      root.querySelectorAll("[data-matrix]").forEach((btn) => {
        const m = btn.dataset.matrix,
          i = Number(btn.dataset.i),
          j = Number(btn.dataset.j);
        // Moving focus should never discard a previous edit.
        btn.onkeydown = (event) => {
          if (!Object.hasOwn(offsets, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
          event.preventDefault();
          const [di, dj] = offsets[event.key];
          q(`[data-matrix="${m}"][data-i="${i + di}"][data-j="${j + dj}"]`)?.focus();
        };
        btn.onclick = () => {
          if (m === "Y") {
            row = i;
            col = j;
            part = terms ? 0 : 2;
          } else {
            const next = parameters.find((v) => v.matrix === m && v.i === i && v.j === j);
            if (next !== p) {
              p = next;
              value = p.initial;
            }
            if (m === "X") row = i;
            else col = j;
            part = terms ? (m === "X" ? j : i) : 2;
          }
          render();
        };
      });
      function change(n) {
        value = Math.max(Number(edit.min), Math.min(Number(edit.max), n));
        if (p.matrix === "X") row = p.i;
        else col = p.j;
        part = terms ? (p.matrix === "X" ? p.j : p.i) : 2;
        render();
      }
      edit.oninput = () => change(Number(edit.value));
      q(".mx-less").onclick = () => change(value - 1);
      q(".mx-more").onclick = () => change(value + 1);
    }
    return {
      reset,
      paint,
      bind,
      index,
      select,
      // Cell mode shows every term. A negative term index distinguishes it
      // from the last accumulation step, even though both sums are complete.
      read: () => [2 * row + col, terms ? part : -1, parameters.indexOf(p), value],
      valid: ([cell, term, param, v]) =>
        cell >= 0 && cell < 4 && term >= -1 && term < 3 &&
        param >= 0 && param < parameters.length && v >= Number(edit.min) && v <= Number(edit.max),
      restore([cell, term, param, v]) {
        terms = false;
        select(cell);
        terms = term >= 0;
        if (terms) select(term);
        p = parameters[param];
        value = v;
      },
      count: () => (terms ? 3 : 4),
      delay: () => (terms ? 1700 : 2850),
      progress: () => tr(terms ? "累加步骤" : "结果格", terms ? "Accumulation step" : "Output cell"),
    };
  }

  function curve(d) {
    const W = 316,
      H = 183,
      mid = 164,
      baseY = 153,
      width = 126;
    const ceiling = Math.ceil(Math.max(d.at(-1), d.at(1)) / 5) * 5;
    const X = (offset) => mid + offset * width;
    const Y = (lossValue) => baseY - (128 * lossValue) / ceiling;
    const point = (x, y, r, cls) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" class="${cls}"/>`;
    const txt = (x, y, t, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
    const path = Array.from({ length: 81 }, (_, i) => {
      const offset = (i - 40) / 40;
      return `${i ? "L" : "M"}${X(offset)} ${Y(d.at(offset))}`;
    }).join("");
    let lines = "";
    for (const n of [0, ceiling / 2, ceiling]) {
      lines += `<path d="M31 ${Y(n)}H298" class="mx-guide"/>` + txt(26, Y(n) + 4, num(n), "end");
    }
    const legend = tr(
      `改动量与损失。减 ${num(d.h)} 时损失 ${num(d.left)}，不动时 ${num(d.center)}，加 ${num(d.h)} 时 ${num(d.right)}。`,
      `Loss versus change. Minus ${num(d.h)} gives ${num(d.left)}, no change ${num(d.center)}, plus ${num(d.h)} gives ${num(d.right)}.`
    );
    return `<svg role="img" aria-label="${legend}" viewBox="0 0 ${W} ${H}">
     ${lines}<path class="mx-guide" d="M${mid} 16V${baseY}" stroke-dasharray="4 3"/>
     ${txt(6, 13, tr("损失 L", "Loss L"), "start")}${txt(X(-1), 173, "−1")}${txt(mid, 173, "0")}${txt(X(1), 173, "+1")}
     <path d="${path}" class="mx-curve"/>
     <path class="mx-chord" d="M${X(-d.h)} ${Y(d.left)}L${X(d.h)} ${Y(d.right)}"/>
     ${point(0, d.center, 3.5, "mx-origin")}${point(-d.h, d.left, 4.6, "mx-minus")}${point(d.h, d.right, 4.6, "mx-plus")}
   </svg>`;
  }
  function gradientScene(root) {
    const q = (s) => root.querySelector(s);
    root.innerHTML = `<div class="mx-picks">
     <label>${tr("只改一格", "Vary one cell")}<select>${parameters.map((p) => `<option value="${p.id}">${p.label}</option>`).join("")}</select></label>
     ${["W22", "W32", "X23"].map((id) => button("quick", parameters.find((p) => p.id === id).label, `data-param="${id}"`)).join("")}
   </div>
   <div class="mx-paths"></div>
   <div class="mx-gradient"></div>
   <div class="mx-plot"></div>
   <div class="mx-legend">${tr("横轴是相对原值的改动。青线连接左右两个探测点。", "Horizontal axis · change from original. The teal line joins the two probes.")}</div>
   <div class="mx-numbers"></div>
   <div class="mx-proof"></div>`;
    const dropdown = q("select");
    let step;
    function reset() {
      step = 19;
      dropdown.value = "W22";
    }
    function paint() {
      const d = probe(dropdown.value, (step + 1) / 20);
      root
        .querySelectorAll("[data-param]")
        .forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.param === d.p.id)));
      const name = d.p.label;
      q(".mx-paths").innerHTML = d.contributions
        .map(
          (c) =>
            `<div><span>${cell("Y", c.row, c.col)}</span><b>${num(c.factor)} × ${factor(c.error)} = ${num(c.term)}</b></div>`
        )
        .join("");
      const [a, b] = d.contributions;
      const summary = `${tr("梯度", "Gradient")} · ${num(a.term)} + ${factor(b.term)} = ${num(d.slope)}`;
      q(".mx-gradient").textContent = summary;
      q(".mx-plot").innerHTML = curve(d);
      q(".mx-numbers").innerHTML =
        mini(`L(−${num(d.h)})`, num(d.left)) +
        mini("L(0)", num(d.center)) +
        mini(`L(+${num(d.h)})`, num(d.right));
      const check = `(${num(d.right)} − ${num(d.left)}) / ${num(2 * d.h)} = ${num(d.difference)}`;
      q(".mx-proof").textContent = check;
      return `${name}. ${summary}. ${q(".mx-plot svg").getAttribute("aria-label")} ${check}`;
    }
    function bind(render) {
      dropdown.onchange = () => render();
      root.querySelectorAll("[data-param]").forEach(
        (btn) =>
          (btn.onclick = () => {
            dropdown.value = btn.dataset.param;
            render();
          })
      );
    }
    return {
      paint,
      bind,
      reset,
      index: () => step,
      select: (i) => (step = i),
      read: () => [step, parameters.findIndex((p) => p.id === dropdown.value)],
      valid: ([s, param]) => s >= 0 && s < 20 && param >= 0 && param < parameters.length,
      restore([s, param]) {
        step = s;
        dropdown.value = parameters[param].id;
      },
      count: () => 20,
      delay: () => (step === 19 || step === 0 ? 2600 : 620),
      progress: () => tr("左右距离 h", "Probe distance h"),
    };
  }

  function mount(root) {
    const basic = root.dataset.matrices === "product";
    root.classList.add("mx-lab");
    root.setAttribute("role", "group");
    root.setAttribute(
      "aria-label",
      basic
        ? tr("逐格计算矩阵乘积", "Compute a matrix product")
        : tr("用对称差分检查梯度", "Check a gradient with centered differences")
    );
    root.innerHTML = `<div class="mx-controls">
     ${button("play", "")}${button("prev", tr("上一步", "Back"))}${button("next", tr("下一步", "Next"))}${button("reset", tr("复位", "Reset"))}
   </div><div class="mx-position"><input type="range"><b></b></div>
   <div class="mx-body"></div><div class="mx-reader" aria-live="polite" aria-atomic="true"></div>`;
    const q = (s) => root.querySelector(s);
    const scene = (basic ? productScene : gradientScene)(q(".mx-body"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slider = q(".mx-position input"),
      toggle = q(".mx-play");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      once = false,
      visible = false,
      disposed = false,
      timer = null;
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      toggle.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      toggle.dataset.playing = String(playing);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      timer = setTimeout(() => {
        const n = scene.count(),
          i = scene.index();
        scene.select((i + (basic ? 1 : n - 1)) % n);
        if (once && scene.index() === n - 1) {
          playing = false;
          once = false;
        }
        render(false);
      }, scene.delay());
    }
    function render(manual = true) {
      if (manual) {
        playing = false;
        once = false;
      }
      const n = scene.count(),
        i = scene.index();
      slider.min = basic ? 1 : 0.05;
      slider.max = basic ? n : 1;
      slider.step = basic ? 1 : 0.05;
      slider.value = basic ? i + 1 : (i + 1) / 20;
      const read = basic ? `${i + 1} / ${n}` : `h = ${num((i + 1) / 20)}`;
      slider.setAttribute("aria-label", scene.progress());
      slider.setAttribute("aria-valuetext", read);
      q(".mx-position b").textContent = read;
      const text = scene.paint();
      if (manual || !playing) q(".mx-reader").textContent = text;
      sync();
    }
    function reset() {
      scene.reset();
      render();
    }
    toggle.onclick = () => {
      playing = !playing;
      render(false);
    };
    q(".mx-reset").onclick = reset;
    function advance(delta) {
      const n = scene.count();
      scene.select((scene.index() + delta + n) % n);
      render();
    }
    q(".mx-prev").onclick = () => advance(basic ? -1 : 1);
    q(".mx-next").onclick = () => advance(basic ? 1 : -1);
    slider.oninput = () => {
      scene.select(Math.round(Number(slider.value) * (basic ? 1 : 20)) - 1);
      render();
    };
    root.querySelectorAll("input").forEach(
      (input) =>
        (input.onpointerdown = () => {
          playing = false;
          sync();
        })
    );
    const dropdown = q("select");
    if (dropdown)
      dropdown.onfocus = () => {
        playing = false;
        render(false);
      };
    scene.bind(
      () => render(),
      (single) => {
        once = single;
        playing = true;
        sync();
      }
    );
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const onMotion = () => {
      if (motion.matches) {
        playing = false;
        sync();
      }
    };
    scene.reset();
    render(false);
    observer.observe(root);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", sync);
    globalThis.EasyScenes?.register(root, {
      read: scene.read,
      valid: scene.valid,
      restore(values) {
        scene.restore(values);
        render();
      },
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  let dispose = [];
  function init() {
    dispose.forEach((fn) => fn());
    dispose = Array.from(document.querySelectorAll("[data-matrices]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
