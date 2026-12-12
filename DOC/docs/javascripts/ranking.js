(function rankingLesson() {
  "use strict";
  // Grade labels are reserved for the evaluator and the explicit oracle comparison.
  const all = [..."ABCDEFG"];
  const retrieval = [..."ABCDGFE"];
  const books = {
    A: { theme: "sky", score: 100, grade: 2 },
    B: { theme: "sky", score: 95, grade: 2 },
    C: { theme: "sky", score: 90, grade: 1 },
    D: { theme: "sky", score: 85, grade: 1 },
    E: { theme: "sky", score: 80, grade: 1 },
    F: { theme: "sea", score: 70, grade: 3 },
    G: { theme: "food", score: 20, grade: 0 },
  };
  const order = (ids, field) =>
    [...ids].sort((a, b) => books[b][field] - books[a][field] || a.charCodeAt(0) - b.charCodeAt(0));
  const hits = (ids) => ids.filter((id) => books[id].grade > 0).length;
  const themes = (ids) => new Set(ids.map((id) => books[id].theme)).size;
  const gain = (y, linear) => linear ? y : 2 ** y - 1;
  function terms(ids, linear) {
    return ids.slice(0, 5).map((id, i) => {
      const g = gain(books[id].grade, linear), weight = 1 / Math.log2(i + 2);
      return { id, g, weight, value: g * weight };
    });
  }
  function measure(ids, linear = false, universe = all) {
    const sum = (row) => row.reduce((s, term) => s + term.value, 0);
    const row = terms(ids, linear);
    const ideal = order(universe, "grade").slice(0, 5);
    const dcg = sum(row), idcg = sum(terms(ideal, linear));
    return { row, ideal, dcg, idcg, ndcg: idcg ? dcg / idcg : null };
  }
  function retrieve(m, oracle = false) {
    const pool = retrieval.slice(0, m);
    const sorted = order(pool, oracle ? "grade" : "score");
    const shown = sorted.slice(0, 5);
    const count = hits(pool);
    return {
      pool, sorted, shown, count, total: hits(all),
      ceiling: Math.min(shown.length, count), actual: hits(shown),
      rank: sorted.indexOf("F") + 1,
    };
  }
  function place(rank, linear = false) {
    const ids = order(all, "score").filter((id) => id !== "F");
    ids.splice(rank - 1, 0, "F");
    return { ids, ...measure(ids, linear) };
  }
  function rerank(percent, pool = all) {
    const chosen = [], steps = [];
    while (chosen.length < Math.min(5, pool.length)) {
      const offers = pool.filter((id) => !chosen.includes(id)).map((id) => {
        // Binary maximum similarity. Repeating the same topic never doubles the penalty.
        const same = chosen.some((j) => books[j].theme === books[id].theme);
        // Integer ten-thousandths make the B/F tie at 80% exact.
        const bonus = percent * books[id].score;
        const penalty = same ? (100 - percent) * 100 : 0;
        return { id, same, bonus, penalty, net: bonus - penalty };
      });
      offers.sort((a, b) =>
        b.net - a.net || books[b.id].score - books[a.id].score ||
        a.id.charCodeAt(0) - b.id.charCodeAt(0),
      );
      const win = offers[0];
      chosen.push(win.id);
      steps.push({ offers, win, chosen: [...chosen], themes: themes(chosen) });
    }
    return { chosen, steps, ...measure(chosen) };
  }

  const fmt = (v, n = 3) => v.toFixed(n).replace("-", "−");
  const mm = (n) => fmt(n / 10000, 4);
  const label = (x, y, content, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${content}</text>`;
  const rect = (x, y, w, h, cls, r = 2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="rk-${cls}"/>`;
  const svg = (height, body, alt) =>
    `<svg role="img" aria-label="${alt}" viewBox="0 0 300 ${height}">${body}</svg>`;
  const covers = {
    sky: '<path d="M1 27 Q-5 36 7 37 A8 8 0 1 1 1 27Z" fill="currentColor"/><path d="M6 26v6M3 29h6" stroke="currentColor" stroke-width="1.6"/>',
    sea: '<path d="M-10 30q4-5 9 0t10 0M-10 36q4-5 9 0t10 0" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    food: '<circle cx="0" cy="33" r="7.3" fill="currentColor"/><path d="M-2 30h.2M3 33h.2M-2 36h.2" stroke="var(--rk-food)" stroke-width="3" stroke-linecap="round"/>',
  };
  // Covers have a common 34 × 46 footprint. The letter and illustration survive
  // greyscale printing. The first row fits seven of them even on a narrow screen.
  function cover(id, x, y, cls = "") {
    const theme = books[id].theme;
    return `<g transform="translate(${x} ${y})" class="rk-cover rk-${theme} ${cls}" data-book="${id}">
      ${rect(-17, 0, 34, 46, "binding", 4)}
      <path d="M-11 1v42" stroke="currentColor" stroke-width="1.7" opacity=".38"/>
      <path d="M-12 43h26" stroke="currentColor" stroke-width="2"/>
      <g transform="translate(2 0)">${label(0, 20, id)}${covers[theme]}</g></g>`;
  }
  const badge = (name, value) => `<span>${name}<b>${value}</b></span>`;
  function poolFrame(m, mode, t) {
    const f = retrieve(m, mode === 1);
    const field = mode ? "grade" : "score";
    const heading = mode ? t("读者等级 y · 仅供对照", "Reader grade y · oracle only")
                         : t("模型分 · 满分 100", "Model score · out of 100");
    const inputs = retrieval.map((id) => `${id} ${books[id][field]}`).join(", ");
    const title = t("候选 ", "Candidates ") + f.pool.join(" ") +
      t("。前五 ", ". Top five ") + f.shown.join(" ");
    let g = "";
    retrieval.forEach((id, i) => {
      const x = 24 + 42 * i, j = f.shown.indexOf(id);
      if (j >= 0) {
        const u = 30 + j * 60;
        const d = `M${x} 76V92C${x} 113 ${u} 102 ${u} 123`;
        g += `<path d="${d}" data-route="${id}" class="rk-link rk-${books[id].theme}"/>
          <path d="${d}" class="rk-pulse"/>`;
      } else if (i < m) {
        g += `<path d="M${x} 76v3m-5 3 10 10m0-10-10 10" class="rk-stop" data-drop="${id}"/>`;
      }
    });
    g += rect(m * 42 + 1.5, 3, 3, 70, "gate", 1.5);
    retrieval.forEach((id, i) => {
      const x = 24 + 42 * i;
      g += cover(id, x, 5, i < m ? "" : "rk-missing") + label(x, 69, books[id][field]);
    });
    f.shown.forEach((id, i) => {
      const x = 30 + 60 * i;
      g += cover(id, x, 125) + label(x, 190, "#" + (i + 1));
    });
    const note = !f.rank
      ? t("F 在竖线外。只换排序方法找不回它。", "F is outside the gate. Reordering cannot bring it back.")
      : f.rank > 5
        ? t("F 排第 6。E 的 80 分超过 F 的 70 分，抢走最后一格。", "F ranks 6th. E scores 80 to F’s 70 and takes the last slot.")
        : mode
          ? t("如果早知每本书的真实等级，F 就能排第一。", "With access to reader grades, F would come first.")
          : t("F 排第 5。它的分数超过 G，刚好能留下。", "F ranks 5th. Its score beats G, just enough to stay.");
    return {
      heading,
      image: svg(200, g, heading + ". " + inputs + ". " + title),
      stats: badge(t("候选命中", "Pool hits"), f.count + "/" + f.total) +
        badge(t("最多命中", "Hit limit"), f.ceiling + "/" + f.total) +
        badge(t("前五命中", "Top 5 hits"), f.actual + "/" + f.total),
      note,
      status: `${title}. ${f.count}/${f.total}, ${f.ceiling}/${f.total}, ${f.actual}/${f.total}. ${note}`,
    };
  }
  function discountFrame(rank, mode, t) {
    const linear = mode === 1;
    const f = place(rank, linear);
    const unit = 76 / gain(3, linear);
    let g = "";
    const description = [];
    f.row.forEach(({ id, g: value, weight, value: contribution }, i) => {
      const x = 30 + i * 60, h = unit * contribution;
      g += cover(id, x, 4) + label(x, 69, value) + label(x, 91, "×" + fmt(weight, 2));
      g += rect(x - 16, 179 - weight * 76, 32, weight * 76, "track");
      g += rect(x - 16, 179 - h, 32, h, "amount rk-" + books[id].theme);
      g += label(x, 200, fmt(contribution, 2));
      description.push(`${id} ${value} × ${fmt(weight)} ≈ ${fmt(contribution)}`);
    });
    const heading = t("增益 × 折扣 → 各位置得分", "Gain × discount → points");
    const note = rank > 5
      ? t("F 还在榜外。前五本里，E 拿到最后一格的分数。", "F is below the cutoff. E collects the points for slot 5.")
      : t("F 的贡献 ", "F contributes ") + gain(3, linear) +
        " × " + fmt(f.row[rank - 1].weight, 4) + " ≈ " + fmt(f.row[rank - 1].value) +
        t("。E 在榜外。", ". E drops out.");
    return {
      heading,
      image: svg(210, g, heading + ". " + description.join(", ")),
      stats: badge("DCG", fmt(f.dcg)) + badge("IDCG", fmt(f.idcg)) + badge("nDCG", fmt(f.ndcg)),
      note,
      status: `${f.ids.slice(0, 5).join(" ")}. ${note} DCG ${fmt(f.dcg)}, IDCG ${fmt(f.idcg)}, nDCG ${fmt(f.ndcg)}.`,
    };
  }
  const weights = [100, 80, 75, 50];
  function mmrFrame(rank, mode, t) {
    const f = rerank(weights[mode]);
    const { chosen, offers, win, themes: count } = f.steps[rank - 1];
    let g = "";
    for (let j = 0; j < 5; j++) {
      const x = 30 + 60 * j;
      g += chosen[j] ? cover(chosen[j], x, 4, j === rank - 1 ? "rk-new" : "")
                     : rect(x - 17, 4, 34, 46, "slot", 4) + label(x, 33, j + 1);
    }
    g += rect(60 * (rank - 1) + 10, 54, 40, 3, "gate");
    const zero = 122, scale = 90 / 10000;
    g += rect(zero - 0.75, 65, 1.5, 7 * 27, "axis");
    const description = [];
    all.forEach((id, j) => {
      const offer = offers.find((o) => o.id === id), y = 79 + 27 * j;
      if (id === win.id) g += rect(1, y - 13, 298, 26, "chosen", 5);
      g += label(12, y + 5.5, id) + label(68, y + 5.5, fmt(books[id].score / 100, 2), "end");
      if (!offer) {
        g += label(294, y + 5.5, t("已选 ", "Picked ") + "#" + (chosen.indexOf(id) + 1), "end");
        return;
      }
      const x = zero + scale * offer.net, penalty = scale * offer.penalty;
      g += rect(zero, y - 6, scale * offer.bonus, 12, "plus");
      g += rect(zero - penalty, y - 6, penalty, 12, "minus");
      g += `<polygon class="rk-pin" data-id="${id}" style="--rk-dx:${zero - x}px" points="${x},${y - 7} ${x + 5},${y} ${x},${y + 7} ${x - 5},${y}"/>`;
      g += label(294, y + 5.5, mm(offer.net), "end");
      description.push(`${id} ${mm(offer.bonus)} − ${mm(offer.penalty)} = ${mm(offer.net)}`);
    });
    const heading = t("左减重复，右加相关，◆ 为净分", "Left − repeat · right + match · ◆ net");
    const trail = chosen.join(" ");
    const calc = `${win.id} · ${mm(win.bonus)} − ${mm(win.penalty)} = ${mm(win.net)}`;
    const note = win.id === "G"
      ? t("G 没有重复惩罚，却是读者没兴趣的书。", "G avoids the penalty, even though the reader gave it grade 0.")
      : rank === 2 && weights[mode] === 80
        ? t("B 和 F 同分，模型分较高的 B 先上。", "B and F tie. B has the higher original score.")
        : rank === 1
          ? t("还没选书，所有书的惩罚都是 0。", "The list is empty, so all penalties are 0.")
          : rank === 5
            ? t("前五 ", "Top five ") + trail
            : t("每次选完一本，都要重新检查哪些主题重复了。", "Check which themes repeat after every pick.");
    const result = rank === 5 ? fmt(f.ndcg) : "—";
    return {
      heading,
      image: svg(261, g, trail + ". " + description.join(", ")),
      stats: badge(t("本次入选", "Pick"), win.id) + badge(t("主题数", "Themes"), count) + badge("nDCG@5", result),
      note: `<div class="rk-math">${calc}</div>${note}`,
      status: trail + ". " + calc + ". " + t("主题数 ", "Themes ") + count + ". " + note +
        (rank === 5 ? " nDCG " + result : ""),
    };
  }
  function config(kind, t) {
    return {
      pool: {
        title: t("候选与前五", "Pool to top five"), label: t("候选数", "Pool size"),
        options: t(["按模型分", "按读者等级"], ["Model score", "Reader grade"]),
        min: 5, max: 7, start: 5, initial: 0, draw: poolFrame,
      },
      discount: {
        title: t("移动 F", "Move F"), label: t("F 名次", "F rank"),
        options: t(["指数增益", "线性增益"], ["Exponential", "Linear"]),
        min: 1, max: 6, start: 6, initial: 0, draw: discountFrame,
      },
      mmr: {
        title: t("逐本重排", "Rerank"), label: t("第几本", "Slot"),
        options: weights.map((n) => "λ " + fmt(n / 100, 2)),
        min: 1, max: 5, start: 2, initial: 2, draw: mmrFrame,
      },
    }[kind];
  }

  function mount(root) {
    if (root.dataset.ready === "ranking") return;
    const t = (cn, en) => document.documentElement.lang.startsWith("zh") ? cn : en;
    const kind = root.dataset.ranking;
    const o = config(kind, t);
    if (!o) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused;
    let visible = false, page = true, timer, step = o.start, mode = o.initial;
    const btn = (name, text) => `<button type="button" class="rk-${name}">${text}</button>`;
    root.innerHTML = `<div class="rk-head"><strong>${o.title}</strong><div>
        ${btn("play", "")}${btn("reset", t("复位", "Reset"))}</div></div>
      <div class="rk-modes" role="group" aria-label="${o.title}">
        ${o.options.map((v) => btn("mode", v)).join("")}</div>
      <div class="rk-tools">${btn("prev", "−")}
        <label><span></span><input type="range" min="${o.min}" max="${o.max}" step="1" aria-label="${o.label}"></label>
        ${btn("next", "+")}</div>
      <div class="rk-body"><div><div class="rk-heading"></div><div class="rk-figure"></div></div>
        <div class="rk-detail"><div class="rk-stats"></div><div class="rk-note"></div></div></div>
      <span class="rk-status" role="status" aria-live="polite"></span>`;
    root.dataset.ready = "ranking";
    const get = (key) => root.querySelector(".rk-" + key);
    const button = get("play"), input = root.querySelector("input");
    const modes = [...root.querySelectorAll(".rk-mode")];
    const prev = get("prev"), next = get("next");
    prev.setAttribute("aria-label", t("减一", "Decrease by one"));
    next.setAttribute("aria-label", t("加一", "Increase by one"));
    function draw(speak = false) {
      const frame = o.draw(step, mode, t);
      const name = o.label + " " + step;
      input.value = step;
      input.setAttribute("aria-valuetext", name);
      root.querySelector("label span").textContent = name;
      modes.forEach((el, i) => el.setAttribute("aria-pressed", String(i === mode)));
      prev.setAttribute("aria-disabled", String(step === o.min));
      next.setAttribute("aria-disabled", String(step === o.max));
      get("heading").textContent = frame.heading;
      get("figure").innerHTML = frame.image;
      get("stats").innerHTML = frame.stats;
      get("note").innerHTML = frame.note;
      if (speak) get("status").textContent = `${o.options[mode]}. ${name}. ${frame.status}`;
    }
    function sync() {
      clearInterval(timer);
      button.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      button.dataset.playing = String(playing);
      const run = playing && visible && page && !document.hidden;
      root.classList.toggle("rk-running", run);
      if (run) timer = setInterval(() => {
        if (!root.isConnected) { clearInterval(timer); return; }
        step = kind === "discount"
          ? step > o.min ? step - 1 : o.max
          : step < o.max ? step + 1 : o.min;
        draw();
      }, 3000);
    }
    function pause() { playing = false; sync(); }
    function manual(value) {
      pause();
      step = Math.max(o.min, Math.min(o.max, value));
      draw(true);
    }
    button.onclick = () => { playing = !playing; sync(); };
    get("reset").onclick = () => { mode = o.initial; manual(o.start); };
    input.onpointerdown = pause;
    input.oninput = () => manual(Number(input.value));
    prev.onclick = () => manual(step - 1);
    next.onclick = () => manual(step + 1);
    modes.forEach((el, i) => { el.onclick = () => { mode = i; manual(step); }; });
    root.addEventListener("focusin", (ev) => { if (ev.target !== button && playing) pause(); });
    reduced.addEventListener("change", pause);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", () => { page = false; sync(); });
    window.addEventListener("pageshow", () => { page = true; sync(); });
    new IntersectionObserver(([event]) => { visible = event.isIntersecting; sync(); }).observe(root);
    draw();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => [step, mode],
      valid: ([v,m]) => v>=o.min && v<=o.max && m>=0 && m<modes.length,
      restore: ([v,m]) => { mode=m; manual(v); },
    });
  }

  if (typeof module !== "undefined") module.exports = {
    all, books, retrieval, retrieve, measure, place, rerank, weights, config, mount,
  };
  if (typeof document !== "undefined") document.querySelectorAll("[data-ranking]").forEach(mount);
})();
