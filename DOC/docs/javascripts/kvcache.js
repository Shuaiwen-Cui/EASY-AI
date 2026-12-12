(function kvLesson() {
  "use strict";
  // Same embeddings as the one-head decoder. Indices are zero based internally.
  const tokens = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [2, 0],
    [-2, 0],
  ];
  const ell = Math.log(3);
  const project = (id) => ({ id, k: -ell * tokens[id][1], v: tokens[id][0] });
  function read(q, pairs) {
    const scores = pairs.map((row) => q * row.k);
    const maximum = Math.max(...scores);
    const weights = scores.map((s) => Math.exp(s - maximum));
    const sum = weights.reduce((a, b) => a + b, 0);
    const p = weights.map((w) => w / sum);
    const terms = p.map((v, i) => v * pairs[i].v);
    return { q, scores, p, terms, c: terms.reduce((a, b) => a + b, 0) };
  }
  // Plans describe a change at step 3, after the original two-row prefix.
  // mode 0/1 append; 2 rebuild after the edit; 3 deliberately ignore the edit.
  function trace(frame, mode) {
    const n = frame === 0 ? 1 : frame <= 2 ? 2 : 3;
    const changed = n === 3 && mode >= 2;
    const ids = [changed ? 1 : 0, 2, mode === 1 ? 4 : 3].slice(0, n);
    const q = tokens[ids[n - 1]][1];
    const rebuild = changed && mode === 2;
    const stale = changed && mode === 3;
    let computed = 0,
      baseline = 0,
      reused = 0,
      fresh = [];
    const pairs = [];
    for (let length = 1; length <= n; length++) {
      const prefix = length === 3 ? ids : [0, 2].slice(0, length);
      fresh = prefix.map(project);
      baseline += fresh.length;
      if (length === 3 && rebuild) pairs.length = 0;
      reused = pairs.length;
      for (let i = reused; i < length; i++) {
        pairs.push(project(prefix[i]));
        computed++;
      }
    }
    return {
      ids,
      n,
      changed,
      rebuild,
      stale,
      reused,
      pairs,
      computed,
      baseline,
      show: frame !== 1 && frame !== 3,
      result: read(q, pairs),
      reference: read(q, fresh),
    };
  }
  const groups = [8, 4, 2, 1],
    lengths = [128, 1024, 4096, 8192],
    batches = [1, 4, 16];
  const architecture = ["MHA", "GQA-4", "GQA-2", "MQA"];
  function heads(frame, n, batch, query) {
    const g = groups[frame];
    const perToken = 2 * 16 * g * 64 * 2;
    const bytes = perToken * batch * n;
    const mib = bytes / 2 ** 20;
    const owners = Array.from({ length: 8 }, (_, i) => Math.floor((i * g) / 8));
    const owner = owners[query];
    return {
      g,
      owners,
      owner,
      first: owner * (8 / g) + 1,
      last: (owner + 1) * (8 / g),
      perToken,
      bytes,
      mib,
      scores: 8 * n,
      totals: groups.map((h) => (mib * h) / g),
    };
  }
  // A separate two-token model. Inputs 1 and 0 make scalar projections visible.
  function pool(mode) {
    const q = [1, mode === 1 ? 1 : -1];
    const keys = [Math.log(9), mode === 2 ? Math.log(9) : 0];
    const values = [1, mode === 3 ? 3 : 1];
    const key = (keys[0] + keys[1]) / 2,
      value = (values[0] + values[1]) / 2;
    const head = (query, k, v) =>
      read(query, [
        { k, v },
        { k: 0, v: 0 },
      ]);
    return {
      q,
      keys,
      values,
      key,
      value,
      before: q.map((query, i) => head(query, keys[i], values[i])),
      after: q.map((query) => head(query, key, value)),
    };
  }

  const num = (x, n = 4) => String(+x.toFixed(n)).replace("-", "−");
  const fraction = (v) =>
    Math.abs(3 * v - Math.round(3 * v)) < 1e-9 && !Number.isInteger(v)
      ? num(3 * v) + "/3"
      : Math.abs(v - 0.75) < 1e-9
        ? "3/4"
        : Math.abs(v - 0.25) < 1e-9
          ? "1/4"
          : num(v);
  const logLabel = (n) =>
    Math.abs(n) < 1e-9 ? "0" : (n < 0 ? "−" : "") + "ln " + num(Math.exp(Math.abs(n)));
  const label = (x, y, s, c = "ink", bold = false) =>
    `<text x="${x}" y="${y}" text-anchor="middle" class="kc-${c}${bold ? " kc-bold" : ""}">${s}</text>`;
  const tile = (x, y, w, h, c, r = 6, solid = false) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="kc-${c} ${solid ? "kc-solid" : "kc-tint"}"/>`;
  const path = (d, c, weight = 1.7) => `<path d="${d}" class="kc-${c} kc-link" stroke-width="${weight}"/>`;
  const svg = (h, s, spoken) =>
    `<svg role="img" aria-label="${spoken}" viewBox="0 0 320 ${h}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  const make = (h, s, note, pairs, description) => {
    const spoken = description + " · " + pairs.map(([a, b]) => a + " " + b).join(" · ");
    return { svg: svg(h, s, spoken), note, pairs, spoken };
  };

  function traceView(state, t) {
    const { frame, mode } = state,
      d = trace(frame, mode);
    const words = t(["小猫", "青蛙", "追", "球", "虫"], ["Cats", "Frogs", "chase", "balls", "bugs"]);
    const result = d.result;
    const brief = [];
    let s =
      label(38, 18, t("输入", "Input"), "muted") +
      label(122, 18, "K", "muted") +
      label(201, 18, "V", "muted") +
      label(270, 18, t("来源", "Source"), "muted");
    for (let i = 0; i < 3; i++) {
      const y = 28 + 42 * i,
        row = d.pairs[i],
        invalid = row && row.id !== d.ids[i];
      const color = !row ? "grid" : invalid ? "red" : i < d.reused ? "teal" : "purple";
      s += tile(4, y, 312, 36, color, 7);
      if (!row) {
        s += label(160, y + 23, "···", "muted");
        continue;
      }
      const status = invalid
        ? t("用错", "Stale")
        : i < d.reused
          ? t("复用", "Reuse")
          : d.rebuild && i < 2
            ? t("重算", "Redo")
            : t("新增", "New");
      const k = logLabel(row.k),
        v = num(row.v);
      const token = words[d.ids[i]];
      s +=
        label(38, y + 23, token, "ink", true) +
        label(122, y + 23, k, color, true) +
        label(201, y + 23, v, color, true) +
        label(270, y + 23, status, color, true);
      brief.push(`${token} K ${k}, V ${v}, ${status}`);
    }
    s +=
      path("M4 159H316", "grid") +
      label(30, 182, `q=${result.q}`, "purple", true) +
      label(91, 182, "qK", "muted") +
      label(183, 182, "p", "muted") +
      label(278, 182, "p × V", "muted");
    for (let i = 0; i < 3; i++) {
      const y = 192 + i * 37;
      s += label(30, y + 20, i + 1, "muted");
      s += tile(133, y + 2, 100, 26, "grid");
      if (i >= d.n) continue;
      const p = fraction(result.p[i]),
        term = fraction(result.terms[i]);
      const color = d.stale && i === 0 ? "red" : i < d.reused ? "teal" : "purple";
      const score = logLabel(result.scores[i]);
      s += label(91, y + 20, score);
      if (d.show)
        s +=
          tile(133, y + 2, 100 * result.p[i], 26, color, 4) +
          path(`M133 ${y + 28}h${100 * result.p[i]}`, color, 3);
      s +=
        label(183, y + 20, d.show ? p : "…", "ink", true) +
        label(278, y + 20, d.show ? term : "…", color, true);
      brief[i] += " · qK " + score + (d.show ? `, p ${p}, p × V ${term}` : "");
    }
    const pending = t("等待归一化", "Normalize next");
    s += label(
      160,
      326,
      d.show
        ? `c${d.n} = ${result.terms
            .map(fraction)
            .map((v, i) => (i && v.startsWith("−") ? "(" + v + ")" : v))
            .join(" + ")}`
        : pending,
      d.stale ? "red" : "purple",
      true
    );
    const notes = [
      t("先读小猫，只有一个值，权重为 1。", "Start with Cats. Its only value gets weight 1."),
      t(
        "追带来 q = 1。小猫的 K 和 V 留下，分数按新查询计算。",
        "Chase brings q = 1. Keep the old K and V, score them with the new query."
      ),
      t(
        "追的值是 0，却分走了 1/4 的权重。小猫贡献 3/4。",
        "Chase has zero value but takes 1/4 of the weight. Cats contributes 3/4."
      ),
      d.stale
        ? t(
            "输入换成青蛙，缓存还留着小猫的 1。此时看分数能发现吗？",
            "Frogs replaced Cats, but the cache kept 1. Can the scores reveal this?"
          )
        : d.rebuild
          ? t(
              "换了主语，从首行重算。青蛙写入 −1。",
              "The subject changed. Rebuild from row 1. Frogs writes −1."
            )
          : t(
              "新查询 q = 0，三个分数全是 0。旧的 3/4 还能用吗？",
              "The new query is 0. All scores are zero. Can we reuse 3/4?"
            ),
      t(
        "每项分到 1/3。最后一列先乘值，再把三份贡献相加。",
        "Each gets 1/3. Multiply by the values, then sum the three contributions."
      ),
      d.stale
        ? t(
            "缓存算出 1，重算只有 1/3。三个权重都正确，错的是第一项的值。",
            "Cache gives 1, recomputation gives 1/3. All three weights agree. The first value is wrong."
          )
        : d.rebuild
          ? t(
              "重算后两边都得 1/3。前两项先前算过，新前缀又算了三项。",
              "Both now give 1/3. Two earlier projections plus three after the edit."
            )
          : t(
              "结果相同。逐次追加只算 3 对 K/V，三次全量重算共算 6 对。",
              "Both agree. Appending took 3 K/V pairs in total. Full recomputation took 6."
            ),
    ];
    return make(
      340,
      s,
      notes[frame],
      [
        [t("缓存 c", "Cached c"), d.show ? num(result.c) : "…"],
        [t("重算 c", "Fresh c"), d.show ? num(d.reference.c) : "…"],
        [t("累计 KV 对", "Pairs vs full"), `${d.computed} / ${d.baseline}`],
      ],
      `q = ${result.q}. ${brief.join(". ")}`
    );
  }
  function headsView(state, t) {
    const { frame, n, batch, query } = state,
      d = heads(frame, n, batch, query);
    const x = (i) => 20 + 40 * i,
      center = (j) => ((j + 0.5) * 320) / d.g;
    const span = Math.min(118, 320 / d.g - 6);
    const owner = d.owner;
    let s = label(160, 19, t("8 个查询头", "8 query heads"), "purple", true);
    d.owners.forEach((group, i) => {
      const chosen = i === query,
        buddy = group === owner;
      const c = chosen ? "purple" : buddy ? "teal" : "muted";
      const width = chosen ? 3 : buddy ? 2 : 1.2;
      s += tile(x(i) - 17, 29, 34, 29, c, 7);
      if (chosen) s += path(`M${x(i) - 12} 57h24`, "purple", 3);
      s += label(x(i), 49, "Q" + (i + 1), c, buddy);
      s += path(`M${x(i)} 60C${x(i)} 88 ${center(group)} 80 ${center(group)} 109`, c, width);
    });
    for (let j = 0; j < d.g; j++) {
      const X = center(j),
        c = j === owner ? "teal" : "muted";
      s += tile(X - span / 2, 110, span, 62, c, 7);
      s +=
        label(X, 127, "K" + (j + 1), c, true) +
        path(`M${X - span * 0.34} 140h${span * 0.68}`, c, 1) +
        label(X, 161, "V" + (j + 1), c, true);
    }
    s += label(160, 193, t("缓存大小 (MiB)", "Cache size (MiB)"), "ink", true);
    d.totals.forEach((v, i) => {
      const y = 206 + 30 * i,
        c = frame === i ? "teal" : "muted";
      s +=
        label(35, y + 15, architecture[i], c, frame === i) +
        tile(73, y, 181, 19, "grid") +
        tile(73, y, (181 * v) / d.totals[0], 19, c, 4, frame === i) +
        label(288, y + 15, num(v), c, frame === i);
    });
    const names = d.first === d.last ? "Q" + d.first : `Q${d.first}–Q${d.last}`;
    const note = t(
      `${names} 读第 ${owner + 1} 对 K/V 头。每个查询头仍各自比较 ${n} 个位置。`,
      `${names} use${d.g === 8 ? "s" : ""} K/V pair ${owner + 1}. Each query head still scores ${n} positions.`
    );
    const description =
      architecture[frame] +
      ` · B = ${batch}, N = ${n}. ` +
      note +
      " " +
      d.totals.map((v, i) => architecture[i] + " " + v + " MiB").join(", ");
    return make(
      331,
      s,
      note,
      [
        [t("头的映射", "Head map"), `Q${query + 1} → ${owner + 1}`],
        [t("缓存", "Cache"), num(d.mib) + " MiB"],
        [t("每层分数", "Scores"), d.scores],
      ],
      description
    );
  }

  function poolView(state, t) {
    const { frame, mode } = state,
      d = pool(mode);
    const shared = frame >= 1,
      done = frame >= 2;
    const descriptions = [];
    let s = "";
    const bars = (x, y, r, show, c) => {
      const p = r.p[0];
      let out = tile(x - 62, y, 124, 12, "grid", 3);
      if (show) out += tile(x - 62, y, 124 * p, 12, c, 3, true);
      out += label(x, y + 31, show ? `p₁ = ${num(p)}` : "p₁ = …", c, true);
      out += label(x, y + 52, show ? `c = ${num(r.c)}` : "c = …", "ink", true);
      return out;
    };
    [0, 1].forEach((i) => {
      const x = 80 + i * 160,
        c = i === 0 ? "purple" : "amber";
      const q = `q${i + 1} = ${num(d.q[i])}`;
      const k = `K = (${logLabel(d.keys[i])}, 0)`,
        v = `V = (${d.values[i]}, 0)`;
      s +=
        tile(x - 74, 5, 148, 145, c, 10) +
        label(x, 24, q, c, true) +
        label(x, 47, k) +
        label(x, 68, v) +
        bars(x, 82, d.before[i], true, c);
      s += path(`M${x} 150L${160 + (i ? 0.5 : -0.5) * 64} 175`, shared ? c : "grid", 2.2);
      s += path(`M${160 + (i ? 0.5 : -0.5) * 64} 231L${x} 253`, done ? c : "grid", 2.2);
      s +=
        tile(x - 74, 253, 148, 101, done ? c : "grid", 10) +
        label(x, 274, q, c, true) +
        bars(x, 286, d.after[i], done, c);
      descriptions.push(
        `${q}, ${k}, ${v}. p₁ = ${num(d.before[i].p[0])}, c = ${num(d.before[i].c)}` +
          (done ? ` → p₁ = ${num(d.after[i].p[0])}, c = ${num(d.after[i].c)}` : "")
      );
    });
    const k = `K = (${logLabel(d.key)}, 0)`,
      v = `V = (${d.value}, 0)`;
    s += tile(55, 175, 210, 56, shared ? "teal" : "grid", 10);
    if (shared) s += label(160, 197, k, "teal", true) + label(160, 219, v, "teal", true);
    else s += label(160, 209, t("等待合并", "Before pooling"), "muted");
    const note = [
      t(
        "上排用各自的 K 和 V。实线长度表示分给第一个位置的概率。",
        "Top row uses separate K and V. Bar length shows the probability on position one."
      ),
      t(
        "分别平均两个键投影和两个值投影。两个查询保持原样。",
        "Average the key projections, then the value projections. Leave both queries alone."
      ),
      t(
        "下排用同一对 K 和 V，各自重新算一次 softmax。",
        "Bottom row uses shared K and V. Each query computes its own softmax."
      ),
      [
        t(
          "共享后一个头读出 0.75，另一个读出 0.25。查询方向仍然相反。",
          "The shared pair gives 0.75 and 0.25. The queries still point in opposite directions."
        ),
        t(
          "原来两个输出的均值是 0.7。先合并投影再算，两边都是 0.75。",
          "The old outputs average to 0.7. Pooling the projections first gives 0.75 for both."
        ),
        t(
          "原来两套投影已经相同，合并后两个输出各自保持不变。",
          "The projections were identical. Each output stays unchanged after pooling."
        ),
        t(
          "共享的首个值是 2，左头读出 0.75 × 2 = 1.5。输出可以大于 1。",
          "The shared first value is 2. The left head reads 0.75 × 2 = 1.5. Outputs can exceed 1."
        ),
      ][mode],
    ][frame];
    return make(
      361,
      s,
      note,
      d.before.map((a, i) => [
        t(`头 ${i + 1} · 前后读数`, `Head ${i + 1} · output`),
        `${num(a.c)} → ${done ? num(d.after[i].c) : "…"}`,
      ]),
      descriptions.join(". ") + (shared ? t(`。共享 ${k}, ${v}`, `. Shared ${k}, ${v}`) : "")
    );
  }
  function draw(scene, state, zh) {
    const t = (cn, en) => (zh ? cn : en);
    return { trace: traceView, heads: headsView, pool: poolView }[scene](state, t);
  }
  const initial = () => ({ frame: 0, mode: 0, n: 1024, batch: 1, query: 4 });
  if (typeof module !== "undefined" && module.exports)
    module.exports = { project, read, trace, heads, pool, draw, initial, groups, lengths, batches };
  if (typeof document === "undefined") return;

  function mount(root) {
    const name = root.dataset.kvcache;
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const key = name === "heads" ? "frame" : "mode";
    const titles = {
      trace: t("跟踪每一对键和值", "Trace each key and value"),
      heads: t("查询头如何分组", "Group the query heads"),
      pool: t("合并前后的两次读取", "Two reads before and after pooling"),
    };
    const choices = {
      trace: t(
        ["小猫追球", "小猫追虫", "换青蛙 · 重算", "换青蛙 · 误用"],
        ["Cats · balls", "Cats · bugs", "Frogs · rebuild", "Frogs · stale"]
      ),
      heads: architecture,
      pool: t(
        ["相反查询", "相同查询", "相同投影", "值也不同"],
        ["Opposite queries", "Same query", "Same projections", "V differs too"]
      ),
    }[name];
    const phases = {
      trace: t(
        ["读小猫", "写入追", "读追", "写入第三词", "读第三词", "核对"],
        ["Read Cats", "Add chase", "Read chase", "Add token 3", "Read token 3", "Check"]
      ),
      heads: architecture,
      pool: t(
        ["各自读取", "合并投影", "共享后读取", "比较"],
        ["Separate reads", "Pool projections", "Shared reads", "Compare"]
      ),
    }[name];
    if (!choices) return;
    const limit = phases.length - 1;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const q = (sel) => root.querySelector(sel);
    const button = (id, text) => `<button type="button" data-kc="${id}">${text}</button>`;
    const pick = (id, text, values) =>
      `<label>${text}<select data-field="${id}">${values.map((v, i) => `<option value="${id === "query" ? i : v}">${v}</option>`).join("")}</select></label>`;
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", titles[name]);
    root.innerHTML = `<div class="kc-toolbar">
      ${button("play", "")}${button("prev", t("上一步", "Back"))}${button("next", t("下一步", "Next"))}${button("reset", t("复位", "Reset"))}
   </div><div class="kc-range"><input type="range" min="0" max="${limit}" step="1" aria-label="${t("计算步骤", "Step")}"><b></b></div>
   <div class="kc-options ${name === "heads" ? "kc-tight" : ""}" role="group" aria-label="${t("选择实验条件", "Experiment settings")}">
   ${choices.map((txt, i) => button("case" + i, txt)).join("")}</div>
   ${
     name === "heads"
       ? `<div class="kc-fields">${pick("n", t("词元 N", "Tokens N"), lengths)}${pick("batch", t("序列 B", "Batch B"), batches)}${pick(
           "query",
           t("追踪", "Trace"),
           Array.from({ length: 8 }, (_, i) => "Q" + (i + 1))
         )}</div>`
       : ""
   }
   <div class="kc-plot"></div>
   <div class="kc-figures"></div>
   <div class="kc-caption"></div>
   <div class="kc-live" role="status" aria-live="polite" aria-atomic="true"></div>`;
    const btn = (k) => q(`[data-kc="${k}"]`);
    const selects = root.querySelectorAll("select");
    const range = q("input"),
      play = btn("play");
    let state = initial();
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      disposed = false,
      id;

    function sync() {
      clearTimeout(id);
      if (disposed) return;
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.dataset.playing = String(playing);
      play.dataset.active = String(playing);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      id = setTimeout(
        () => {
          state.frame = (state.frame + 1) % phases.length;
          render();
        },
        state.frame === limit ? 5200 : 3400
      );
    }
    function render(manual = false) {
      if (manual) playing = false;
      const view = draw(name, state, zh);
      const status = `${state.frame + 1}/${limit + 1} · ${phases[state.frame]}`;
      range.value = state.frame;
      range.setAttribute("aria-valuetext", status);
      q(".kc-range b").textContent = status;
      choices.forEach((_, i) => btn("case" + i).setAttribute("aria-pressed", String(state[key] === i)));
      selects.forEach((select) => (select.value = String(state[select.dataset.field])));
      q(".kc-plot").innerHTML = view.svg;
      q(".kc-figures").innerHTML = view.pairs
        .map(([title, val]) => `<div>${title}<b>${val}</b></div>`)
        .join("");
      q(".kc-caption").textContent = view.note;
      root.dataset.verdict =
        state.frame !== limit ? "" : name === "trace" && state.mode === 3 ? "error" : "done";
      if (manual) q(".kc-live").textContent = [status, view.spoken, view.note].join(". ");
      sync();
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      if (playing && state.frame === limit) state.frame = 0;
      render(!playing);
    };
    btn("reset").onclick = () => {
      state = initial();
      render(true);
    };
    for (const [key, delta] of [
      ["prev", -1],
      ["next", 1],
    ]) {
      btn(key).onclick = () => {
        state.frame = (state.frame + delta + phases.length) % phases.length;
        render(true);
      };
    }
    range.onpointerdown = pause;
    range.oninput = () => {
      state.frame = Number(range.value);
      render(true);
    };
    choices.forEach(
      (_, i) =>
        (btn("case" + i).onclick = () => {
          state[key] = i;
          if (key === "mode") state.frame = limit;
          render(true);
        })
    );
    selects.forEach((select) => {
      select.onfocus = pause;
      select.onchange = () => {
        state[select.dataset.field] = Number(select.value);
        render(true);
      };
    });
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const onMotion = () => {
      if (motion.matches) pause();
    };
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", sync);
    render();
    globalThis.EasyScenes?.register(root, {
      read: () => name === "heads"
        ? [state.frame, state.n, state.batch, state.query]
        : [state.frame, state.mode],
      valid: ([x, a, b, query]) =>
        x >= 0 && x <= limit && (name === "heads"
          ? lengths.includes(a) && batches.includes(b) && query >= 0 && query < 8
          : a >= 0 && a < choices.length),
      restore: ([frame, a, batch, query]) => {
        if (name === "heads") Object.assign(state, { frame, n: a, batch, query });
        else Object.assign(state, { frame, mode: a });
        render(true);
      },
    });
    observer.observe(root);
    return () => {
      disposed = true;
      clearTimeout(id);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", onMotion);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-kvcache]"), mount).filter(Boolean);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
