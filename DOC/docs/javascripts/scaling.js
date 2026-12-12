// The first scene is a two-letter example. The next two evaluate published fits.
// N and D enter the fitted power laws as raw counts, never as billions.
(() => {
  const fmt = (x, d = 3) => String(Number(x.toFixed(d)));
  const percentage = (x) => fmt(100 * x, 4) + "%";
  const note = (title, body) => `<div class="scl-note"><strong>${title}</strong><span>${body}</span></div>`;
  const say = (...s) => s.filter(Boolean).join(". ").replace(/([.。？?])\. /g, "$1 ");
  const key = (label, value) => `<div><span>${label}</span><b>${value}</b></div>`;
  const reference = "ABA";
  const draws = [0.25, 0.45, 0.35];

  // P(A | prefix) in tenths. The other letter B takes the remaining mass.
  function tenths(prefix, model) {
    if (prefix === "") return model === 2 ? 6 : 4;
    if (prefix === "A") return model === 2 ? 4 : 1;
    if (prefix === "AB") return 8;
    if (prefix === "B") return model === 1 ? 9 : 1;
    if (prefix === "BB") return 8;
    if (prefix === "BA") return 2;
    return 5;
  }

  function trace(model, sampled, steps = 3) {
    let out = "", product = 1, total = 0, matches = 0;
    const rows = [];
    for (let i = 0; i < steps; i++) {
      const gold = reference.slice(0, i);
      const a = tenths(gold, model);
      const next = reference[i];
      const p = (next === "A" ? a : 10 - a) / 10;
      const loss = -Math.log(p);
      const live = tenths(out, model);
      const choice = sampled ? (draws[i] < live / 10 ? "A" : "B") : (live >= 5 ? "A" : "B");
      rows.push({ gold, a, next, p, loss, prefix: out, live, choice, draw: draws[i] });
      out += choice;
      product *= p;
      total += loss;
      if (next === choice) matches++;
    }
    return { rows, product, mean: total / steps, matches, out };
  }

  function tokensFrame([step, model, sampled], t) {
    const { rows, mean, product, matches, out } = trace(model, sampled, step);
    const r = rows[step - 1], gold = reference.slice(0, step);
    const used = rows.map((x) => x.p).join(" × ") + (step > 1 ? " = " + fmt(product) : "");
    const rule = sampled ? t("按概率抽", "Sample") : t("取最高", "Greedy");
    const set = t("按原文算损失", "Score the text");
    const build = t("自己续写", "Continue freely");
    const share = (a) => "A " + a * 10 + "% · B " + (10 - a) * 10 + "%";
    const lane = (teacher) => {
      const prefix = teacher ? r.gold : r.prefix;
      const a = teacher ? r.a : r.live;
      const token = teacher ? r.next : r.choice;
      const text = teacher ? reference : out;
      const strip = [...reference].map((letter, i) => {
        const state = i >= step ? "next" : text[i] === letter ? "ok" : "miss";
        const badge = !teacher && i < step ? (text[i] === letter ? "✓" : "×") : "";
        return `<b class="scl-${state}${i + 1 === step ? " scl-focus" : ""}">${text[i] || "·"}${badge}</b>`;
      }).join("");
      const marker = sampled && !teacher ? `<i style="left:${percentage(r.draw)}"></i>` : "";
      const reason = teacher ? t("原文", "Text") : sampled ? String(r.draw) : rule;
      return `<div class="scl-lane">
        <b>${teacher ? set : build}</b><div class="scl-letters">${strip}</div>
        <div class="scl-prefix">${t("读入", "Read")} <b>${prefix || "∅"}</b></div>
        <div class="scl-probs" aria-hidden="true"><span style="width:${a * 10}%"></span>${marker}</div>
        <span class="scl-shares">${share(a)}</span>
        <b class="scl-choice">${reason} → ${token}</b></div>`;
    };
    const path = t("原文开头 ", "Text prefix ") + gold;
    const score = t("平均损失", "Mean loss");
    const hit = t("同位相同", "Matches");
    const matched = matches + " / " + step;
    const comment = step === 1
      ? r.choice !== r.next
        ? t("第一位写成了 B。下一步，左边会读 A，右边会读 B。", "The first choice was B. Next, the left side reads A and the right side reads B.")
        : t("两边都以 A 开头。下一步会读到同一个前缀。", "Both start with A. The next step uses the same prefix.")
      : step === 2
        ? r.gold !== r.prefix
          ? t("右边看到了 B。切换模型 1 和 2，观察哪边的概率会变。",
              "The right side read B. Switch between models 1 and 2. Which probabilities change?")
          : t("两边都读 A。左边给原文里的 B 打分，右边自己选一个字母。",
              "Both read A. The left scores the reference B. The right chooses a letter.")
        : sampled
          ? t("这三张签恰好写出原文。换成取最高，检验同一个模型。", "These draws reproduce the text. Try greedy decoding with the same model.")
          : t("保持取最高，换三个模型。左边的概率连乘相同，右边的字母会变。",
              "Keep greedy decoding and try all three models. The reference products match. The generated letters change.");
    const title = t("本位损失 ", "Token loss ") + "−ln " + r.p + " ≈ " + r.loss.toFixed(3);
    return {
      html: `<div class="scl-lanes">${lane(true)}${lane(false)}</div>
        <div class="scl-product"><span>${path}</span><b>${used}</b></div>
        <div class="scl-stats">${key(score, mean.toFixed(3))}${key(hit, matched)}</div>
        ${note(title, comment)}`,
      status: say(set, r.gold || "∅", share(r.a), path, used, score + " " + mean.toFixed(3),
        build, r.prefix || "∅", share(r.live), sampled ? r.draw : rule, out, hit + " " + matched, title, comment),
    };
  }

  // Printed eq. (10), then eqs. (4) and (3) of the replication, respectively.
  const fits = [
    { e: 1.69, a: 406.4, b: 410.7, alpha: 0.34, beta: 0.28 },
    { e: 1.6934, a: 406.4, b: 410.7, alpha: 0.3392, beta: 0.2849 },
    { e: 1.8172, a: 482.01, b: 2085.43, alpha: 0.3478, beta: 0.3658 },
  ];
  const billion = 1e9;
  function fit(index, n, d) {
    const { e, a, b, alpha, beta } = fits[index];
    const x = a / (n * billion) ** alpha;
    const y = b / (d * billion) ** beta;
    return { e, x, y, loss: e + x + y, save: alpha * x, pay: beta * y };
  }
  function optimum(index, product) {
    const { a, b, alpha, beta } = fits[index];
    const logN = (Math.log(alpha * a / (beta * b)) + beta * Math.log(product * 1e18)) / (alpha + beta);
    const n = Math.exp(logN) / billion, d = product / n;
    return { n, d, ...fit(index, n, d) };
  }
  function budget(step, level, index) {
    const scale = 2 ** level, product = 20 * scale ** 2;
    const best = optimum(index, product);
    const n = [scale / 4, scale / 2, best.n, scale, scale * 2, scale * 4][step - 1];
    const d = product / n;
    const stats = fit(index, n, d);
    return { scale, product, best, n, d, ...stats, excess: Math.max(0, stats.loss - best.loss) };
  }

  // Both plots use the same geometry. Axis labels remain outside the plotting box.
  const left = 45, right = 256, top = 11, bottom = 112;
  const fixed = (x) => fmt(x, 4);
  const px = (u) => left + (right - left) * u;
  const py = (v) => bottom - (bottom - top) * v;
  const path = (d, cls) => `<path class="scl-${cls}" d="${d}"/>`;
  const line = (a, b, c, d, cls) => path(`M${fixed(a)} ${fixed(b)}L${fixed(c)} ${fixed(d)}`, cls);
  function dot(x, y, cls) {
    return `<circle class="scl-dot scl-${cls}" cx="${fixed(x)}" cy="${fixed(y)}" r="4.3"/>`;
  }
  const label = (x, y, text, align) =>
    `<text x="${fixed(x)}" y="${y}" text-anchor="${align}">${text}</text>`;
  function chart(xticks, yticks, content, alt) {
    const horizontal = yticks.map((s, i) => line(left, py(i / 2), right, py(i / 2), "grid") +
      label(left - 7, py(i / 2) + 4.5, s, "end")).join("");
    const vertical = xticks.map((s, i) => line(px(i / 4), bottom, px(i / 4), top, "grid") +
      label(px(i / 4), 141, s, "middle")).join("");
    return `<svg class="scl-chart" role="img" aria-label="${alt}" viewBox="0 0 278 148">
        ${horizontal}${vertical}${content}</svg>`;
  }
  const lowerMark = (x) => path(`M${fixed(x)} 118l5 7h-10Z`, "pin");

  function fitChart(r, index, alt) {
    const tx = (n) => px((Math.log2(n / r.scale) + 2) / 4);
    const ty = (delta) => py(delta / 0.14);
    const pts = Array.from({ length: 97 }, (_, i) => {
      const n = r.scale * 2 ** (i / 24 - 2);
      const v = fit(index, n, r.product / n).loss - r.best.loss;
      return (i ? "L" : "M") + fixed(tx(n)) + " " + fixed(ty(v));
    }).join("");
    const marker = tx(r.n), y = ty(r.excess);
    const data = path(pts + `L${right} ${bottom}H${left}Z`, "fill") +
      path(pts, "curve") + line(marker, top, marker, bottom, "cursor") +
      lowerMark(tx(r.best.n)) + dot(marker, y, "focus-point");
    const ticks = [0.25, 0.5, 1, 2, 4].map((x) => x * r.scale);
    return chart(ticks, [0, 0.07, 0.14], data, alt);
  }

  function budgetFrame([step, level, index], t) {
    const r = budget(step, level, index);
    const { n, d, best, product, x, y, e, loss, pay, save, excess } = r;
    const head = t("训练计算量", "Training work") + " · " + (product * 6) + " × 10¹⁸ FLOPs";
    const title = t("参数量翻倍走一大格", "Each tick doubles model size");
    const axis = t("纵轴 · 比最低点多出的损失", "Vertical · loss above minimum");
    const xlabel = t("横轴 · 参数量 N（十亿）", "Horizontal · parameters N (billions)");
    const mark = t("▲ 谷底", "▲ Minimum") + " · N " + fmt(best.n, 4) + " B · D " + fmt(best.d, 3) + " B";
    const names = [t("常数 E", "Floor E"), t("模型项 X", "Model X"), t("数据项 Y", "Data Y")];
    const pieces = [e, x, y].map((v, i) => key(names[i], v.toFixed(4))).join("");
    const change = t("损失 ", "Loss ") + loss.toFixed(5) + " · Δ " + excess.toFixed(5);
    const edge = step === 3
      ? t("两边刚好抵消", "The two effects balance")
      : save > pay ? t("增加参数能降低损失", "More parameters help here")
        : t("增加参数会抬高损失", "More parameters hurt here");
    const detail = step === 3
      ? t("这里相等的是两项的变化率。切换拟合，看谷底移到哪里。", "The rates of change match here. Change the fit and watch the minimum move.")
      : t("预算不变。把 N 稍微调大，比较模型项的下降和数据项的上升。", "Hold the budget fixed. For a small rise in N, compare the fall in X with the rise in Y.");
    const rateRow = (caption, val, cls) => `<div class="scl-rate"><b>${caption}</b><span><i class="scl-${cls}" style="width:${percentage(val / 0.25)}"></i></span><b>${val.toFixed(4)}</b></div>`;
    const rates = rateRow("αX ↓", save, "model") + rateRow("βY ↑", pay, "data");
    const pair = "N " + fmt(n, 4) + " B · D " + fmt(d, 3) + " B";
    const alt = say(title, axis, xlabel, mark, pair, change);
    return {
      html: `<div class="scl-heading">${head}</div><div class="scl-pair">${pair}</div>
        <div class="scl-panel">
          <div><div class="scl-heading">${axis}</div>${fitChart(r, index, alt)}
          <div class="scl-heading">${xlabel}</div><div class="scl-opt">${mark}</div></div>
          <div class="scl-box">
            <div class="scl-stats scl-three">${pieces}</div><div class="scl-total">${change}</div>
            <div class="scl-heading">${t("稍增 N · 两项变化率", "Raise N slightly · rates of change")}</div>${rates}
          </div>
        </div>${note(edge, detail)}`,
      status: say(head, alt, "E " + e, "X " + x.toFixed(4), "Y " + y.toFixed(4),
        "αX " + save.toFixed(4), "βY " + pay.toFixed(4), edge, detail),
    };
  }

  // Use the replication's refit throughout. Anchor the target without rounding it.
  function needed(index, n, target) {
    const { b, beta } = fits[index];
    const { e, x } = fit(index, n, 1);
    const margin = target - e - x;
    return margin <= 0 ? null : (b / margin) ** (1 / beta) / billion;
  }
  function inference(millions, challenger, length) {
    const n = [0.75, 0.5, 0.125][challenger];
    const positions = [1000, 2000][length];
    const u = millions * positions / 1000;
    const goal = fit(2, 1, 20).loss;
    const { e, x } = fit(2, n, 1);
    const d = needed(2, n, goal);
    function bill(size, tokens) {
      const train = 6 * size * tokens, serve = 2 * size * u;
      return { n: size, d: tokens, train, serve, total: train + serve };
    }
    const big = bill(1, 20), small = d === null ? null : bill(n, d);
    const crossing = small && (small.train - big.train) / (2 * (1 - n));
    const count = small && crossing * 1000 / positions;
    return { millions, positions, n, d, u, goal, floor: e + x, big, small, crossing, count };
  }

  function inferChart(r, alt) {
    const x = (m) => px(m / 48), y = (cost) => py((cost - 100) / 220);
    const segment = (bill, cls) => {
      const end = bill.train + 2 * bill.n * 48 * r.positions / 1000;
      return line(left, y(bill.train), right, y(end), cls) + dot(x(r.millions), y(bill.total), cls);
    };
    let data = line(x(r.millions), top, x(r.millions), bottom, "cursor") + segment(r.big, "base");
    if (r.small) data += segment(r.small, "other") + lowerMark(x(r.count));
    return chart([0, 12, 24, 36, 48], [100, 210, 320], data, alt);
  }

  function inferenceFrame([millions, challenger, length], t) {
    const r = inference(millions, challenger, length);
    const { big, small, n, goal, floor, positions, u } = r;
    const target = t("目标损失 ", "Target loss ") + goal.toFixed(5);
    const work = t(`${millions} 百万次 × ${positions} = ${u} B 位置`, `${millions} M × ${positions} = ${u} B positions`);
    const axis = t("总计算量 · 10¹⁸ FLOPs", "Total work · 10¹⁸ FLOPs");
    const horizontal = t("使用次数（百万）", "Requests (millions)");
    const pin = small ? t(`▲ 相交于约 ${fmt(r.count, 2)} 百万次`, `▲ Break-even at ${fmt(r.count, 2)} M requests`)
      : t("小模型无法达到目标", "Small model cannot reach target");
    const number = (bill) => fmt(bill.train, 2) + " + " + fmt(bill.serve, 2) + " = " + fmt(bill.total, 2);
    const card = (plan, cls) => {
      const label = `N ${plan.n} B · D ${fmt(plan.d, 3)} B`;
      const pieces = `<div class="scl-expense">
        <i class="scl-train" style="width:${percentage(plan.train / 320)}"></i>
        <i class="scl-serve" style="width:${percentage(plan.serve / 320)}"></i></div>`;
      return `<div class="scl-bill scl-${cls}"><b>${label}</b>${pieces}<span>${number(plan)}</span></div>`;
    };
    const minimum = t("损失下界 ", "Loss floor ") + floor.toFixed(5);
    const missing = `<div class="scl-bill scl-other"><b>N ${n} B</b>
      <span>${minimum} &gt; ${goal.toFixed(5)}</span></div>`;
    const diff = small ? small.total - big.total : 0;
    const verdict = !small ? t("加再多词元也不够", "More tokens cannot close this gap")
      : (diff > 0 ? t("小模型多花 ", "Small model costs ") : t("小模型节省 ", "Small model saves ")) +
        fmt(Math.abs(diff), 2) + (diff > 0 ? t(" 个单位", " more units") : t(" 个单位", " units"));
    const detail = !small
      ? t("在这条拟合曲线上，仅常数和模型项之和就高过目标。没有可画的小模型成本线。",
        "Under this fit the floor plus the model term already exceeds the target. No cost line exists for the smaller model.")
      : t(`小模型训练多花 ${fmt(small.train - big.train, 2)}。每多处理 1 B 个位置，省 ${fmt(2 * (1 - n))}。`,
        `The smaller model costs ${fmt(small.train - big.train, 2)} extra to train. Each additional 1 B positions saves ${fmt(2 * (1 - n))}.`);
    const legend = t("实色训练 + 斜纹推理", "Solid training + striped inference");
    const alt = say(axis, horizontal, work, pin, "1 B " + number(big), n + " B " + (small ? number(small) : minimum));
    return {
      html: `<div class="scl-heading">${target}</div><div class="scl-pair">${work}</div>
       <div class="scl-panel"><div><div class="scl-heading">${axis}</div>${inferChart(r, alt)}
         <div class="scl-heading">${horizontal}</div><div class="scl-opt">${pin}</div></div>
       <div class="scl-box"><div class="scl-heading">${legend}</div>
         ${card(big, "base")}${small ? card(small, "other") : missing}
       </div></div>${note(verdict, detail)}`,
      status: say(target, alt, small ? "D " + fmt(small.d, 3) + " B" : "", verdict, detail),
    };
  }

  const start = { tokens: [1, 0, 0], budget: [1, 0, 2], inference: [0, 1, 0] };
  const initial = (kind) => start[kind].slice();
  const from = (kind) => kind === "inference" ? 0 : 1;
  const last = (kind) => ({ tokens: 3, budget: 6, inference: 48 })[kind];
  const stride = (kind) => kind === "inference" ? 4 : 1;
  function valid(kind, values) {
    if (!Object.hasOwn(start, kind) || !Array.isArray(values) || values.length !== 3) return false;
    const [x, a, b] = values;
    return [x, a, b].every(Number.isSafeInteger) && x >= from(kind) && x <= last(kind) &&
      (x - from(kind)) % stride(kind) === 0 && a >= 0 && a <= 2 && b >= 0 && b <= (kind === "budget" ? 2 : 1);
  }
  function frame(kind, values, zh = true) {
    return { tokens: tokensFrame, budget: budgetFrame, inference: inferenceFrame }[kind](values, (a, b) => zh ? a : b);
  }
  function config(kind, t) {
    return {
      tokens: [
        t("同一句 ABA", "The same text ABA"),
        [t("模型", "Model"), [1, 2, 3]],
        [t("续写方式", "Decoding"), t(["取最高", "按概率抽"], ["Greedy", "Sample"])],
      ],
      budget: [
        t("固定训练预算", "Fixed training budget"),
        [t("算力预算", "Compute budget"), ["1×", "4×", "16×"]],
        [t("拟合系数", "Fit"), t(["印刷值", "更多位", "复估"], ["Print", "Extra digits", "Refit"])],
      ],
      inference: [
        t("训练加使用", "Train and serve"),
        [t("小模型参数量", "Smaller model"), ["0.75 B", "0.5 B", "0.125 B"]],
        [t("每次处理位置数", "Positions per request"), [1000, 2000]],
      ],
    }[kind];
  }
  if (typeof module !== "undefined") module.exports = {
    trace, tenths, fit, optimum, budget, needed, inference, initial, from, last, stride, valid, frame,
  };
  if (typeof document === "undefined") return;

  function mount(root) {
    const kind = root.dataset.scaling;
    if (!Object.hasOwn(start, kind)) return;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (a, b) => zh ? a : b;
    const [title, ...fields] = config(kind, t);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const first = from(kind);
    let playing = !media.matches && !globalThis.EasyMotion?.paused;
    let state = initial(kind), visible = false, disposed = false, timer, observer;
    const name = kind === "inference" ? t("使用次数", "Requests") : t("步骤", "Step");
    const button = (key, text) => `<button type="button" data-scl="${key}">${text}</button>`;
    const settings = fields.map(([label, choices], i) =>
      `<div class="scl-setting" role="group" aria-label="${label}"><span>${label}</span>
       <div style="--scl-count:${choices.length}">${choices.map((value, j) => button(i + "-" + j, value)).join("")}</div></div>`
    ).join("");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", title);
    root.innerHTML = `<div class="scl-head"><strong>${title}</strong><div>${button("play", "")}${button("reset", t("复位", "Reset"))}</div></div>
      <div class="scl-settings">${settings}</div>
      <div class="scl-scene"></div>
      <div class="scl-steps">${button("back", "−")}<label><span></span>
      <input type="range" min="${first}" step="${stride(kind)}" aria-label="${name}"></label>${button("next", "+")}</div>
      <div class="scl-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const q = (key) => root.querySelector(key);
    const btn = (key) => q(`[data-scl="${key}"]`);
    const play = btn("play"), input = q("input");
    btn("back").setAttribute("aria-label", kind === "inference" ? t("减少四百万次", "Four million fewer requests") : t("上一步", "Previous step"));
    btn("next").setAttribute("aria-label", kind === "inference" ? t("增加四百万次", "Four million more requests") : t("下一步", "Next step"));

    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      const active = playing && visible && !document.hidden && root.isConnected;
      root.classList.toggle("scl-running", active);
      if (!active) return;
      const end = state[0] === last(kind);
      timer = setTimeout(() => {
        if (!root.isConnected) return dispose();
        state[0] = end ? first : state[0] + stride(kind);
        draw();
      }, end ? 5200 : kind === "inference" ? 2600 : 3700);
    }
    function draw(manual = false) {
      if (manual) playing = false;
      const n = last(kind);
      state[0] = Math.max(first, Math.min(n, state[0]));
      const view = frame(kind, state, zh);
      const position = name + (kind === "inference" ? " " + state[0] + t(" 百万", " M") : " " + state[0] + " / " + n);
      q(".scl-scene").innerHTML = view.html;
      q("label span").textContent = position;
      input.max = n;
      input.value = state[0];
      input.setAttribute("aria-valuetext", position);
      btn("back").setAttribute("aria-disabled", String(state[0] === first));
      btn("next").setAttribute("aria-disabled", String(state[0] === n));
      fields.forEach(([, choices], i) => choices.forEach((_, j) =>
        btn(i + "-" + j).setAttribute("aria-pressed", String(state[i + 1] === j))
      ));
      if (manual) q("[role=status]").textContent = position + ". " + view.status;
      sync();
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      if (playing && state[0] === last(kind)) state[0] = first;
      draw(!playing);
    };
    btn("reset").onclick = () => { state = initial(kind); draw(true); };
    btn("back").onclick = () => { state[0] -= stride(kind); draw(true); };
    btn("next").onclick = () => { state[0] += stride(kind); draw(true); };
    input.onpointerdown = pause;
    input.oninput = () => { state[0] = Number(input.value); draw(true); };
    fields.forEach(([, choices], i) => choices.forEach((_, j) => {
      btn(i + "-" + j).onclick = () => {
        state[i + 1] = j;
        draw(true);
      };
    }));
    root.addEventListener("focusin", (e) => { if (e.target !== play && playing) pause(); });
    function dispose() {
      disposed = true;
      clearTimeout(timer);
      observer?.disconnect();
      media.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", sync);
    }
    media.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    draw();
    globalThis.EasyScenes?.register(root, {
      read: () => state.slice(),
      valid: (values) => valid(kind, values),
      restore: (values) => { state = values.slice(); draw(true); },
    });
    if (typeof IntersectionObserver === "undefined") {
      visible = true;
      sync();
      return;
    }
    observer = new IntersectionObserver(([entry]) => {
      if (!root.isConnected) return dispose();
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root);
  }
  document.querySelectorAll("[data-scaling]").forEach(mount);
})();
