// Three-token speculative sampling, with reproducible draws for the path view.
(() => {
  const vocab = "ABC";
  const target = [40, 30, 30];
  const drafts = [[60, 20, 20], [60, 30, 10], [100, 0, 0], [40, 30, 30]];
  const rates = [0.4, 0.8, 1];
  const prices = [0, 0.2, 0.5];
  const speak = (parts) => parts.filter(Boolean).join(". ").replace(/([.。？?])\. /g, "$1 ");
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const fmt = (n, digits = 3) => String(Number(n.toFixed(digits)));
  const times = (n) => (Math.round(100 * n + 1e-9) / 100).toFixed(2);
  const pct = (n) => fmt(n) + "%";
  const note = (title, text) => `<div class="spd-note"><strong>${title}</strong><span>${text}</span></div>`;

  // Units are percentage points. Rule 1 draws from p again. Rule 2 keeps only A.
  function allocate(p, q, rule = 0) {
    const kept = q.map((v, i) => rule === 2 ? (i === 0 ? v : 0) : Math.min(v, p[i]));
    const gap = p.map((v, i) => Math.max(v - q[i], 0));
    const pool = sum(q) - sum(kept);
    const weights = rule === 0 ? gap : p;
    const extra = weights.map((v) => pool ? v * pool / sum(weights) : 0);
    const out = kept.map((v, i) => v + extra[i]);
    return { kept, gap, pool, weights, extra, out };
  }

  // One box represents ten percentage points. A partial refill is drawn to scale.
  function cells(cap, held, added, source) {
    const marks = Array.from({ length: 10 }, (_, i) => {
      const x = 3 + (i % 5) * 15, y = 3 + Math.floor(i / 5) * 15;
      const base = 10 * i;
      const live = held === null ? 0 : held;
      const a = Math.max(0, Math.min(10, live - base));
      const b = Math.max(0, Math.min(10 - a, live + added - base - a));
      const planned = cap > base;
      const cut = source && held !== null && planned && !a;
      const over = !planned && (a > 0 || b > 0);
      const role = cut || over ? "spd-cut" : planned ? "spd-outline" : "spd-ghost";
      const tile = (start, size, cls) => size
        ? `<rect x="${x + start}" y="${y}" width="${size}" height="10" class="spd-${cls}"/>` : "";
      const cross = cut ? `<path d="M${x + 2} ${y + 2}l6 6m0 -6l-6 6" class="spd-cross"/>` : "";
      const fill = source && held === null && planned ? tile(0, 10, "raw") : tile(0, a, "keep") + tile(a, b, "add");
      return `<rect x="${x - 1}" y="${y - 1}" width="12" height="12" rx="2" class="${role}"/>${fill}${cross}`;
    });
    return `<svg viewBox="0 0 76 31" aria-hidden="true">${marks.join("")}</svg>`;
  }

  function massFrame([step, version, rule], t) {
    const q = drafts[version], p = target;
    const { kept, pool, weights, extra, out } = allocate(p, q, rule);
    const exact = out.every((v, i) => v === p[i]);
    const pass = step > 1, split = step > 2, done = step === 4;
    const show = (arr) => arr.map(pct).join(" · ");
    const card = (i, source) => {
      const next = done ? out[i] : kept[i];
      const hit = next === p[i];
      const label = source
        ? vocab[i] + " · " + pct(q[i])
        : step === 3 ? "+ " + pct(extra[i]) : pass ? pct(next) + (done ? (hit ? " ✓" : " ×") : "") : "—";
      const info = source
        ? (pass ? "↓ " + pct(kept[i]) : "↓ ?")
        : (done ? fmt(kept[i]) + " + " + fmt(extra[i]) : t("目标 ", "Goal ") + pct(p[i]));
      return `<div class="spd-col${!source && done ? (hit ? " spd-ok" : " spd-bad") : ""}">
        <b>${source ? label : info}</b>
        ${cells(source ? q[i] : p[i], pass ? kept[i] : null, !source && done ? extra[i] : 0, source)}
        <strong>${source ? info : label}</strong></div>`;
    };
    const columns = (source) => `<div class="spd-cols">${q.map((_, i) => card(i, source)).join("")}</div>`;
    const ratio = weights.map((v) => v / 10).join(" ∶ ");
    // The labels on the boxes show unconditional mass. A redraw alone sums to 100%.
    const onRejection = pool ? show(weights.map((v) => 100 * v / sum(weights))) : "";
    const poolText = !pass ? t("哪些格子可以直接留下？", "Which boxes can stay?")
      : pool === 0 ? t("没有拒绝，不重抽", "No rejection. No redraw.")
      : t("重抽 ", "Redraw ") + pct(pool) + (split ? " → " + ratio : "");
    const messages = [
      [t("比较同一个字母", "Compare each letter"),
        t("上排是草稿，下排实线框是目标。每格 10%，先看 A 多几格。",
          "Draft above, target outlines below. Each box is 10%. Count the excess A boxes.")],
      [t("留下 ", "Keep ") + pct(sum(kept)),
        rule === 2
          ? t("这里故意只留 A。即使草稿给 A 太多，也全部放行。", "This rule keeps every A, even when the draft proposes too many.")
          : t("实心格可以留下。打叉的概率需要重新分配。", "Keep the solid boxes. Crossed boxes need a new destination.")],
      [poolText,
        pool === 0 ? t("没有退回的格子，跳过这次抽样。", "No boxes were returned. Skip the redraw.")
        : t(`已知被拒，抽到 A、B、C 的概率为 ${onRejection}。各乘 ${pct(pool)} 就是下排的增加量。`,
            `Given rejection, A, B and C have chances ${onRejection}. Multiply each by ${pct(pool)} for the additions below the boxes.`)],
      [exact ? t("三列都对上了", "All three match") : t(`A 多了 ${out[0] - p[0]} 个百分点`, `A · ${out[0] - p[0]} points too high`),
        pool === 0 && !exact ? t("A 已经占满十格，B 和 C 一格都分不到。", "A fills all ten boxes, leaving none for B or C.")
        : pool === 0 ? t("这组数没有重抽。换草稿，再试同一条规则。", "No redraw here. Try the same rule with a different draft.")
        : t("每列把留下和重抽的份额相加。对照目标 40%、30%、30%。",
            "Add kept and redrawn shares in each column. Compare with 40%, 30%, 30%.")],
    ];
    const [title, reason] = messages[step - 1];
    const status = speak([
      "q " + show(q), "p " + show(p), pass ? t("留下 ", "Kept ") + show(kept) : "",
      step === 3 ? "" : poolText, split ? t("重抽分得 ", "Added ") + show(extra) : "",
      done ? t("输出 ", "Output ") + show(out) : "", title, reason,
    ]);
    const html = `<div class="spd-banks">
      <div class="spd-caption">${t("草稿 q · 每格 10%", "Draft q · 10% per box")}</div>
      ${columns(true)}
      <div class="spd-pool">${poolText}</div>
      ${columns(false)}
      <div class="spd-caption">${t("目标 p", "Target p")} · ${show(p)}</div>
      <div class="spd-keys"><span>${t("保留", "Kept")}</span><span>${t("重抽", "Redrawn")}</span><span>${t("超出", "Excess")}</span></div>
      </div>${note(title, reason)}`;
    return { html, status };
  }

  // First A, then the letter after the last one, wrapping after C.
  function dist(prefix) {
    const first = prefix ? (vocab.indexOf(prefix.slice(-1)) + 1) % 3 : 0;
    const rotate = (arr) => arr.map((_, i) => arr[(i - first + 3) % 3]);
    return { p: rotate(target), q: rotate(drafts[0]) };
  }
  function drawIndex(weights, u) {
    let rest = u * sum(weights);
    for (let i = 0; i < weights.length; i++) {
      rest -= weights[i];
      if (rest < 0) return i;
    }
    throw Error("draw outside the distribution");
  }

  function block(stop, ticket) {
    const guesses = [0.15, 0.55, 0.85];
    const rows = [];
    let word = "";
    for (const u of guesses) {
      const { p, q } = dist(word);
      const i = drawIndex(q, u);
      const check = rows.length === stop ? 0.75 : 0.25;
      const pass = check <= p[i] / q[i];
      rows.push({ prefix: word, p, q, u, i, check, pass });
      word += vocab[i];
    }
    rows.push({ prefix: word, ...dist(word) });
    const mismatch = rows.findIndex((r) => r.pass === false);
    const n = mismatch < 0 ? 3 : mismatch;
    const { prefix, p, q } = rows[n];
    const weights = n === 3 ? p : allocate(p, q).gap;
    const tail = ticket ? 0.75 : 0.25;
    const index = drawIndex(weights, tail);
    const output = prefix + vocab[index];
    const checks = Math.min(n + 1, 3);
    return { word, rows, n, weights, tail, index, output, checks };
  }

  function band(parts, u) {
    const segments = parts.map(([label, value, cls]) =>
      value > 0 ? `<span class="spd-${cls}" style="width:${100 * value}%">${label}</span>` : ""
    ).join("");
    return `<div class="spd-band" aria-hidden="true">${segments}${u === null ? "" :
      `<b style="left:${100 * u}%"></b>`}</div>`;
  }

  function blockFrame([step, stop, ticket], t) {
    const { word, rows, n, weights, tail, index, output, checks } = block(stop, ticket);
    const end = step === 5 + checks;
    const checked = Math.min(Math.max(step - 4, 0), checks);
    const failed = checked > n;
    const revealed = step >= 4;
    const choosing = step <= 3;
    const hot = choosing ? step - 1 : end ? n : step - 5;
    const committed = end ? output : word.slice(0, Math.min(n, checked));
    const path = rows.map((r, i) => {
      const skip = failed && i > n;
      const bad = failed && i === n;
      const locked = i < checked && !bad;
      const extra = i === 3;
      const drawn = end && i === n;
      const current = i === hot;
      const state = skip ? "spd-skip" : bad ? "spd-bad" : locked ? "spd-ok" : "";
      const stamp = skip ? t("作废", "Void") : bad ? "¾ ×" : locked ? "¼ ✓" : extra ? "+1" : "…";
      const vals = r.p.map((v, k) => {
        const mark = (i < 3 ? k === r.i : drawn && k === index) && revealed && !skip;
        return `<span class="${mark ? "spd-hot" : ""}">${revealed ? v / 10 : "·"}</span>`;
      }).join("");
      return `<div class="spd-line ${state}${current ? " spd-current" : ""}"><b>${i <= step ? r.prefix || "∅" : "…"}</b>${vals}<b>${stamp}</b></div>`;
    }).join("");
    const strip = rows.map((r, i) => {
      const bad = failed && n === i, voided = failed && n < i;
      const flag = voided ? "skip" : bad ? "bad" : i < checked ? "ok" : i === hot ? "current" : "wait";
      const token = i >= step ? "·" : i === 3 ? "+1" : word[i];
      return `<b class="spd-${flag}">${token}${bad ? " ×" : i < checked ? " ✓" : ""}</b>`;
    }).join("");
    let head, meter, title, body;
    const show = (a) => a.map((v) => v / 10).join(" ∶ ");
    const letterBand = (a, u) => band(a.map((v, i) => [vocab[i], v / sum(a), "letter" + i]), u);
    if (choosing) {
      const { q, i, u } = rows[hot];
      head = "q · " + show(q);
      meter = letterBand(q, u);
      title = t("抽签 ", "Draw ") + u + " → " + vocab[i];
      body = t("箭头落在哪一段，就把那个字母接到草稿后面。", "Append the letter under the pointer to the draft.");
    } else if (!checked) {
      head = t("每行按 A、B、C 排列", "Columns run A, B, C");
      meter = band([["∅", .25, "letter0"], ["A", .25, "letter1"], ["AB", .25, "letter2"], ["ABC", .25, "letter0"]], null);
      title = t("一次算出四行 p", "One pass, four rows of p");
      body = t("等宽的四段列出前缀，宽度不代表概率。第 4 行只在全过后用。",
        "The four equal sections label prefixes. Their widths do not show probabilities. Use row 4 only if all checks pass.");
    } else if (!end) {
      const { p, q, i, check, pass } = rows[hot];
      const a = Math.min(1, p[i] / q[i]);
      meter = band([[t("接受", "Accept"), a, "ok"], [t("拒绝", "Reject"), 1 - a, "bad"]], check);
      head = "p / q = " + (p[i] / 10) + " / " + (q[i] / 10) + " = 2/3";
      title = vocab[i] + (pass ? " · 1/4 < 2/3  ✓" : " · 3/4 > 2/3  ×");
      body = pass
        ? checked < 3 ? t("保留这个词元，继续核对下一个。", "Keep this token and check the next one.")
          : t("三次都通过了。可以用第 4 行的 p。", "All three passed. Row 4 is valid for one more draw.")
        : t("只保留前面已通过的词元。下方各行的前缀都要变。", "Keep earlier matches. All later rows depend on a prefix that will change.");
    } else {
      meter = letterBand(weights, tail);
      head = (n === 3 ? t("加抽", "Bonus") : t("补缺", "Gaps")) + " · " + show(weights);
      title = t("抽签 ", "Draw ") + tail + " → " + vocab[index];
      const next = show(dist(output).p);
      const action = n === 3
        ? t(`全过，在 ${word} 后加抽 ${vocab[index]}。`, `All pass. Add ${vocab[index]} after ${word}.`)
        : t(`按前缀 ${rows[n].prefix || "∅"} 的缺口，补 ${vocab[index]} 换掉 ${word[n]}。`,
            `Use the gaps for ${rows[n].prefix || "∅"} to replace ${word[n]} with ${vocab[index]}.`);
      body = action + t(`本轮结束。给定 ${output} 的下一行 p 为 ${next}。`,
        ` Round over. After ${output}, the next p would be ${next}.`);
    }
    const before = t("前缀", "Prefix"), after = t("核对", "Check");
    const result = t("已输出", "Emitted") + " · " + (committed || "∅");
    const caption = t("目标 p · 每行十份", "Target p · tenths");
    const status = speak([
      t("草稿 ", "Draft ") + word.slice(0, Math.min(3, step)),
      revealed ? rows.map((r) => (r.prefix || "∅") + " " + show(r.p)).join(". ") : "",
      failed ? t("拒绝 ", "Rejected ") + word[n] : "", head, title, body, result,
    ]);
    const html = `<div class="spd-chain">
      <div class="spd-strip">${strip}</div>
      <div class="spd-caption">${caption}</div>
      <div class="spd-matrix"><div class="spd-line spd-labels">
      <b>${before}</b><b>A</b><b>B</b><b>C</b><b>${after}</b></div>${path}</div>
      <div class="spd-track"><b>${head}</b>${meter}</div>
      </div><div class="spd-commit">${result}</div>${note(title, body)}`;
    return { html, status };
  }

  // Time is normalized by an ordinary one-token target step. No overlapped work.
  function cost(k, rate, price, surcharge) {
    const tails = Array.from({ length: k + 1 }, (_, i) => rate ** i);
    const mean = sum(tails);
    const draft = k * price, verify = 1 + surcharge * k;
    const time = draft + verify;
    return { k, tails, mean, draft, verify, time, speed: mean / time };
  }

  function costFrame([k, a, c, v], t) {
    const alpha = rates[a];
    const table = Array.from({ length: 6 }, (_, i) => cost(i, alpha, prices[c], v * 0.2));
    const { tails, mean, draft, verify, time, speed } = table[k];
    const maxSpeed = Math.max(...table.map((s) => s.speed));
    const winners = table.filter((s) => Math.abs(s.speed - maxSpeed) < 1e-9).map((s) => s.k);
    const f = (x) => fmt(x, 5);
    const bars = table.map((s, i) => {
      const h = i <= k ? pct(100 * tails[i]) : "0%";
      const label = i <= k ? pct(Math.round(100 * tails[i])) : "·";
      return `<div class="${i === k ? "spd-select" : ""}"><b>${label}</b>
        <span><i style="height:${h}"></i></span><b>${i + 1}</b></div>`;
    }).join("");
    const unit = (value, key) => `<i class="spd-${key}" style="width:${value / 6 * 100}%"></i>`;
    const meter = (name, value, fill) => `<div class="spd-clock"><div><b>${name}</b><strong>${f(value)}</strong></div><div>${fill}</div></div>`;
    const plain = t("逐词生成", "One at a time"), other = t("推测解码", "Speculative");
    const balance = t("草稿 ", "Draft ") + f(draft) + " + " + t("验证 ", "Verify ") + f(verify);
    const heading = t("至少输出这么多个的概率", "Chance of at least this many tokens");
    const detail = t("等量输出所需时间", "Time for the same mean output");
    const factor = times(speed) + "×";
    const compare = (reference) => speed > reference + 1e-9 ? t("更快", "Faster")
      : speed < reference - 1e-9 ? t("更慢", "Slower") : t("持平", "Tie");
    const comparison = t("与逐词相比", "vs baseline") + " · " + compare(1);
    const title = f(mean) + " ÷ " + f(time) + " ≈ " + factor;
    const gain = k ? t(`第 ${k} 个草稿平均多换来 ${f(tails[k])} 个词元，多花 ${f(prices[c] + v * 0.2)}。与 k = ${k - 1} 相比，速度${compare(table[k - 1].speed)}。`,
      `Draft token ${k} adds ${f(tails[k])} tokens on average and costs ${f(prices[c] + v * 0.2)} extra. ${compare(table[k - 1].speed)} vs k = ${k - 1}.`)
      : t("不写草稿，目标模型用 1 个时间单位生成 1 个词元。", "No draft. One target step produces one token in one time unit.");
    const caption = t("同组参数下的速度倍数", "Speed by draft length");
    const comparisons = table.map((s) =>
      `<div class="${k === s.k ? "spd-select" : ""}"><span>${s.k}</span><b>${times(s.speed)}</b></div>`
    ).join("");
    const peak = winners.length === 1
      ? t(`0–5 中最快 · k = ${winners[0]}`, `Best of 0–5 · k = ${winners[0]}`)
      : t(`0–5 并列最快 · k = ${winners.join("、")}`, `Tied for best · k = ${winners.join(", ")}`);
    const status = speak([heading, tails.map(f).join(", "), plain + " " + f(mean), balance, other + " " + f(time),
      title, comparison, gain, peak]);
    const html = `<div class="spd-cost">
      <div class="spd-caption">${heading} · ${t("约", "approx.")}</div>
      <div class="spd-bars">${bars}</div>
      <div class="spd-caption">${detail}</div>
      ${meter(plain, mean, unit(mean, "base"))}
      ${meter(other, time, unit(draft, "draft") + unit(verify, "verify"))}
      <div class="spd-bill"><span>${t("草稿", "Draft")} ${f(draft)}</span> + <span>${t("验证", "Verify")} ${f(verify)}</span></div>
      </div><div class="spd-commit">${comparison} · ${factor}</div>
      ${note(title, gain)}
      <div class="spd-caption">${caption}</div><div class="spd-compare">${comparisons}</div>
      <div class="spd-caption">${peak}</div>`;
    return { html, status };
  }

  const start = { mass: [1, 0, 0], block: [1, 1, 1], cost: [0, 1, 1, 0] };
  const from = (kind) => kind === "cost" ? 0 : 1;
  const initial = (kind) => start[kind].slice();
  const last = (kind, s) => kind === "cost" ? 5 : kind === "mass" ? 4 : 5 + block(s[1], s[2]).checks;
  function frame(kind, s, zh = true) {
    return { mass: massFrame, block: blockFrame, cost: costFrame }[kind](s, (cn, en) => zh ? cn : en);
  }
  function config(kind, t) {
    return {
      mass: [
        t("十格概率怎么分", "Ten boxes of probability"),
        [t("草稿 q，每十份中 A、B、C 各占", "Draft q in tenths · A, B, C"), drafts.map((d) => d.map((x) => x / 10).join("·"))],
        [t("采用的规则", "Rule"), t(["按缺口补", "重抽 p", "只留 A"], ["Fill gaps", "Redraw p", "Keep A"])],
      ],
      block: [
        t("核对草稿 ABC", "Check the draft ABC"),
        [t("哪次核对抽到 3/4", "Which check draws 3/4?"), ["1", "2", "3", t("都不", "None")]],
        [t("最后一签", "Final draw"), ["1/4", "3/4"]],
      ],
      cost: [
        t("写多长划算", "How far ahead?"),
        [t("接受率 α", "Acceptance α"), rates],
        [t("每词草稿耗时 c", "Draft time c"), prices],
        [t("整轮验证耗时", "Verification time"), ["1", "1 + 0.2k"]],
      ],
    }[kind];
  }
  function valid(kind, values) {
    if (!Object.hasOwn(start, kind) || !Array.isArray(values) || values.length !== start[kind].length) return false;
    const [, ...fields] = config(kind, (a) => a);
    return values.every(Number.isSafeInteger) &&
      fields.every(([, options], i) => values[i + 1] >= 0 && values[i + 1] < options.length) &&
      values[0] >= from(kind) && values[0] <= last(kind, values);
  }
  if (typeof module !== "undefined") module.exports = { allocate, dist, drawIndex, block, cost, initial, last, valid, frame };
  if (typeof document === "undefined") return;

  function mount(root) {
    const kind = root.dataset.speculative;
    if (!Object.hasOwn(start, kind)) return;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (a, b) => zh ? a : b;
    const [title, ...fields] = config(kind, t);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const first = from(kind);
    let playing = !media.matches && !globalThis.EasyMotion?.paused;
    let state = initial(kind), visible = false, disposed = false, timer, observer;
    const name = kind === "cost" ? t("草稿长度 k", "Draft length k") : t("步骤", "Step");
    const button = (key, text) => `<button type="button" data-spd="${key}">${text}</button>`;
    const settings = fields.map(([label, choices], i) =>
      `<div class="spd-setting" role="group" aria-label="${label}"><span>${label}</span>
       <div style="--spd-count:${choices.length}">${choices.map((value, j) => button(i + "-" + j, value)).join("")}</div></div>`
    ).join("");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", title);
    root.innerHTML = `<div class="spd-head"><strong>${title}</strong><div>${button("play", "")}${button("reset", t("复位", "Reset"))}</div></div>
      <div class="spd-settings">${settings}</div>
      <div class="spd-scene"></div>
      <div class="spd-steps">${button("back", "−")}<label><span></span>
      <input type="range" min="${first}" step="1" aria-label="${name}"></label>${button("next", "+")}</div>
      <div class="spd-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const q = (key) => root.querySelector(key);
    const btn = (key) => q(`[data-spd="${key}"]`);
    const play = btn("play"), input = q("input");
    btn("back").setAttribute("aria-label", kind === "cost" ? t("缩短一个词元", "One fewer draft token") : t("上一步", "Previous step"));
    btn("next").setAttribute("aria-label", kind === "cost" ? t("多写一个词元", "One more draft token") : t("下一步", "Next step"));

    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.dataset.playing = String(playing);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      const active = playing && visible && !document.hidden && root.isConnected;
      root.classList.toggle("spd-running", active);
      if (!active) return;
      const end = state[0] === last(kind, state);
      timer = setTimeout(() => {
        if (!root.isConnected) return dispose();
        state[0] = end ? first : state[0] + 1;
        draw();
      }, end ? 5200 : kind === "cost" ? 3700 : 3200);
    }
    function draw(manual = false) {
      if (manual) playing = false;
      const n = last(kind, state);
      state[0] = Math.max(first, Math.min(n, state[0]));
      const view = frame(kind, state, zh);
      const position = name + (kind === "cost" ? " = " + state[0] : " " + state[0] + " / " + n);
      q(".spd-scene").innerHTML = view.html;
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
      if (playing && state[0] === last(kind, state)) state[0] = first;
      draw(!playing);
    };
    btn("reset").onclick = () => { state = initial(kind); draw(true); };
    btn("back").onclick = () => { state[0]--; draw(true); };
    btn("next").onclick = () => { state[0]++; draw(true); };
    input.onpointerdown = pause;
    input.oninput = () => { state[0] = Number(input.value); draw(true); };
    fields.forEach(([, choices], i) => choices.forEach((_, j) => {
      btn(i + "-" + j).onclick = () => {
        const end = state[0] === last(kind, state);
        state[i + 1] = j;
        if (kind === "block" && (end || i === 1)) state[0] = last(kind, state);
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
  document.querySelectorAll("[data-speculative]").forEach(mount);
})();
