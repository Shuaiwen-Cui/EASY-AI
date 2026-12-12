// A finite grammar lets us enumerate both legal strings and token paths.
(() => {
  "use strict";
  const cards = ["[CAT]", "[CAT]!", "[DOG]", "[DOG]!"];
  const trials = ["[CAT]!", "[DOG]!", "[CAT]?"];
  const stems = ["AT", "OG"];
  const starts = ["[C", "[D"];
  const cnt = (n) => Array.from({ length: n }, (_, i) => i);
  function inspect(s) {
    const fits = cards.filter((card) => card.startsWith(s));
    const next = [...new Set(fits.map((card) => card[s.length] ?? "EOS"))];
    return { text: s, fits, next, stop: fits.includes(s) };
  }
  function vocabulary(remove) {
    const parts = stems.flatMap((v) => [v, v + "]", v + "]!", v + "]?"]);
    return ["[", "C", "D", "!", ...parts, ...(remove ? [] : ["]"])];
  }
  // Find one complete token path, or null if the available vocabulary is insufficient.
  function finish(s, tokens) {
    const { fits, stop } = inspect(s);
    if (stop) return ["EOS"];
    for (const token of tokens) {
      if (!token || !fits.some((card) => card.startsWith(s + token))) continue;
      const tail = finish(s + token, tokens);
      if (tail) return [token, ...tail];
    }
    return null;
  }
  function candidates(branch) {
    const v = stems[branch];
    return [v + "]", v + "]?", v, v + "]!", stems[1 - branch] + "]", "EOS"];
  }
  function trace(prefix, token, tokens) {
    const eos = token === "EOS";
    let s = prefix;
    const steps = eos ? [{ glyph: token, ...inspect(s) }] : [...token].map((glyph) => {
      s += glyph;
      return { glyph, ...inspect(s) };
    });
    const suffix = eos ? (inspect(s).stop ? [] : null) : tokens.includes(token) ? finish(s, tokens) : null;
    const accept = suffix !== null;
    return { prefix, token, steps, suffix, accept, committed: accept ? s : prefix };
  }
  function mass(success, rows) {
    const grid = cnt(10).map((i) => ({
      cat: i < rows,
      cells: cnt(10).map((j) => j < (i < rows ? success : 6)),
    }));
    const cat = rows * success, dog = (10 - rows) * 6;
    const good = cat + dog;
    return { grid, cat, dog, good, local: rows / 10, exact: cat / good };
  }
  const badge = (s, css = "") => '<b class="cgd-badge ' + css + '">' + s + "</b>";
  const code = (s) => '<span class="cgd-code">' + s + "</span>";
  const line = (label, result) => '<div class="cgd-line"><span>' + label + "</span><strong>" + result + "</strong></div>";
  const pc = (x) => Number((x * 100).toFixed(1)) + "%";
  function prefixFrame(length, branch, t) {
    const s = trials[branch].slice(0, length);
    const { fits, next, stop } = inspect(s);
    const match = fits.length;
    const title = t("试写", "Trial") + " · " + (s || t("空串", "Empty"));
    const rows = cards.map((card) => {
      const active = fits.includes(card);
      const marks = [...card].concat("EOS").map((glyph, j) => {
        const css = !active ? "" : j < length ? "cgd-seen" : j === length ? "cgd-new" : "";
        return badge(glyph, css);
      }).join("");
      return '<div class="cgd-card' + (active ? "" : " cgd-out") + '">' +
        '<span class="cgd-mark">' + (active ? "✓" : "×") + "</span>" + marks + "</div>";
    }).join("");
    const verdict = !match ? t("无解", "Dead end") : stop ? t("可结束", "May stop") : t("还要写", "Go on");
    const after = next.join(" / ") || "—";
    const why = !match
      ? t("? 不能接在 ] 后。再补字符也改不了这个问号。", "A ? after ] rules out all four cards. Appending more cannot undo it.")
      : stop && next.length > 1
        ? t("短卡已完整。可以结束，也可以加 !。", "The short card is complete. Stop now or add !.")
        : stop
          ? t("长卡已完整。再写任何字符都会出错。", "The long card is complete. Any extra character would spoil it.")
          : t("只有打勾的行还匹配。橙框是下一步可选的内容。", "Only checked rows still match. Orange outlines mark the next choices.");
    const details = line(t("匹配的卡", "Matches"), match + " / 4") +
      line(t("下一步", "Next"), code(after)) + line("EOS", stop ? "✓" : "×");
    return { title, art: rows, details, why, verdict, summary: [
      title, fits.join(", "), t("下一步 ", "Next ") + after, verdict, why,
    ].join(". ") };
  }

  function tokenFrame(index, branch, remove, t) {
    const prefix = starts[branch], token = candidates(branch)[index - 1];
    const tokens = vocabulary(remove);
    const { steps, accept, committed, suffix } = trace(prefix, token, tokens);
    const last = steps.at(-1);
    const title = t("试接", "Try") + " · " + prefix + " + " + token;
    const header = '<div class="cgd-strip cgd-hdr">' +
      t(["读", "试写后", "匹配", "EOS"], ["Read", "Trial", "Fits", "EOS"]).map((s) => "<span>" + s + "</span>").join("") +
      "</div>";
    const art = header + steps.map((item, j) => {
      const ok = item.glyph === "EOS" ? item.stop : item.fits.length > 0;
      return '<div class="cgd-strip cgd-phase' + (ok ? "" : " cgd-bad") + '" style="--i:' + j + '">' +
        badge(item.glyph, ok ? "cgd-seen" : "cgd-fail") + code(item.text) +
        '<b>' + item.fits.length + '</b><span>' + (item.stop ? "✓" : "×") + "</span></div>";
    }).join("");
    const verdict = accept ? t("放行", "Allow") : t("屏蔽", "Block");
    const trail = accept ? suffix.join(" → ") : "—";
    const why = token === "EOS"
      ? t("EOS 不写字符。当前前缀还不是完整卡片，不能停。", "EOS adds no text. The current prefix is incomplete, so stopping fails.")
      : accept
        ? last.stop
          ? t("整个词元都通过，可以紧接 EOS。", "Every character passed. EOS may follow immediately.")
          : t("还没有写完，词表里有单独的 ] 可以补上。", "The card is unfinished. The vocabulary has a standalone ] to close it.")
        : last.fits.length
          ? t("字符仍匹配，但词表里没有以 ] 开头的词元。整块退回。", "The text still matches but no token starts with ]. Discard the whole trial.")
          : token.endsWith("?")
            ? t("读到 ] 时能停，却不能把同一词元的 ? 切掉。整块退回。", "You could stop after ], but cannot trim ? off this token. Discard the whole trial.")
            : t("第一个字母就走错了。保留原前缀。", "The first letter already breaks the prefix. Keep the original text.");
    const details = line(t("留下的文字", "Text kept"), code(committed)) +
      line(t("一种补法", "One finish"), code(trail));
    const spoken = steps.map((d) => d.text + " · " + d.fits.length + " · EOS " + (d.stop ? "✓" : "×")).join(", ");
    return { title, art, details, why, verdict,
      summary: [title, spoken, verdict, committed, trail, why].join(". ") };
  }

  function massFrame(success, mode, t) {
    const rows = [6, 5, 4][mode];
    const { grid, cat, dog, good, local, exact } = mass(success, rows);
    const title = t("原模型 · 每格 1%", "Base model · 1% per cell");
    const art = '<div class="cgd-grid">' + grid.map((r) =>
      '<div class="cgd-row ' + (r.cat ? "cgd-cat" : "cgd-dog") + '"><b>' + (r.cat ? "C" : "D") + "</b>" +
      r.cells.map((ok, i) => '<i class="' + (ok ? "cgd-live" : "cgd-x") + '" style="--i:' + i + '"></i>').join("") +
      "</div>").join("") + "</div>";
    const catCalc = rows + " × " + success + " = " + cat;
    const dogCalc = (10 - rows) + " × 6 = " + dog;
    const bar = (name, ratio, count) =>
      '<div class="cgd-bar"><strong>' + name + '</strong><div><span class="cgd-cat">C ' + pc(ratio) + '</span>' +
      '<span class="cgd-dog">D ' + pc(1 - ratio) + '</span></div>' +
      '<div class="cgd-total"><i style="--cgd-before:' + (100 * local) + '%;width:' + (100 * ratio) + '%"></i></div>' +
      count + "</div>";
    const details = line("C", catCalc) + line("D", dogCalc) +
      bar(t("逐步屏蔽", "Local mask"), local, "C · " + rows + " / 10") +
      bar(t("只看合法成品", "Whole-card filter"), exact, "C · " + cat + " / " + good);
    const verdict = t("合格 ", "Valid ") + good + " / 100";
    const why = success === 6
      ? t("两种开头的成功率都是 60%。两种算法给猫的份额恰好一样。", "Each branch succeeds 60% of the time. Both methods give cats the same share.")
      : success < 6
        ? t("每一行都能补完，但猫行留下的格子更少。逐步屏蔽偏向猫。", "Every row can finish, but cat rows keep fewer cells. The local mask favors cats.")
        : t("现在猫行留下的格子更多。逐步屏蔽反而偏向狗。", "Cat rows now keep more cells. The local mask favors dogs.");
    return { title, art, details, why, verdict, summary: [title, "C " + catCalc, "D " + dogCalc, verdict,
      t("逐步屏蔽 C ", "Local C ") + pc(local), t("成品 C ", "Whole C ") + cat + "/" + good + " = " + pc(exact), why,
    ].join(". ") };
  }
  function config(kind, t) {
    if (kind === "prefix") return {
      title: t("还能写哪张卡？", "Which cards still fit?"),
      min: 0, max: 6, start: 1, delay: 2400,
      describe: (k) => t("字数 ", "Length ") + k,
      groups: [[t("试写路径", "Trial path"), trials]],
      draw: ([n, m]) => prefixFrame(n, m, t),
    };
    if (kind === "token") return {
      title: t("试读一个词元", "Test one token"),
      min: 1, max: 6, start: 1, delay: 3900,
      describe: (k) => t("词元 ", "Token ") + k + " / 6",
      groups: [
        [t("已写", "Prefix"), starts],
        [t("单独的 ]", "Standalone ]"), t(["有", "无"], ["Yes", "No"])],
      ],
      draw: ([n, m, r]) => tokenFrame(n, m, r, t),
    };
    if (kind === "mass") return {
      title: t("100 格概率", "100 probability cells"),
      min: 1, max: 10, start: 1, delay: 2700,
      describe: (k) => t("C 成功 ", "C valid ") + k * 10 + "%",
      groups: [["P(C)", ["60%", "50%", "40%"]]],
      draw: ([n, m]) => massFrame(n, m, t),
    };
  }
  function mount(root) {
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => zh ? cn : en;
    const kind = root.dataset.constrained, o = config(kind, t);
    if (!o) return () => {};
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const initial = [o.start, ...o.groups.map(() => 0)];
    let state = initial.slice(), timer, visible = false, page = true, alive = true;
    let playing = !media.matches && !globalThis.EasyMotion?.paused;
    const button = (key, label) => '<button type="button" class="cgd-' + key + '">' + label + "</button>";
    root.innerHTML = '<div class="cgd-head"><strong>' + o.title + "</strong><div>" +
      button("play", "") + button("reset", t("复位", "Reset")) + "</div></div>" +
      o.groups.map(([title, items], i) =>
        '<div class="cgd-controls" role="group" aria-label="' + title + '"><span>' + title + "</span>" +
        items.map((name) => button("pick" + i, name)).join("") + "</div>").join("") +
      '<div class="cgd-tools">' + button("prev", "−") +
      '<label><span></span><input type="range" min="' + o.min + '" max="' + o.max + '" step="1"></label>' +
      button("next", "+") + "</div>" +
      (kind === "token" ? '<div class="cgd-deck" role="group" aria-label="' + t("候选词元", "Trial tokens") +
        '">' + candidates(0).map(() => button("candidate", "")).join("") + "</div>" : "") +
      '<div class="cgd-layout" aria-hidden="true"><div><strong class="cgd-title"></strong>' +
      '<div class="cgd-art"></div></div><div class="cgd-side"><div class="cgd-verdict"></div>' +
      '<div class="cgd-data"></div><div class="cgd-note"></div></div></div>' +
      '<div class="cgd-reader" role="status" aria-atomic="true"></div>';
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", o.title);
    const get = (name) => root.querySelector(".cgd-" + name);
    const many = (name) => Array.from(root.querySelectorAll(".cgd-" + name));
    const play = get("play"), reader = get("reader"), slider = root.querySelector("input");
    const prev = get("prev"), next = get("next"), picks = o.groups.map((_, i) => many("pick" + i));
    const deck = many("candidate");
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
      deck.forEach((el, j) => {
        el.textContent = candidates(state[1])[j];
        el.setAttribute("aria-pressed", String(state[0] === j + 1));
      });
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
      root.classList.toggle("cgd-running", running);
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
    deck.forEach((el, j) => { el.onclick = () => jump(j + 1); });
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
    cards, trials, starts, inspect, vocabulary, finish, candidates, trace, mass, config, mount,
  };
  if (typeof document === "undefined") return;
  let dispose = [];
  function init() {
    dispose.forEach((fn) => fn());
    dispose = Array.from(document.querySelectorAll("[data-constrained]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
