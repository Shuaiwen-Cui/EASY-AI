(function dpoLesson() {
  "use strict";
  // Each outcome is a *complete* response to one fixed prompt.
  const refs = [
    [2, 1, 1],
    [1, 1, 2],
    [4, 1, 3],
  ];
  const policies = [
    [4, 1, 8],
    [4, 1, 2],
    [2, 1, 1],
  ];
  const rates = [0.5, 1, 2];
  const ratios = [4, 2];
  const stepSize = 2 * Math.log(2);
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const norm = (xs) => xs.map((x) => x / sum(xs));

  function score(weights, reference = refs[0], beta = 1) {
    const p = norm(weights),
      r = norm(reference);
    const u = Math.log(p[0] / r[0]),
      v = Math.log(p[1] / r[1]);
    const ratio = weights[0] / weights[1],
      base = reference[0] / reference[1];
    const change = ratio / base,
      margin = beta * (u - v);
    const q = 1 / (1 + Math.exp(-margin));
    const loss = Math.log1p(Math.exp(-margin));
    return { p, r, u, v, ratio, base, change, beta, margin, q, loss };
  }
  // z_A=ln 2, z_B=-t, z_C=m*t. The normalizer cancels in the paired
  // objective, but still matters when we sample a response.
  function trajectory(m, beta) {
    let t = 0;
    return Array.from({ length: 7 }, (_, k) => {
      const s = score([2, Math.exp(-t), Math.exp(m * t)], refs[0], beta);
      const grad = beta * (s.q - 1),
        delta = -stepSize * grad;
      const row = { ...s, k, m, t, grad, delta };
      t += delta;
      return row;
    });
  }

  // Cal-DPO Eq. 10, here only at beta=1. Vary w along a fixed A/B ratio.
  function calibrate(a, w) {
    const s = score([a, 1, w]);
    const errorA = s.u - 0.5,
      errorB = s.v + 0.5;
    const penalty = errorA ** 2 + errorB ** 2;
    return { ...s, a, w, errorA, errorB, penalty, cal: s.loss + penalty };
  }
  const optimum = (a) => Math.sqrt(8 * a) - a - 1;
  function weightsFor(a) {
    const grid = Array.from({ length: 32 }, (_, i) => (i + 1) / 4);
    if (!grid.includes(optimum(a))) grid.push(optimum(a));
    return grid.sort((x, y) => x - y);
  }
  function initial(kind) {
    return {
      frame: kind === "calibrate" ? weightsFor(4).indexOf(2) : 0,
      ref: 0,
      policy: 0,
      m: 2,
      beta: 1,
      ratio: 0,
    };
  }
  function last(kind, state) {
    return kind === "calibrate" ? weightsFor(ratios[state.ratio]).length - 1 : kind === "trajectory" ? 6 : 4;
  }

  const f = (n, d = 4) => String(Number(n.toFixed(d))).replace("-", "−");
  const pc = (p) => f(p * 100, 2) + "%";
  const ink = "ink",
    soft = "soft",
    purple = "a",
    amber = "b",
    teal = "c";
  const colors = [purple, amber, teal];
  const names = ["A", "B", "C"];
  const text = (x, y, label, tone = ink, align = "middle", bold = false) =>
    `<text x="${x}" y="${y}" text-anchor="${align}" class="dop-${tone}${bold ? " dop-bold" : ""}">${label}</text>`;
  const box = (x, y, w, h, c, r = 5, alpha = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="dop-${c}" fill="currentColor" opacity="${alpha}"/>`;
  const stroke = (path, c = soft, width = 1.5, dash = "") =>
    `<path d="${path}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" class="dop-${c}" ${dash ? 'stroke-dasharray="' + dash + '"' : ""}/>`;
  const line = (x, y, u, v, c, width, dash) => stroke(`M${x} ${y}L${u} ${v}`, c, width, dash);
  const dot = (x, y, c, r = 5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" class="dop-dot dop-${c}"/>`;
  const segments = (rows, X, Y, c, weight, dash) =>
    stroke(rows.map((p, i) => (i ? "L" : "M") + X(p) + " " + Y(p)).join(""), c, weight, dash);
  function figure(h, marks, stats, note, info) {
    const spoken = [info, ...stats.map(([label, value]) => label + " " + value), note].join(". ");
    return {
      svg: `<svg viewBox="0 0 340 ${h}" role="img" aria-label="${spoken}" xmlns="http://www.w3.org/2000/svg">${marks}</svg>`,
      stats,
      note,
      spoken,
    };
  }
  const probabilities = (p) => p.map((v, i) => names[i] + " " + pc(v)).join(", ");
  function oddsView(state, t) {
    const k = state.frame;
    const ref = refs[state.ref],
      current = policies[state.policy];
    const s = score(current, ref);
    function distribution(y, xs, p, title, show) {
      let g =
        text(10, y, title + (show ? " · " + xs.join(" / ") : ""), ink, "start", true) +
        text(330, y, "A/B = " + (show ? f(xs[0] / xs[1]) : "…"), ink, "end", true);
      let x = 10;
      if (!show) g += box(10, y + 9, 320, 25, soft);
      p.forEach((v, i) => {
        const w = v * 320,
          c = colors[i];
        if (show)
          g += box(x, y + 9, w, 25, c, 0) + text(x + w / 2, y + 27, names[i], "paper", "middle", true);
        g += text(59 + 111 * i, y + 53, names[i] + " " + (show ? pc(v) : "…"), c, "middle", true);
        x += w;
      });
      return g;
    }
    const labelR = t("参考", "Reference"),
      labelP = t("当前", "Current");
    let g =
      distribution(19, ref, s.r, labelR, true) +
      line(10, 82, 330, 82) +
      distribution(104, current, s.p, labelP, k >= 1);
    g +=
      box(10, 170, 320, 32, purple, 6, 0.1) +
      text(20, 191, t("比值倍数", "Ratio change"), ink, "start", true) +
      text(320, 191, k >= 2 ? `${s.ratio} ÷ ${s.base} = ${f(s.change)}` : "…", purple, "end", true);
    for (const [j, [value, label, show, c]] of [
      [s.p[0], t("生成 A", "Generate A"), k >= 1, purple],
      [s.q, t("偏好 A", "Prefer A"), k >= 3, teal],
    ].entries()) {
      const y = 222 + j * 32;
      g += text(10, y + 5, label, ink, "start", true) + box(112, y - 7, 137, 14, soft);
      if (show) g += box(112, y - 7, 137 * value, 14, c);
      g +=
        line(180.5, y - 11, 180.5, y + 11, ink, 1.4, "2 3") +
        text(330, y + 5, show ? pc(value) : "…", c, "end", true);
    }
    const notes = [
      t(
        "先看固定参考模型。上方三个数是相对份数，色带合计 100%。",
        "Start with the fixed reference. Three relative weights divide a band totaling 100%."
      ),
      t(
        "当前模型也把 100% 分给三个回答。先比较两条紫色 A 的长度。",
        "The current model also allocates 100% across three answers. Compare the purple A segments."
      ),
      t(
        "先在每行算 A 除以 B，再用当前比值除以参考比值。",
        "Divide A by B within each row. Divide the current ratio by the reference ratio."
      ),
      t(
        "虚线是 50%。上条是生成 A 的概率，下条是用这对回答预测人会偏好 A 的概率。",
        "Dashes mark 50%. The upper bar shows generation, the lower one predicts a human preference for A over B."
      ),
      t(
        "单对损失取下条概率的负自然对数。试着只改参考，观察上条是否移动。",
        "The pair loss is the negative natural log of the lower probability. Change just the reference and watch the upper bar."
      ),
    ];
    const expr = k === 4 ? `−ln(${f(s.change)} / ${f(1 + s.change)}) ≈ ${f(s.loss)}` : "L = −ln q";
    g += text(170, 293, expr, ink, "middle", true);
    return figure(
      306,
      g,
      [
        [t("生成 A", "Generate A"), k >= 1 ? pc(s.p[0]) : "…"],
        [t("偏好 q", "Preference q"), k >= 3 ? pc(s.q) : "…"],
        [t("损失 L", "Loss L"), k === 4 ? f(s.loss) : "…"],
      ],
      notes[k],
      labelR +
        " " +
        probabilities(s.r) +
        (k >= 1 ? ". " + labelP + " " + probabilities(s.p) : "") +
        (k >= 2 ? ". " + s.ratio + " ÷ " + s.base + " = " + s.change : "")
    );
  }
  function trajectoryView(state, t) {
    const k = state.frame,
      rows = trajectory(state.m, rates[state.beta]),
      s = rows[k];
    const X = (r) => 56 + 43 * r.k,
      Y = (p) => 151 - 114 * p,
      Z = (l) => 281 - 99 * l;
    let g = s.p
      .map((p, i) => text(58 + 112 * i, 20, names[i] + " " + pc(p), colors[i], "middle", true))
      .join("");
    for (const p of [0, 0.5, 1]) {
      g += text(49, Y(p) + 5, pc(p), "muted", "end") + line(56, Y(p), 314, Y(p));
    }
    for (const l of [0, 0.35, 0.7]) {
      g += text(49, Z(l) + 5, f(l), "muted", "end") + line(56, Z(l), 314, Z(l));
    }
    const cursor = X(s);
    g +=
      line(cursor, Y(1), cursor, Y(0), ink, 1.7, "3 4") + line(cursor, Z(0.7), cursor, Z(0), ink, 1.7, "3 4");
    const traces = [
      [teal, (r) => Y(r.p[2]), "2 5"],
      [amber, (r) => Y(r.p[1]), "7 5"],
      [purple, (r) => Y(r.p[0]), ""],
      [ink, (r) => Z(r.loss), ""],
    ];
    for (const [c, value, dash] of traces) {
      g += segments(rows, X, value, c, 2.5, dash);
      for (const r of rows) g += dot(X(r), value(r), c, r.k === k ? 5.5 : 2.6);
    }
    g +=
      text(10, 188, t("单对损失", "Pair loss"), ink, "start", true) +
      text(330, 188, "L = " + f(s.loss), ink, "end", true);
    for (const r of rows)
      g += text(X(r), 303, String(r.k), r.k === k ? purple : "muted", "middle", r.k === k);
    g += text(170, 327, t("已更新次数", "Completed updates"), ink, "middle", true);
    const note = t(
      `下一步会给 t 加 ${f(s.delta)}。把 m 改成 ${s.m === 2 ? 0 : 2}，看 C 怎样影响 A。下图的损失曲线保持不变。`,
      `The next update adds ${f(s.delta)} to t. Set m to ${s.m === 2 ? 0 : 2} and see how C affects A. The lower loss curve stays fixed.`
    );
    return figure(
      338,
      g,
      [
        ["t", f(s.t)],
        [t("偏好 q", "Preference q"), pc(s.q)],
        [t("损失 L", "Loss L"), f(s.loss)],
      ],
      note,
      t("更新 ", "Updates ") + k + ". m = " + s.m + ", β = " + s.beta + ". " + probabilities(s.p)
    );
  }

  function calibrationView(state, t) {
    const a = ratios[state.ratio],
      w = weightsFor(a)[state.frame];
    const s = calibrate(a, w),
      best = calibrate(a, optimum(a));
    const X = (x) => 47 + (267 * (x - 0.25)) / 7.75,
      top = a === 4 ? 2 : 3.5;
    const Y = (y) => 283 - (110 * y) / top;
    const M = (z) => 16 + (308 * (z + 1.4)) / 2.15;
    const curve = Array.from({ length: 125 }, (_, i) => calibrate(a, 0.25 + i / 16));
    let g = "";
    for (const [i, [name, value, target, c]] of [
      ["A · u", s.u, 0.5, purple],
      ["B · v", s.v, -0.5, amber],
    ].entries()) {
      const y = 42 + 54 * i;
      g +=
        text(10, y - 21, name + " = " + f(value), c, "start", true) +
        text(330, y - 21, t("目标 ", "Target ") + (target > 0 ? "+" : "") + f(target), ink, "end") +
        line(16, y, 324, y, soft, 5) +
        line(M(value), y, M(target), y, c, 5) +
        line(M(0), y - 8, M(0), y + 8, "muted", 1.5, "2 3") +
        dot(M(value), y, c, 6) +
        line(M(target), y - 10, M(target), y + 10, ink, 2.4);
    }
    g +=
      text(170, 130, t("平方误差和", "Squared errors") + " = " + f(s.penalty), ink, "middle", true) +
      text(11, 157, "DPO " + f(s.loss), purple, "start", true) +
      text(329, 157, "Cal-DPO " + f(s.cal), teal, "end", true);
    for (const v of [0, top / 2, top])
      g += text(40, Y(v) + 5, f(v), "muted", "end") + line(47, Y(v), 314, Y(v));
    for (const v of [2, 4, 6, 8])
      g += text(X(v), 304, String(v), "muted") + line(X(v), 283, X(v), 288, "muted");
    g +=
      line(X(w), 170, X(w), 283, ink, 1.6, "3 4") +
      line(47, Y(s.loss), 314, Y(s.loss), purple, 2.4, "6 4") +
      segments(
        curve,
        (r) => X(r.w),
        (r) => Y(r.cal),
        teal,
        2.8
      ) +
      dot(X(w), Y(s.cal), teal, 5);
    g += text(170, 329, t("C 的份数 w", "Weight of C, w") + " = " + f(w), ink, "middle", true);
    const note = t(
      `固定 A/B = ${a}。两条短线表示各自离目标多远。此处比这条曲线的最低损失 ${f(best.cal)} 高 ${f(s.cal - best.cal)}。`,
      `Hold A/B at ${a}. The colored segments measure distances to the targets. This Cal-DPO loss is ${f(s.cal - best.cal)} above the curve minimum of ${f(best.cal)}.`
    );
    return figure(
      341,
      g,
      [
        [t("生成 A", "Generate A"), pc(s.p[0])],
        ["DPO", f(s.loss)],
        ["Cal-DPO", f(s.cal)],
      ],
      note,
      `w = ${f(w)}. ${probabilities(s.p)}. u = ${f(s.u)}, v = ${f(s.v)}. ` +
        t("平方误差和 ", "Sum of squared errors ") +
        f(s.penalty)
    );
  }

  function draw(kind, state, zh) {
    const t = (cn, en) => (zh ? cn : en);
    return { odds: oddsView, trajectory: trajectoryView, calibrate: calibrationView }[kind](state, t);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      score,
      trajectory,
      calibrate,
      optimum,
      weightsFor,
      initial,
      last,
      draw,
      refs,
      policies,
      rates,
      ratios,
      stepSize,
    };
  }
  if (typeof document === "undefined") return;
  function mount(root) {
    const kind = root.dataset.dpo;
    const first = kind === "odds",
      second = kind === "trajectory",
      third = kind === "calibrate";
    if (!first && !second && !third) return;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const titles = {
      odds: t("生成 A 与偏好 A", "Generating A and preferring A"),
      trajectory: t("跟踪六次更新", "Track six updates"),
      calibrate: t("同一比值下的两种损失", "Two losses at a fixed ratio"),
    };
    const phases = t(
      ["读参考", "读当前", "比变化", "算偏好", "算损失"],
      ["Reference", "Current", "Compare", "Preference", "Loss"]
    );
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initial(kind),
      playing = !media.matches && !globalThis.EasyMotion?.paused;
    let visible = false,
      timer,
      disposed = false;
    const button = (op, label) => `<button type="button" data-dop="${op}">${label}</button>`;
    function menu(key, name, labels) {
      return `<div class="dop-setting" role="group" aria-label="${name}">
        <span>${name}</span><div style="--dop-n:${labels.length}">${labels.map((label, i) => button(key + i, label)).join("")}</div>
        </div>`;
    }
    const settings = first
      ? menu(
          "ref",
          t("参考份数 A / B / C", "Reference weights A / B / C"),
          refs.map((x) => x.join(" / "))
        ) +
        menu(
          "policy",
          t("当前份数 A / B / C", "Current weights A / B / C"),
          policies.map((x) => x.join(" / "))
        )
      : second
        ? menu("m", t("C 的系数 m", "C coefficient m"), [0, 1, 2]) +
          menu("beta", t("损失系数 β", "Loss scale β"), rates) +
          button("first", t("停在第 1 次更新", "Show the first update"))
        : menu("ratio", t("固定 A/B", "Fixed A/B"), ratios) +
          menu("jump", t("C 的份数 w", "Weight of C, w"), [2, 4, 8, t("最低点", "Min")]);
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", titles[kind]);
    root.innerHTML = `<div class="dop-tools">${button("play", "")}${button("back", t("上一步", "Back"))}${button("next", t("下一步", "Next"))}${button("reset", t("复位", "Reset"))}</div>
      <div class="dop-rail"><input type="range" min="0" step="1" aria-label="${first ? t("步骤", "Step") : second ? t("更新次数", "Update count") : t("C 的份数", "Weight of C")}"><b></b></div>
      <div class="dop-settings">${settings}</div>
      <div class="dop-plot"></div>
      <div class="dop-stats"></div><div class="dop-note"></div>
      <div class="dop-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const one = (selector) => root.querySelector(selector);
    const btn = (op) => one(`[data-dop="${op}"]`),
      play = btn("play"),
      slider = one("input");
    function pressed(key, count, which) {
      for (let i = 0; i < count; i++) btn(key + i).setAttribute("aria-pressed", String(i === which));
    }
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      if (!visible || !playing || document.hidden || !root.isConnected) return;
      const final = state.frame === last(kind, state);
      const value = third ? weightsFor(ratios[state.ratio])[state.frame] : null;
      const hold = third && [2, 4, optimum(ratios[state.ratio])].includes(value);
      const delay = final
        ? 4600
        : first
          ? 3150
          : second
            ? state.frame === 1
              ? 4600
              : 2550
            : hold
              ? 2250
              : 665;
      timer = setTimeout(() => {
        advance(1);
        render();
      }, delay);
    }
    function render(manual = false) {
      if (manual) playing = false;
      const k = state.frame,
        shown = draw(kind, state, zh);
      let heading;
      if (first) {
        pressed("ref", refs.length, state.ref);
        pressed("policy", policies.length, state.policy);
        heading = k + 1 + "/5 · " + phases[k];
      } else if (second) {
        pressed("m", 3, state.m);
        pressed("beta", rates.length, state.beta);
        heading = t("更新 ", "Update ") + k + " / 6";
      } else {
        const a = ratios[state.ratio];
        const value = weightsFor(a)[k];
        pressed("ratio", ratios.length, state.ratio);
        pressed("jump", 4, [2, 4, 8, optimum(a)].indexOf(value));
        heading = "w = " + f(value);
      }
      slider.max = last(kind, state);
      slider.value = k;
      slider.setAttribute("aria-valuetext", heading);
      one(".dop-rail b").textContent = heading;
      one(".dop-plot").innerHTML = shown.svg;
      one(".dop-stats").innerHTML = shown.stats
        .map(([title, n]) => `<div>${title}<b>${n}</b></div>`)
        .join("");
      one(".dop-note").textContent = shown.note;
      if (manual) one(".dop-live").textContent = heading + ". " + shown.spoken;
      sync();
    }
    function advance(delta) {
      const n = last(kind, state) + 1;
      state.frame = (state.frame + delta + n) % n;
    }
    play.onclick = () => {
      playing = !playing;
      if (playing && state.frame === last(kind, state)) state.frame = 0;
      render(!playing);
    };
    btn("back").onclick = () => {
      advance(-1);
      render(true);
    };
    btn("next").onclick = () => {
      advance(1);
      render(true);
    };
    btn("reset").onclick = () => {
      state = initial(kind);
      render(true);
    };
    slider.onpointerdown = () => {
      playing = false;
      sync();
    };
    slider.oninput = () => {
      state.frame = Number(slider.value);
      render(true);
    };
    function bind(key, n, apply) {
      for (let i = 0; i < n; i++)
        btn(key + i).onclick = () => {
          apply(i);
          render(true);
        };
    }
    if (first) {
      bind("ref", refs.length, (i) => {
        state.ref = i;
        state.frame = 4;
      });
      bind("policy", policies.length, (i) => {
        state.policy = i;
        state.frame = 4;
      });
    } else if (second) {
      bind("m", 3, (i) => (state.m = i));
      bind("beta", rates.length, (i) => (state.beta = i));
      btn("first").onclick = () => {
        state.frame = 1;
        render(true);
      };
    } else {
      bind("ratio", ratios.length, (i) => {
        const old = ratios[state.ratio],
          value = weightsFor(old)[state.frame],
          a = ratios[i];
        state.ratio = i;
        state.frame = weightsFor(a).indexOf(value === optimum(old) ? optimum(a) : value);
      });
      bind("jump", 4, (i) => {
        const a = ratios[state.ratio];
        state.frame = weightsFor(a).indexOf([2, 4, 8, optimum(a)][i]);
      });
    }
    const change = () => {
      if (media.matches) {
        playing = false;
        sync();
      }
    };
    const focus = (event) => {
      if (event.target !== play && playing) {
        playing = false;
        sync();
      }
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    root.addEventListener("focusin", focus);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", change);
    render();
    const fields = first ? ["frame", "ref", "policy"] : second ? ["frame", "m", "beta"] : ["frame", "ratio"];
    const limits = {ref: refs.length, policy: policies.length, m: 3, beta: rates.length, ratio: ratios.length};
    const unpack = values => Object.fromEntries(fields.map((key,i) => [key,values[i]]));
    globalThis.EasyScenes?.register(root, {
      read: () => fields.map(key => state[key]),
      valid: values => fields.slice(1).every((key,i) => values[i+1] >= 0 && values[i+1] < limits[key])
        && values[0] >= 0 && values[0] <= last(kind,unpack(values)),
      restore: values => { Object.assign(state,unpack(values)); render(true); },
    });
    observer.observe(root);
    return () => {
      disposed = true;
      clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener("focusin", focus);
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", change);
    };
  }
  let cleanups = [];
  function initialize() {
    cleanups.forEach((clean) => clean());
    cleanups = Array.from(document.querySelectorAll("[data-dpo]"), mount).filter(Boolean);
  }
  if (typeof document$ !== "undefined") document$.subscribe(initialize);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
