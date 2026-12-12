(function () {
  "use strict";
  // null is missing metadata. A genuine zero still updates the state.
  const tapes = [
    [8, null, 2, 0],
    [8, 0, 2, 0],
    [8, 2, null, 0],
  ];
  const kinds = ["tape", "kernel", "scan"];
  const end = { tape: 4, kernel: 4, scan: 5 };
  function initial(kind) {
    if (kind === "scan") return { tick: 1, mode: 0, start: 0 };
    if (kind === "kernel") return { tick: 1, pattern: 0, skip: 0 };
    return { tick: 1, pattern: 0, start: 0 };
  }
  function transition(x, skip) {
    const g = skip && x === null ? 0 : 0.5;
    return [1 - g, g * (x ?? 0)];
  }
  const apply = ([r, b], z) => r * z + b;
  // left THEN right. This order matters even for scalar states.
  const join = ([r, b], [s, c]) => [s * r, s * b + c];
  function trace(tape, skip, start = 0) {
    const states = [start],
      steps = tape.map((x) => transition(x, skip));
    for (const step of steps) states.push(apply(step, states.at(-1)));
    return { steps, states };
  }
  function kernel(tape, skip) {
    const rates = tape.map((x) => transition(x, skip)[0]);
    const K = rates.map((_, i) =>
      rates.map((r, j) => (j > i ? 0 : (1 - r) * rates.slice(j + 1, i + 1).reduce((a, b) => a * b, 1)))
    );
    const parts = K.map((row) => row.map((v, j) => v * (tape[j] ?? 0)));
    const out = parts.map((row) => row.reduce((s, n) => s + n, 0));
    return { rates, K, parts, out };
  }
  // Each two-beat block can prepare BOTH local prefix transforms without
  // receiving its incoming state. All output prefixes need that state.
  function blocks(mode, start) {
    const original = trace(tapes[0], true, start);
    const pair = (letter, i) => {
      const steps = original.steps.slice(i, i + 2);
      return { letter, at: i, steps, local: [steps[0], join(...steps)] };
    };
    const chunks = [pair("L", 0), pair("R", 2)];
    if (mode === 2) chunks.reverse();
    const [left, right] = chunks;
    const boundary = apply(left.local[1], start),
      carry = mode === 1 ? 0 : boundary;
    const total = mode === 1 ? [0, right.local[1][1]] : join(left.local[1], right.local[1]);
    const values = chunks.flatMap(({ local }, i) => local.map((t) => apply(t, i ? carry : start)));
    return { chunks, boundary, carry, total, values, reference: original.states.slice(1) };
  }
  const color = (c) => (c === "fg" ? "currentColor" : "var(--ssm-" + c + ")");
  const text = (x, y, v, c = "fg", bold = false, side = "middle") =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    color(c) +
    '" font-weight="' +
    (bold ? 680 : 450) +
    '" text-anchor="' +
    side +
    '">' +
    v +
    "</text>";
  const box = (x, y, w, h, c, opacity = 0.11, border = false, r = 5) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    color(c) +
    '" fill-opacity="' +
    opacity +
    '"' +
    (border ? ' stroke="' + color(c) + '" stroke-width="1.6"' : "") +
    "/>";
  const line = (x, y, u, v, c = "edge", d = 1, dash = false) =>
    '<line x1="' +
    x +
    '" y1="' +
    y +
    '" x2="' +
    u +
    '" y2="' +
    v +
    '" stroke="' +
    color(c) +
    '" stroke-width="' +
    d +
    '"' +
    (dash ? ' stroke-dasharray="4 3"' : "") +
    "/>";
  function arrow(x, y, u, v, c = "main") {
    const rad = Math.atan2(v - y, u - x);
    const side = (k) => line(u, v, u - 6 * Math.cos(rad + k), v - 6 * Math.sin(rad + k), c, 1.8);
    return line(x, y, u, v, c, 1.8) + side(0.56) + side(-0.56);
  }
  const frac = (x) => (x > 0 && x < 1 && Number.isInteger(1 / x) ? "1/" + 1 / x : String(x));
  const pairLabel = ([r, b]) => "(" + frac(r) + ", " + frac(b) + ")";
  const beat = (x) => (x === null ? "·" : String(x));
  const stripe = (label, values, c, active = -1) =>
    '<div class="ssm-row ssm-' +
    c +
    '"><strong>' +
    label +
    "</strong><div>" +
    values.map((v, i) => "<span" + (active === i ? ' class="ssm-mark"' : "") + ">" + v + "</span>").join("") +
    "</div></div>";
  function view(height, marks, parts, note, spoken) {
    const label = spoken.join(". ");
    const art =
      '<svg role="img" aria-label="' +
      label +
      '" viewBox="0 0 272 ' +
      height +
      '">' +
      marks +
      "</svg>" +
      '<div class="ssm-data">' +
      parts +
      "</div>";
    return { art, note, spoken: label + ". " + note };
  }
  function tapeView(s, t) {
    const { tick: k, pattern, start } = s,
      values = tapes[pattern];
    const X = (i) => 31 + 54 * i,
      Y = (h) => 196 - 16 * h;
    const names = t(["每拍更新", "略过空拍"], ["Every beat", "Skip blanks"]);
    const curves = [trace(values, false, start), trace(values, true, start)];
    const spoken = [
      t("输入", "Input") + " " + values.map((x) => (x === null ? t("空", "blank") : x)).join(", "),
      "h₀ = " + start,
    ];
    let g = text(31, 24, "h₀", "fg", true) + text(31, 43, start);
    for (let i = 1; i <= 4; i++) {
      const active = i === k,
        c = active ? "main" : "fg";
      if (active) g += box(X(i) - 22, 57, 44, 150, "main", 0.06);
      g +=
        box(X(i) - 22, 4, 44, 48, c, active ? 0.12 : 0.045, active) +
        text(X(i), 22, "t" + i, c, active) +
        text(X(i), 43, beat(values[i - 1]), values[i - 1] === null ? "warm" : c, true);
    }
    for (const h of [0, 2, 4, 6, 8]) g += line(25, Y(h), 261, Y(h)) + text(10, Y(h) + 4, h);
    g += line(X(k), 59, X(k), 202, "main", 1.2, true);
    for (let i = 0; i <= 4; i++) g += text(X(i), 223, i, i === k ? "main" : "fg", i === k);
    g += text(10, 223, "t");
    let parts = "";
    curves.forEach(({ states, steps }, j) => {
      const c = j ? "good" : "main";
      for (let i = 1; i <= k; i++)
        g += line(X(i - 1), Y(states[i - 1]), X(i), Y(states[i]), c, j ? 2.4 : 3, j === 1);
      states.slice(0, k + 1).forEach((h, i) => {
        if (j)
          g +=
            '<circle cx="' +
            X(i) +
            '" cy="' +
            Y(h) +
            '" r="7.4" fill="none" stroke="' +
            color(c) +
            '" stroke-width="2.2"/>';
        else g += box(X(i) - 4, Y(h) - 4, 8, 8, c, 1, false, 1);
      });
      const [r, b] = steps[k - 1],
        h = states[k],
        eq = states[k - 1] + " × " + frac(r) + " + " + b + " = " + h;
      parts +=
        '<div class="ssm-meter ssm-' +
        c +
        '"><strong>' +
        (j ? "○ " : "■ ") +
        names[j] +
        "</strong><b>" +
        eq +
        "</b>" +
        '<div><i style="width:' +
        (100 * h) / 8 +
        '%"></i></div></div>';
      spoken.push(names[j] + " " + states.slice(0, k + 1).join(", "), eq);
    });
    const tip =
      values[k - 1] === null
        ? t(
            "这一拍没有新指令。方点把亮度减半，圆圈原样保留。",
            "No command arrived. The square halves its brightness. The ring holds its value."
          )
        : values[k - 1] === 0
          ? t(
              "收到 0 也是一条指令。两条线都将自己的上个值减半。",
              "A real 0 is a command. Each line halves its own previous value."
            )
          : t(
              "收到 " + values[k - 1] + "，各取旧亮度的一半，再加指令的一半。",
              "A command of " + values[k - 1] + " adds half its value to half the old brightness."
            );
    return view(235, g, parts, tip, spoken);
  }
  function kernelView(s, t) {
    const tape = tapes[s.pattern],
      { K, parts, out } = kernel(tape, s.skip);
    const j = s.tick - 1,
      x = (i) => 43 + 46 * i,
      y = (i) => 77 + 39 * i;
    let g = text(11, 20, "j") + text(11, 42, "x") + text(241, 42, "h", "good", true);
    g += box(x(j) - 21, 3, 42, 212, "main", 0.085, true);
    const spoken = [
      t("数值与空拍", "Values and blanks") +
        " " +
        tape.map((n) => (n === null ? t("空", "blank") : n)).join(", "),
    ];
    for (let i = 0; i < 4; i++) {
      g +=
        text(x(i), 20, i + 1, i === j ? "main" : "fg", true) +
        text(x(i), 42, beat(tape[i]), tape[i] === null ? "warm" : "fg", true) +
        text(11, y(i) + 4, i + 1) +
        box(218, y(i) - 16, 46, 32, "good", 0.09) +
        text(241, y(i) + 4, out[i], "good", true);
      K[i].forEach((v, col) => {
        const lag = i - col === 1,
          c = lag ? "warm" : "main";
        g +=
          box(x(col) - 19, y(i) - 16, 38, 32, i < col ? "fg" : c, i < col ? 0.028 : 0.035 + 0.36 * v, lag) +
          text(
            x(col),
            y(i) + 4,
            col > i ? "–" : frac(v),
            lag ? "warm" : col === j ? "main" : "fg",
            lag || col === j
          );
      });
      spoken.push("t = " + (i + 1) + ", K " + K[i].map(frac).join(", ") + ", h = " + out[i]);
    }
    g += line(5, 52, 266, 52) + line(210, 60, 210, 212);
    const active = K.map((row) => row[j]),
      contrib = parts.map((row) => row[j]),
      probe = active.map((v) => v * 8);
    const labels = t(
      ["第 " + s.tick + " 列的系数", "对原亮度的贡献", "只在此拍试送 8"],
      ["Weights in column " + s.tick, "Contribution to h", "Pulse of 8 here only"]
    );
    const values = [active.map(frac), contrib, probe];
    const details = values
      .map((row, i) => {
        spoken.push(labels[i] + " " + row.join(", "));
        return stripe(labels[i], row, ["main", "good", "warm"][i], j < 3 ? j + 1 : -1);
      })
      .join("");
    const tip =
      j === 3
        ? t(
            "最后一列只有当拍能响应，图中没有第 5 拍。",
            "The final column can reach only the current beat. Beat 5 lies outside this table."
          )
        : s.skip && tape[j] === null
          ? t(
              "这里是空拍，试送的 8 也会被拦下。整列都是 0。",
              "The blank marker blocks even a pulse of 8. This whole column is zero."
            )
          : t(
              "看橙框。过一拍，第 " + s.tick + " 拍的 8 还剩 " + probe[j + 1] + "。",
              "Check the orange outline. One beat later, " +
                probe[j + 1] +
                " remains from the 8 at beat " +
                s.tick +
                "."
            );
    return view(223, g, details, tip, spoken);
  }
  function scanView(s, t) {
    const { tick: k, mode, start } = s;
    const { chunks, boundary, carry, total, values, reference } = blocks(mode, start);
    const spoken = [
      t("左到右", "Left to right") + " " + chunks.map((c) => c.letter).join(", "),
      "h₀ = " + start,
    ];
    let g = "";
    const flag = mode ? "warm" : "good";
    const local = [],
      retained = [],
      actual = [];
    chunks.forEach(({ letter, at, steps, local: prefix }, i) => {
      const cx = i ? 206 : 66,
        c = letter === "L" ? "main" : "good",
        z = i ? carry : start;
      const win = k >= (i ? 4 : 3);
      steps.forEach((term, j) => {
        const x = cx + (j ? 31 : -31);
        const title = "T" + (at + j + 1);
        g += box(x - 29, 5, 58, 46, c, 0.09) + text(x, 22, title, c, true) + text(x, 42, pairLabel(term));
        spoken.push(title + " " + pairLabel(term));
        if (k >= 2) g += arrow(x, 53, cx + (j ? 10 : -10), 68, c);
        local.push(k >= 2 ? prefix[j][1] : "…");
        retained.push(win ? prefix[j][0] * z : "…");
        actual.push(win ? values[2 * i + j] : "…");
      });
      const block = letter + "   " + (k >= 2 ? pairLabel(prefix[1]) : "…");
      const incoming = k >= 3 ? z : "…",
        result = win ? values[i * 2 + 1] : "…";
      const input = t("传入 ", "In ") + incoming;
      g +=
        box(cx - 58, 72, 116, 32, c, 0.115, k === 2) +
        text(cx, 93, block, c, true) +
        text(cx, 123, input, i && mode === 1 ? "warm" : "fg") +
        box(cx - 57, 132, 114, 31, c, 0.075, win && k === (i ? 4 : 3)) +
        text(cx, 152, letter + "(" + incoming + ") = " + result, c, true);
      if (k >= 2) spoken.push(block);
      if (k >= 3) spoken.push(letter + " " + input + " → " + result);
      if (k >= 5) g += arrow(cx, 166, 136 + (i ? 49 : -49), 181, flag);
    });
    if (k >= 3) {
      if (mode === 1) g += text(136, 152, "×", "warm", true);
      else g += arrow(126, 148, 146, 148, flag);
    }
    const summary = k >= 5 ? pairLabel(total) : "…";
    const title = t("合成", "Combined") + "  " + summary;
    g += box(36, 186, 200, 32, flag, 0.09, k === 5) + text(136, 207, title, flag, true);
    const labels = t(
      ["各块从 0 开始", "加上传入状态的贡献", "按图中顺序读出"],
      ["Local, from 0", "Add the incoming part", "Read from left to right"]
    );
    const details = [local, retained, actual]
      .map((v, i) => {
        spoken.push(labels[i] + " " + v.join(", "));
        return stripe(labels[i], v, ["main", "good", flag][i], k >= 4 && i === 2 ? 3 : -1);
      })
      .join("");
    const tip = [
      t(
        "每张卡是 (r, b)，表示把传入值乘 r 再加 b。",
        "Each card (r, b) multiplies the incoming value by r and adds b."
      ),
      t(
        "两块各自合成。先假定各块都从 0 开始。",
        "Combine each block independently. First try zero as the input to each block."
      ),
      mode === 1
        ? t(
            "左块送出 " + boundary + "，右块却又从 0 开始。",
            "The first block sends " + boundary + ", but the next block starts over at 0."
          )
        : t(
            "把第一块的末值 " + boundary + " 交给第二块。",
            "Pass the first block’s final state, " + boundary + ", into the second block."
          ),
      mode === 2
        ? t(
            "现在右块是 L。第一拍保留一半，第二拍是空拍，仍保留一半。",
            "L is now second. It keeps half the input at its first beat. The blank leaves that half intact."
          )
        : t(
            "右块的两项分别加上传入值的一半和四分之一。",
            "The two entries on the right add half and a quarter of the incoming value, respectively."
          ),
      t(
        "原顺序逐拍算得 " + reference[3] + "。图中末值为 " + values[3] + "。",
        "The original order ends at " + reference[3] + ". This run ends at " + values[3] + "."
      ),
    ];
    if (k === 5) spoken.push(title);
    return view(226, g, details, tip[k - 1], spoken);
  }
  const render = (kind, s, t) => ({ tape: tapeView, kernel: kernelView, scan: scanView })[kind](s, t);
  function layout(kind, t) {
    const title = {
      tape: t("灯的亮度", "Lamp brightness"),
      kernel: t("追踪一个输入", "Follow one input"),
      scan: t("接上两段记忆", "Connect the blocks"),
    }[kind];
    const action = (op, value, label = value) =>
      '<button type="button" data-ssm-action="' + op + '" aria-label="' + label + '">' + value + "</button>";
    const options = (key, heading, entries) =>
      '<div class="ssm-opt" role="group" aria-label="' +
      heading +
      '"><b>' +
      heading +
      "</b><div>" +
      entries
        .map(
          ([n, v]) =>
            '<button type="button" data-ssm-key="' + key + '" data-ssm-value="' + n + '">' + v + "</button>"
        )
        .join("") +
      "</div></div>";
    const set =
      kind === "scan"
        ? options("mode", t("接法", "Connect"), [
            [0, t("传递", "Carry")],
            [1, t("丢弃", "Drop")],
            [2, t("调换", "Reverse")],
          ])
        : options(
            "pattern",
            t("指令", "Input"),
            tapes.map((row, i) => [i, row.map(beat).join(" ")])
          );
    const second =
      kind === "kernel"
        ? options("skip", t("规则", "Rule"), [
            [0, t("每拍更新", "Every beat")],
            [1, t("略过空拍", "Skip blanks")],
          ])
        : options("start", "h₀", [
            [0, "0"],
            [4, "4"],
          ]);
    const label = { tape: t("拍数", "Beat"), kernel: t("输入列", "Column"), scan: t("步骤", "Step") }[kind];
    return (
      '<div class="ssm-head"><strong>' +
      title +
      "</strong><div>" +
      action("play", "", t("播放", "Play")) +
      action("reset", t("复位", "Reset")) +
      "</div></div>" +
      '<div class="ssm-opts">' +
      set +
      second +
      '</div><div class="ssm-seek">' +
      action("prev", "←", t("上一步", "Back")) +
      "<label><span>" +
      label +
      ' <b></b></span><input type="range" min="1" max="' +
      end[kind] +
      '" step="1" aria-label="' +
      label +
      '"></label>' +
      action("next", "→", t("下一步", "Next")) +
      "</div>" +
      '<div class="ssm-art"></div><div class="ssm-note"></div><span class="ssm-live" role="status" aria-live="polite" aria-atomic="true"></span>'
    );
  }
  function mount(root) {
    const kind = root.dataset.ssm;
    if (!kinds.includes(kind)) return () => {};
    const t = (cn, en) => (document.documentElement.lang.startsWith("zh") ? cn : en);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind),
      playing = !reduced.matches && !globalThis.EasyMotion?.paused && root.dataset.autoplay !== "false";
    let visible = typeof IntersectionObserver === "undefined",
      timer,
      disposed = false;
    root.innerHTML = layout(kind, t);
    const $ = (sel) => root.querySelector(sel);
    const action = (key) => $('[data-ssm-action="' + key + '"]');
    const play = action("play"),
      slider = $("input");
    const choices = [...root.querySelectorAll("[data-ssm-key]")],
      fields = Object.keys(state);
    function paint(speak = false) {
      const v = render(kind, state, t),
        k = state.tick;
      choices.forEach((b) =>
        b.setAttribute("aria-pressed", String(state[b.dataset.ssmKey] === +b.dataset.ssmValue))
      );
      action("prev").setAttribute("aria-disabled", String(k === 1));
      action("next").setAttribute("aria-disabled", String(k === end[kind]));
      slider.value = k;
      const described = k + " / " + end[kind];
      slider.setAttribute("aria-valuetext", described);
      $(".ssm-seek b").textContent = described;
      $(".ssm-art").innerHTML = v.art;
      $(".ssm-note").textContent = v.note;
      if (speak) $(".ssm-live").textContent = described + ". " + v.spoken;
    }
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.setAttribute("aria-label", play.textContent);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      const delay = kind === "scan" ? 3600 : kind === "kernel" ? 3050 : 2600;
      timer = setTimeout(
        () => {
          if (disposed || !playing || !visible || document.hidden || !root.isConnected) return;
          state.tick = state.tick === end[kind] ? 1 : state.tick + 1;
          paint();
          sync();
        },
        delay + (state.tick === end[kind] ? 1300 : 0)
      );
    }
    function pause() {
      playing = false;
      sync();
    }
    function change(values) {
      pause();
      state = values;
      paint(true);
    }
    function seek(n) {
      change({ ...state, tick: Math.min(end[kind], Math.max(1, n)) });
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    action("reset").onclick = () => change(initial(kind));
    action("prev").onclick = () => seek(state.tick - 1);
    action("next").onclick = () => seek(state.tick + 1);
    slider.oninput = () => seek(+slider.value);
    slider.onpointerdown = pause;
    choices.forEach((b) => (b.onclick = () => change({ ...state, [b.dataset.ssmKey]: +b.dataset.ssmValue })));
    const focus = (e) => {
      if (e.target !== play && playing) pause();
    };
    root.addEventListener("focusin", focus);
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    const viewport =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          });
    viewport?.observe(root);
    paint();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map((k) => state[k]),
      valid: (v) =>
        v.length === fields.length &&
        v.every(Number.isSafeInteger) &&
        fields.every((k, i) =>
          k === "tick"
            ? v[i] >= 1 && v[i] <= end[kind]
            : choices.some((b) => b.dataset.ssmKey === k && +b.dataset.ssmValue === v[i])
        ),
      restore: (v) => change(Object.fromEntries(fields.map((key, i) => [key, v[i]]))),
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      viewport?.disconnect();
      root.removeEventListener("focusin", focus);
      reduced.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  if (typeof module !== "undefined") {
    module.exports = {
      tapes,
      kinds,
      initial,
      end,
      transition,
      apply,
      join,
      trace,
      kernel,
      blocks,
      render,
      layout,
      mount,
    };
    return;
  }
  let clean = [];
  function boot() {
    clean.forEach((dispose) => dispose());
    clean = [...document.querySelectorAll("[data-ssm]")].map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(boot);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
