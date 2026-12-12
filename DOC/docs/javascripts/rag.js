(function ragLesson() {
  "use strict";
  const texts = [
    [
      "A",
      "周日，星光馆纸飞机课 09:00 开始，请自带剪刀。",
      "Sunday at Starlight Hall. The paper plane class starts at 09:00. Bring scissors.",
      "09:00",
      "scissors",
    ],
    [
      "B",
      "周六，星光馆纸飞机课 10:00 开始。",
      "Saturday at Starlight Hall. The paper plane class starts at 10:00.",
      "10:00",
      null,
    ],
    [
      "C",
      "周六，星光馆纸飞机课请备好一张 A4 纸。",
      "Saturday at Starlight Hall. For the paper plane class, pack one sheet of A4 paper.",
      null,
      "A4",
    ],
    [
      "D",
      "周六，星光馆风筝课 14:00 开始，请自带彩笔。",
      "Saturday at Starlight Hall. The kite class starts at 14:00. Bring markers.",
      "14:00",
      "markers",
    ],
    [
      "E",
      "周六，星光馆咖啡角 08:00 开始营业。",
      "Saturday at Starlight Hall. Café service starts at 08:00.",
      "08:00",
      null,
    ],
  ];
  const terms = {
    zh: ["星光馆", "周六", "纸飞机", "开始", "自带"],
    en: ["Starlight Hall", "Saturday", "paper plane", "starts", "bring"],
  };
  const gold = { time: { id: "B", value: "10:00" }, item: { id: "C", value: "A4" } };
  const presets = [
    [4, 2, true],
    [3, 2, true],
    [4, 2, false],
    [4, 4, false],
    [1, 1, false],
  ];
  function corpus(lang) {
    return texts.map(([id, zh, en, time, item]) => {
      const passage = lang === "zh" ? zh : en;
      const bits = terms[lang].map((word) => Number(passage.toLowerCase().includes(word.toLowerCase())));
      return {
        id,
        passage,
        time,
        item,
        bits,
        score: bits.reduce((a, b) => a + b),
        matches: bits.slice(0, 3).every(Boolean),
      };
    });
  }
  const ids = (docs) => docs.map((d) => d.id).join("");
  const hits = (docs) => Object.values(gold).filter((g) => docs.some((d) => d.id === g.id)).length;
  // Break ties by ID before and after reranking. No reference answers enter the scoring rule.
  function retrieve(k, m, rerank, lang = "en") {
    const docs = corpus(lang);
    const order = (a, b) => b.score - a.score || a.id.localeCompare(b.id);
    const ranked = [...docs].sort(order);
    const candidates = ranked.slice(0, k);
    const sorted = candidates
      .map((d) => {
        const bonus = rerank && d.matches ? 2 : 0;
        return { ...d, bonus, score: d.score + bonus };
      })
      .sort(order);
    return { docs, ranked, candidates, sorted, context: sorted.slice(0, m) };
  }

  // Extraction reads only the context. The independent checker sees the answer key.
  function extract(context, rule) {
    return ["time", "item"].map((field) => {
      const source = context.find((d) => (rule === "first" || d.matches) && d[field] !== null);
      if (!source) return { field, value: null, source: null, citation: null };
      const cite = rule === "misplace" ? context[0] : source;
      return { field, value: source[field], source: source.id, citation: cite.id };
    });
  }
  function verify(context, claims) {
    const checked = claims.map((claim) => {
      const { field, value, citation } = claim;
      const ref = context.find((d) => d.id === citation);
      const stated = value !== null;
      const correct = stated && value === gold[field].value;
      const supported = Boolean(stated && ref?.matches && ref[field] === value);
      const reason = !stated
        ? "blank"
        : !ref
          ? "absent"
          : !ref.matches
            ? "scope"
            : ref[field] === null
              ? "missing"
              : supported
                ? "ok"
                : "conflict";
      return { ...claim, stated, correct, supported, reason };
    });
    const count = (key) => checked.filter((c) => c[key]).length;
    return { checked, correct: count("correct"), supported: count("supported"), stated: count("stated") };
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = { terms, gold, presets, corpus, ids, hits, retrieve, extract, verify };
  if (typeof document === "undefined") return;

  const language = () => (document.documentElement.lang.startsWith("zh") ? "zh" : "en");
  const tr = (zh, en) => (language() === "zh" ? zh : en);
  const join = (docs) => docs.map((d) => d.id).join(" → ");
  const goldId = (id) => Object.values(gold).some((g) => g.id === id);
  const choose = (label, key, items) =>
    `<label>${label}<select name="${key}">${items.map(([value, title]) => `<option value="${value}">${title}</option>`).join("")}</select></label>`;
  const numbers = (n) => Array.from({ length: n }, (_, i) => [i + 1, i + 1]);
  const metric = (name, score) => `<div>${name}<b>${score}</b></div>`;
  const show = (value) =>
    ({
      A4: tr("一张 A4 纸", "One sheet of A4 paper"),
      scissors: tr("剪刀", "Scissors"),
      markers: tr("彩笔", "Markers"),
    })[value] ||
    value ||
    tr("资料不足", "Insufficient evidence");
  function highlight(passage) {
    const regex = new RegExp("(" + terms[language()].join("|") + ")", "gi");
    return passage.replace(regex, "<mark>$1</mark>");
  }

  const validSettings = (k, m, boost) =>
    k >= 1 && k <= texts.length && m >= 1 && m <= texts.length && (boost === 0 || boost === 1);

  function rankScene(root, send) {
    const headings = tr(
      ["按词组打分", "截取候选", "只在候选里重排", "装入上下文"],
      ["Count matching phrases", "Keep the top candidates", "Rerank the shortlist", "Fill the context"]
    );
    const headers = tr(["馆", "周六", "纸飞机", "开始", "自带"], ["Hall", "Sat", "Plane", "Starts", "Bring"]);
    const docs = corpus(language());
    root.innerHTML = `<div class="rg-options">
      ${choose(tr("候选 K", "Pool K"), "k", numbers(5))}
      ${choose(tr("容量 M", "Slots M"), "m", numbers(5))}
      ${choose(tr("重排", "Rerank"), "rerank", [
        [1, tr("开", "On")],
        [0, tr("关", "Off")],
      ])}
    </div>
    <div class="rg-caption"><b></b><div></div></div>
    <div class="rg-grid" role="group" aria-label="${tr("点选一行查看原文", "Choose a row to inspect the passage")}">
      <div class="rg-cols" aria-hidden="true"><b>ID</b>${headers.map((word) => `<span>${word}</span>`).join("")}<b>${tr("分", "Score")}</b></div>
      <div class="rg-board">
        ${docs
          .map(
            (d) => `<button type="button" class="rg-cols rg-row" data-doc="${d.id}">
            <b>${d.id}${goldId(d.id) ? "★" : ""}</b>
            ${d.bits.map((bit) => `<span class="${bit ? "rg-hit" : ""}">${bit ? "1" : "·"}</span>`).join("")}
            <strong></strong><i></i>
        </button>`
          )
          .join("")}
      </div>
    </div>
    <div class="rg-key">${tr("★ 标准证据　·　点一行看原文", "★ Gold evidence · Select a row to read it")}</div>
    <div class="rg-inspect"></div>
    <div class="rg-metrics"></div>
    <div class="rg-transfer"><span></span><button type="button">${tr("到图 2 核对回答 ↓", "Check in Figure 2 ↓")}</button></div>`;
    const q = (selector) => root.querySelector(selector);
    const k = q("[name=k]"),
      m = q("[name=m]"),
      rerank = q("[name=rerank]");
    const controls = [k, m, rerank];
    let selected = "C";
    const settings = () => [Number(k.value), Number(m.value), rerank.value === "1"];
    const reset = () => {
      k.value = 4;
      m.value = 2;
      rerank.value = 1;
      selected = "C";
    };
    function draw(step) {
      const [limit, slots, boost] = settings();
      const result = retrieve(limit, slots, boost, language());
      const { ranked, candidates, sorted, context } = result;
      const order = step === 0 ? docs : step === 1 ? ranked : [...sorted, ...ranked.slice(limit)];
      const actual = join(context);
      const shortlisted = join(candidates);
      const selectedDoc = order.find((d) => d.id === selected);
      const detail = [
        tr(
          "每个词组命中一次加 1 分。星号只用来核对。",
          "Each phrase present earns one point. Stars are for evaluation only."
        ),
        tr(
          `同分按字母排。前 ${limit} 张是 ${shortlisted}。`,
          `Ties go by ID. The top ${limit} are ${shortlisted}.`
        ),
        boost
          ? tr(
              "馆、日期和课程全对的候选加 2 分。灰行不能重新入选。",
              "Candidates matching hall, day and class gain 2. Gray rows stay out."
            )
          : tr("重排已关闭。候选保留原顺序。", "Reranking is off. The original order stays."),
        tr(
          `最多放 ${slots} 张。青色行会交给回答器。`,
          `Up to ${slots} passages fit. Only teal rows reach the reader.`
        ),
      ][step];
      q(".rg-caption b").textContent = headings[step];
      q(".rg-caption div").textContent = detail;
      root.querySelectorAll("[data-doc]").forEach((button) => {
        const id = button.dataset.doc;
        const position = order.findIndex((d) => d.id === id);
        const d = order[position];
        const inContext = step === 3 && ids(context).includes(id);
        const outside = step > 0 && position >= limit;
        const state = step === 0 ? "raw" : outside ? "outside" : inContext ? "selected" : "pool";
        const stateText = {
          raw: tr("待排序", "Unranked"),
          outside: tr("未入候选", "Outside pool"),
          selected: tr("送入上下文", "In context"),
          pool: tr("候选", "Candidate"),
        }[state];
        button.dataset.state = state;
        button.setAttribute("aria-pressed", String(id === selected));
        const annotation = goldId(d.id) ? tr("标准证据。", "Gold evidence. ") : "";
        button.setAttribute(
          "aria-label",
          tr(
            `第 ${position + 1} 行，${id}，${stateText}，得 ${d.score} 分。${annotation}${d.passage}`,
            `Row ${position + 1}, ${id}, ${stateText}, score ${d.score}. ${annotation}${d.passage}`
          )
        );
        button.style.setProperty("--rg-order", position);
        button.querySelector("strong").textContent = d.bonus
          ? `${d.score - d.bonus}→${d.score}`
          : String(d.score);
        button.querySelector("i").style.width = `${(100 * d.score) / 7}%`;
      });
      const breakdown = selectedDoc.bits.join(" + ") + (selectedDoc.bonus ? " + 2" : "");
      q(".rg-inspect").innerHTML =
        `<b>${selectedDoc.id} · ${breakdown} = ${selectedDoc.score}</b><div>${highlight(selectedDoc.passage)}</div>`;
      const poolScore = step >= 1 ? `${hits(candidates)}/2` : "—";
      const contextScore = step === 3 ? `${hits(context)}/2` : "—";
      q(".rg-metrics").innerHTML =
        metric(tr("候选命中", "Gold in pool"), poolScore) +
        metric(tr("上下文命中", "Gold in context"), contextScore);
      q(".rg-transfer span").textContent = step === 3 ? actual : tr("等待装入…", "Context pending…");
      return `${headings[step]}. ${detail} ${selectedDoc.passage} ${breakdown} = ${selectedDoc.score}. ${tr("候选命中", "Gold in pool")} ${poolScore}. ${tr("上下文", "Context")} ${step === 3 ? actual : ""} ${contextScore}`;
    }
    return {
      draw,
      reset,
      headings,
      read: () => [+k.value, +m.value, +rerank.value, docs.findIndex((d) => d.id === selected)],
      valid: ([limit, slots, boost, doc]) =>
        validSettings(limit, slots, boost) && doc >= 0 && doc < docs.length,
      restore([limit, slots, boost, doc]) {
        k.value = String(limit);
        m.value = String(slots);
        rerank.value = String(boost);
        selected = docs[doc].id;
      },
      bind(jump, refresh) {
        controls.forEach((el) => (el.onchange = () => jump(3)));
        const buttons = Array.from(root.querySelectorAll("[data-doc]"));
        buttons.forEach((btn) => {
          btn.onclick = () => {
            selected = btn.dataset.doc;
            refresh();
          };
          btn.onkeydown = (event) => {
            if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const order = (el) => Number(el.style.getPropertyValue("--rg-order"));
            const next = buttons.find(
              (el) => order(el) === (order(btn) + (event.key === "ArrowUp" ? 4 : 1)) % 5
            );
            next.focus();
            next.click();
          };
        });
        q(".rg-transfer button").onclick = () => {
          jump(3);
          send(settings());
        };
      },
    };
  }

  function evidenceScene(root) {
    const headings = tr(
      ["交出原文", "写下两项回答", "核对时间", "核对用品"],
      ["Pass the context", "Draft two answers", "Check the time", "Check the item"]
    );
    const labels = tr(["开始时间", "自带用品"], ["Start time", "What to bring"]);
    const modes = [
      ["misplace", tr("都引第一张", "Cite first")],
      ["strict", tr("核对后引用", "Check scope")],
      ["first", tr("见值就抄", "First value")],
    ];
    root.innerHTML = `<div class="rg-options">
      ${choose(
        tr("上下文", "Context"),
        "context",
        presets.map((p, i) => [i, ids(retrieve(...p).context)])
      )}
      ${choose(tr("回答规则", "Reader"), "rule", modes)}
    </div><div class="rg-caption"><b></b><div></div></div>
    <div class="rg-receipts"></div>
    <div class="rg-pairs">${labels
      .map(
        (l, i) => `<div class="rg-claim">
      <div class="rg-label">${l}</div>
      <b class="rg-answer"></b>
      <div class="rg-gold">${tr("标准", "Gold")}　${show(Object.values(gold)[i].value)} [${Object.values(gold)[i].id}]</div>
      <div class="rg-verdict"></div>
    </div>`
      )
      .join("")}</div>
    <div class="rg-explain"></div><div class="rg-metrics"></div>`;
    const q = (selector) => root.querySelector(selector);
    const contextControl = q("[name=context]"),
      rule = q("[name=rule]");
    let custom = null;
    const presetFor = (sequence) => presets.findIndex((p) => ids(retrieve(...p).context) === sequence);
    function accept(params) {
      const sequence = ids(retrieve(...params).context);
      const existing = presetFor(sequence);
      if (existing >= 0) {
        contextControl.value = String(existing);
        return;
      }
      custom = params;
      let option = contextControl.querySelector('[value="custom"]');
      if (!option) {
        option = document.createElement("option");
        option.value = "custom";
        contextControl.append(option);
      }
      option.textContent = sequence;
      contextControl.value = "custom";
    }
    function reset() {
      contextControl.value = "0";
      rule.value = "misplace";
      contextControl.querySelector('[value="custom"]')?.remove();
      custom = null;
    }
    function draw(step) {
      const settings = contextControl.value === "custom" ? custom : presets[Number(contextControl.value)];
      const { context } = retrieve(...settings, language());
      const result = verify(context, extract(context, rule.value));
      const active = result.checked[step - 2];
      const detail = [
        tr(
          "只看下面这些通知。顺序和内容都会影响回答。",
          "Only these notices reach the reader. Their order can matter."
        ),
        {
          misplace: tr(
            "先核对场次找值，但两项都引用第一张。",
            "Read the right session but attach the first citation to both answers."
          ),
          strict: tr(
            "只读场次相符的通知，引用取值处，找不到就留空。",
            "Check the session. Cite the source of each value and abstain if absent."
          ),
          first: tr(
            "从头找第一个时间和第一种用品，忽略场次。",
            "Copy the first time and item encountered, ignoring the session."
          ),
        }[rule.value],
        tr(
          "按回答中的编号回到原文，检查它能否证明这个时间。",
          "Follow the time citation. Does that passage establish the time?"
        ),
        tr(
          "再检查用品。两个分数分别衡量答对和有据可查。",
          "Now check the item. The scores separate correctness from citation support."
        ),
      ][step];
      q(".rg-caption b").textContent = headings[step];
      q(".rg-caption div").textContent = detail;
      q(".rg-receipts").innerHTML = context
        .map((d) => {
          const cited = d.id === active?.citation;
          const source = d.id === active?.source;
          const label =
            cited && source
              ? tr("取值并引用", "Read + cited")
              : cited
                ? tr("被引用", "Cited")
                : source
                  ? tr("取值处", "Read here")
                  : "";
          return `<div class="rg-slip" data-focus="${cited ? "cite" : source ? "read" : ""}"><b>[${d.id}]</b><div>${label ? `<strong>${label}</strong> ` : ""}${d.passage}</div></div>`;
        })
        .join("");
      root.querySelectorAll(".rg-claim").forEach((box, i) => {
        const v = result.checked[i],
          ready = step >= i + 2;
        box.classList.toggle("rg-now", step === i + 2);
        box.querySelector(".rg-answer").textContent =
          step === 0 ? "…" : show(v.value) + (v.citation ? ` [${v.citation}]` : "");
        const judge = (pass, yes, no) =>
          `<span class="${pass ? "rg-ok" : "rg-no"}">${pass ? "✓" : "×"} ${pass ? yes : no}</span>`;
        box.querySelector(".rg-verdict").innerHTML = ready
          ? judge(
              v.correct,
              tr("答对", "Correct"),
              v.stated ? tr("答错", "Incorrect") : tr("留空", "Skipped")
            ) + judge(v.supported, tr("引用支持", "Supported"), tr("无支持", "Unsupported"))
          : tr("待核对", "Pending");
      });
      const message = active
        ? {
            blank: tr(
              "没有找到场次相符的值。留空可避免猜测，这一项仍未完成。",
              "No matching value. Skipping avoids a guess but leaves one request unmet."
            ),
            absent: tr("引用的通知没有出现在上下文中。", "The cited notice is outside the context."),
            scope: tr(
              `引用了 [${active.citation}]，但日期或课程不符。`,
              `[${active.citation}] is for a different day or class.`
            ),
            missing: tr(
              `值来自 [${active.source}]，引用却指向 [${active.citation}]。后者没提这一项。`,
              `The value came from [${active.source}], but [${active.citation}] never mentions this field.`
            ),
            conflict: tr("引用给出的值与回答不同。", "The cited value differs from the answer."),
            ok: tr(
              `[${active.citation}] 场次一致，原文写明了${show(active.value)}。`,
              `[${active.citation}] matches the session and states “${show(active.value)}”.`
            ),
          }[active.reason]
        : tr(
            "每项各查两件事。答案对吗？引用能证明吗？",
            "Ask twice per field. Is it correct? Does the citation support it?"
          );
      const path = active?.stated
        ? [active.source, active.value === "A4" ? "A4" : show(active.value), active.citation]
        : ["—", "—", "—"];
      const trace = tr(["取值处", "回答值", "引用处"], ["Read from", "Value", "Cited"]);
      const traceText = trace.map((label, i) => label + " " + path[i]).join(" → ");
      q(".rg-explain").innerHTML = `<div class="rg-trace" data-ready="${Boolean(active?.stated)}">
          ${trace.map((label, i) => `<div>${label}<b>${path[i]}</b></div>`).join('<i aria-hidden="true"></i>')}
         </div>${message}`;
      q(".rg-metrics").innerHTML =
        metric(tr("上下文命中", "Gold present"), hits(context) + "/2") +
        metric(tr("答对", "Correct"), step === 3 ? result.correct + "/2" : "—") +
        metric(tr("引用支持", "Supported"), step === 3 ? result.supported + "/2" : "—");
      return [
        headings[step],
        detail,
        join(context),
        q(".rg-pairs").innerText,
        traceText,
        message,
        q(".rg-metrics").innerText,
      ].join(" ");
    }
    return {
      draw,
      reset,
      headings,
      accept,
      // A transferred context stays in the menu even when a preset is selected.
      read: () => [
        contextControl.value === "custom" ? presets.length : +contextControl.value,
        modes.findIndex(([key]) => key === rule.value),
        ...(custom ? custom.map(Number) : [0, 0, 0]),
      ],
      valid: ([context, mode, k, m, boost]) => {
        if (context < 0 || context > presets.length || mode < 0 || mode >= modes.length) return false;
        if (!k) return !m && !boost && context < presets.length;
        return validSettings(k, m, boost) && presetFor(ids(retrieve(k, m, Boolean(boost)).context)) < 0;
      },
      restore([context, mode, k, m, boost]) {
        reset();
        if (k) accept([k, m, Boolean(boost)]);
        if (context < presets.length) contextControl.value = String(context);
        rule.value = modes[mode][0];
      },
      bind(jump) {
        contextControl.onchange = () => jump(3);
        rule.onchange = () => jump(3);
      },
    };
  }

  function mount(root, send) {
    const first = root.dataset.rag === "ranking";
    root.classList.add("rg-lab");
    root.setAttribute("role", "group");
    root.setAttribute(
      "aria-label",
      first ? tr("检索与重排", "Retrieval and reranking") : tr("按引用核对回答", "Checking citations")
    );
    root.innerHTML = `<div class="rg-transport">
      <button type="button" class="rg-play"></button>
      <input type="range" min="1" max="4" step="1" aria-label="${tr("步骤", "Step")}">
      <span></span>
    </div><div class="rg-nav">
      <button type="button" data-delta="-1">${tr("上一步", "Back")}</button>
      <button type="button" data-delta="1">${tr("下一步", "Next")}</button>
      <button type="button" class="rg-reset">${tr("复位", "Reset")}</button>
    </div>
    <div class="rg-scene"></div><div class="rg-sr" aria-live="polite" aria-atomic="true"></div>`;
    const q = (selector) => root.querySelector(selector);
    const scene = first ? rankScene(q(".rg-scene"), send) : evidenceScene(q(".rg-scene"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const play = q(".rg-play"),
      slider = q("input");
    let visible = false,
      playing = !motion.matches && !globalThis.EasyMotion?.paused,
      timer = null,
      step = 0;
    let disposed = false;
    function sync() {
      clearTimeout(timer);
      if (disposed) return;
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      if (!playing || !visible || document.hidden || !root.isConnected) return;
      timer = setTimeout(() => render((step + 1) % 4, false), step === 3 ? 6200 : 4000);
    }
    function render(index, manual = true) {
      if (manual) playing = false;
      step = index;
      slider.value = step + 1;
      slider.setAttribute("aria-valuetext", `${step + 1} / 4 · ${scene.headings[step]}`);
      q(".rg-transport span").textContent = `${step + 1} / 4`;
      const description = scene.draw(step);
      if (manual) q(".rg-sr").textContent = description;
      sync();
    }
    function reset() {
      scene.reset();
      render(0);
    }
    scene.bind(render, () => render(step));
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.oninput = () => render(Number(slider.value) - 1);
    slider.onpointerdown = () => {
      playing = false;
      sync();
    };
    root
      .querySelectorAll("[data-delta]")
      .forEach((b) => (b.onclick = () => render((step + Number(b.dataset.delta) + 4) % 4)));
    q(".rg-reset").onclick = reset;
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const respect = () => {
      if (motion.matches) {
        playing = false;
        sync();
      }
    };
    scene.reset();
    render(0, false);
    globalThis.EasyScenes?.register(root, {
      read: () => [step + 1, ...scene.read()],
      valid: ([x, ...rest]) => x >= 1 && x <= scene.headings.length && scene.valid(rest),
      restore: ([x, ...rest]) => {
        scene.restore(rest);
        render(x - 1, true);
      },
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", respect);
    return {
      accept(params) {
        scene.accept(params);
        render(3);
        root.scrollIntoView({ block: "center", behavior: "instant" });
        q("[name=rule]").focus({ preventScroll: true });
      },
      dispose() {
        disposed = true;
        clearTimeout(timer);
        observer.disconnect();
        motion.removeEventListener("change", respect);
        document.removeEventListener("visibilitychange", sync);
      },
    };
  }
  let widgets = [];
  function init() {
    widgets.forEach((w) => w.dispose());
    widgets = [];
    const ranking = document.querySelector('[data-rag="ranking"]');
    const evidence = document.querySelector('[data-rag="evidence"]');
    const reader = evidence && mount(evidence);
    if (reader) widgets.push(reader);
    if (ranking) widgets.push(mount(ranking, (params) => reader?.accept(params)));
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
