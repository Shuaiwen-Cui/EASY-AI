// Every chart uses the same four observed cells. No counterfactual is fitted.
(() => {
  "use strict";

  // Rows are easy/hint, easy/none, hard/hint, hard/none.
  const facts = [
    { easy: true, hint: true, n: 5, y: 4 },
    { easy: true, hint: false, n: 20, y: 12 },
    { easy: false, hint: true, n: 20, y: 8 },
    { easy: false, hint: false, n: 5, y: 1 },
  ];
  const arms = [true, false];
  const sum = (xs) => xs.reduce((s, v) => s + v, 0);
  const total = sum(facts.map((d) => d.n));
  const contrast = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " pp";
  const percent = (n) => n + "%";

  function mix(stage) {
    const rows = arms.map((hint) => {
      const cells = facts.filter((d) => d.hint === hint && (!stage || d.easy === (stage === 1)));
      const y = sum(cells.map((d) => d.y)),
        n = sum(cells.map((d) => d.n));
      return { n, y, rate: (100 * y) / n };
    });
    return { rows, delta: rows[0].rate - rows[1].rate };
  }

  function standardize(step) {
    const rows = arms.map((hint) => {
      const [easy, hard] = facts.filter((d) => d.hint === hint);
      const q = (100 * easy.n) / (easy.n + hard.n) + (hint ? 5 : -5) * step;
      // These are areas on a 100-cell grid, not new observations.
      const left = (q * easy.y) / easy.n,
        right = ((100 - q) * hard.y) / hard.n;
      return { q, left, right, rate: left + right };
    });
    return { rows, delta: rows[0].rate - rows[1].rate };
  }

  // The missing count in each row is a hypothetical number of finishes
  // if everyone in that row saw the opposite screen. Null means unknown.
  const missing = [null, [3, 16, 4, 2], [4, 12, 8, 1], [5, 8, 12, 0], [5, 0, 20, 0], [0, 20, 0, 5]];
  function worlds(step, second) {
    const fill = missing[step]?.slice();
    if (fill && second !== undefined) fill[1] = second;
    const rows = facts.map((d, i) => arms.map((hint) => (d.hint === hint ? d.y : fill ? fill[i] : null)));
    const counts = arms.map((_, i) => (fill ? sum(rows.map((pair) => pair[i])) : null));
    const delta = fill ? (100 * (counts[0] - counts[1])) / total : null;
    return { rows, counts, delta };
  }
  const lo = worlds(4).delta,
    hi = worlds(5).delta;
  const position = (x) => (100 * (x - lo)) / (hi - lo);

  // Named numeric fields keep the DOM stable as the inputs move.
  const field = (name) => `<span data-cs-value="${name}"></span>`;
  const legend = (easy, hard) =>
    `<div class="cs-key"><span class="cs-a">${easy}</span><span class="cs-b">${hard}</span></div>`;
  function createScene(key, zh) {
    const t = (cn, en) => (zh ? cn : en);
    const groups = t(["有提示", "无提示"], ["Hint", "No hint"]);
    const easy = t("简单", "Easy"),
      hard = t("困难", "Hard");
    const delta = t("完成率差", "Gap");
    const result = (label = delta) => `<div class="cs-gap"><span>${label}</span><b>${field("gap")}</b></div>`;
    if (key === "mix") {
      const options = [t("全部", "All"), easy, hard];
      const people = arms
        .map((hint, i) => {
          const tiles = facts
            .filter((d) => d.hint === hint)
            .map((d) =>
              Array.from(
                { length: d.n },
                (_, j) => `<i class="cs-${d.easy ? "a" : "b"} ${j < d.y ? "cs-won" : "cs-open"}"></i>`,
              ).join(""),
            )
            .join("");
          return `<div><strong>${groups[i]}</strong><div class="cs-people">${tiles}</div><span>${field("row" + i)}</span><b class="cs-score">${field("rate" + i)}</b></div>`;
        })
        .join("");
      return {
        title: t("50 个样本的干预与结果", "50 puzzle players"),
        delay: 4000,
        options,
        steps: 3,
        html: legend(easy, hard) + `<div class="cs-pair">${people}</div>` + result(),
        legend: t(
          "实心打勾表示完成，空心表示未完成。只数亮着的格子。",
          "A solid check means finished, an outline unfinished. Count only bright tiles.",
        ),
        frame(step) {
          const { rows, delta: d } = mix(step);
          const values = { gap: contrast(d) };
          const labels = rows.map(({ y, n, rate }, i) => {
            values["row" + i] = `${y} / ${n}`;
            values["rate" + i] = percent(rate);
            return `${groups[i]} ${y}/${n} = ${rate}%`;
          });
          return {
            values,
            vars: {},
            summary: [options[step], ...labels, delta + " " + values.gap].join(" · "),
          };
        },
      };
    }
    if (key === "standardize") {
      const charts = arms
        .map((hint, i) => {
          const [a, b] = facts.filter((d) => d.hint === hint);
          const block = (d, side) =>
            `<div class="cs-section cs-${side}"><div style="height:${percent((100 * d.y) / d.n)}"><b>${field(side + i)}</b></div></div>`;
          return `<div class="cs-area">
          <div class="cs-rate"><strong>${groups[i]}</strong><span>${field("mix" + i)}</span><b>${field("rate" + i)}</b></div>
          <div class="cs-board" style="--cs-q:var(--cs-q${i})">${block(a, "a")}${block(b, "b")}</div>
          <div class="cs-math">${field("calc" + i)}</div></div>`;
        })
        .join("");
      return {
        title: t("把两组调到同一比例", "Balancing the groups"),
        delay: 2400,
        steps: 7,
        slider: t("调整进度", "Mix adjustment"),
        html: legend(t("左边 · 简单", "Left · Easy"), t("右边 · 困难", "Right · Hard")) + charts + result(),
        legend: t(
          "每块宽度是该难度的占比，高度是完成率。每个小格贡献 1 个百分点。",
          "Width shows the share at each difficulty, height the finish rate. Each filled cell contributes 1 pp.",
        ),
        frame(step) {
          const { rows, delta: d } = standardize(step);
          const values = { gap: contrast(d) },
            vars = {};
          const labels = rows.map(({ q, left, right, rate }, i) => {
            const [a, b] = facts.filter((d) => d.hint === arms[i]);
            values["mix" + i] = t(`简单占 ${q}%`, `${q}% easy`);
            values["rate" + i] = percent(rate);
            values["a" + i] = left;
            values["b" + i] = right;
            values["calc" + i] = `${q}% × ${(100 * a.y) / a.n}% + ${100 - q}% × ${(100 * b.y) / b.n}%`;
            vars["q" + i] = percent(q);
            return `${groups[i]} · ${values["mix" + i]} · ${easy} +${left} pp · ${hard} +${right} pp · ${rate}%`;
          });
          return { values, vars, summary: [...labels, delta + " " + values.gap].join(" · ") };
        },
      };
    }
    const options = t(
      ["留白", "同率", "不变", "干扰", "下界", "上界"],
      ["Blanks", "Matched", "Same", "Harm", "Lower", "Upper"],
    );
    const columns = t(["都看", "都不看"], ["All see", "None see"]);
    const descriptions = t(
      [
        "每人只留下一个结果。问号没有观测值。",
        "同一难度下，把已知的完成率用到另一组。",
        "每个人换一张屏幕，结果都不变。",
        "提示分散了一些人的注意力，没人因此受益。",
        "把都看列的空白全填失败，另一列全填成功。",
        "把都看列的空白全填成功，另一列全填失败。",
      ],
      [
        "Only one result per player is observed. The other is missing.",
        "Within each difficulty, copy the observed rates to the other group.",
        "Each player has the same outcome with either screen.",
        "The hint distracts some players and helps nobody.",
        "Fill the first column’s blanks with failures and the second’s with finishes.",
        "Fill the first column’s blanks with finishes and the second’s with failures.",
      ],
    );
    const rowNames = facts.map((d) => [d.easy ? easy : hard, groups[d.hint ? 0 : 1]]);
    const rows = facts
      .map(
        (d, i) => `<div class="cs-row">
      <span>${rowNames[i][0]}<br>${rowNames[i][1]}</span>
      ${arms
        .map(
          (a, j) => `<div class="cs-cell ${d.hint === a ? "cs-fact" : "cs-fill"}"><b>${field("c" + i + j)}</b>
        <div><i style="width:var(--cs-w${i}${j})"></i></div></div>`,
        )
        .join("")}
      </div>`,
      )
      .join("");
    const effect = t("平均效应", "Mean effect");
    return {
      title: t("补上没看见的一半", "Filling in the blanks"),
      delay: 4800,
      steps: options.length,
      options,
      guess: t("第 2 行若都看，几人完成？", "If row 2 all see the hint, how many finish?"),
      legend: t(
        "左侧按实际经历分组。实线是记录，虚线框里只能填假设。",
        "Rows group players by what happened. Solid bars are observed. Dashed boxes hold assumptions.",
      ),
      html:
        `<div class="cs-row cs-heading"><span>${t("原组", "Group")}</span><b>${columns[0]}</b><b>${columns[1]}</b></div>` +
        rows +
        `<div class="cs-row cs-total"><span>${t("完成", "Done")}</span><b>${field("all0")}</b><b>${field("all1")}</b></div>` +
        result(effect) +
        `<div class="cs-axis"><div><i></i></div><span>${contrast(lo)}</span><span>0</span><span>${contrast(hi)}</span></div>`,
      frame(step, second) {
        const { rows, counts, delta: d } = worlds(step, second);
        const values = { gap: d === null ? "?" : contrast(d) },
          vars = { zero: percent(position(0)), marker: percent(position(d ?? 0)) };
        const labels = rows.map((pair, i) => {
          const cells = pair.map((n, j) => {
            values["c" + i + j] = `${n ?? "?"}/${facts[i].n}`;
            vars["w" + i + j] = percent((100 * (n ?? 0)) / facts[i].n);
            return (
              columns[j] +
              " " +
              values["c" + i + j] +
              (arms[j] === facts[i].hint ? t(" 已知", " observed") : t(" 假设", " hypothetical"))
            );
          });
          return [...rowNames[i], ...cells].join(" ");
        });
        const sums = counts.map((n, i) => {
          values["all" + i] = `${n ?? "?"}/${total}`;
          return columns[i] + " " + values["all" + i];
        });
        const guess = rows[1][0],
          edited = guess !== null && guess !== missing[step][1];
        const note = edited
          ? t(
              "只改了第 2 行的假设。其余格子沿用“" + options[step] + "”。",
              "Only row 2 changed. Other rows still use " + options[step] + ".",
            )
          : descriptions[step];
        const label = edited ? t("自定", "Custom") : options[step];
        return {
          values,
          vars,
          guess,
          edited,
          note,
          summary: [label, ...labels, ...sums, effect + " " + values.gap].join(" · "),
        };
      },
    };
  }

  function mount(root) {
    const zh = document.documentElement.lang.startsWith("zh");
    const t = (cn, en) => (zh ? cn : en);
    const scene = createScene(root.dataset.causal, zh);
    const options = scene.options
      ?.map((label, i) => `<button type="button" data-cs-pick="${i}">${label}</button>`)
      .join("");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", scene.title);
    root.innerHTML = `<div class="cs-header"><strong>${scene.title}</strong><div>
      <button type="button" data-cs-play></button><button type="button" data-cs-reset>${t("复位", "Reset")}</button></div></div>
      <div class="cs-body">
      ${options ? `<div class="cs-picks">${options}</div>` : ""}
      <div class="cs-note">${scene.legend}</div>
      <div aria-hidden="true">${scene.html}</div>
      <div class="cs-steps"><button type="button" data-cs-back aria-label="${t("上一步", "Previous step")}">←</button>
      ${scene.slider ? `<input type="range" min="0" max="${scene.steps - 1}" step="1" aria-label="${scene.slider}">` : ""}
      <span data-cs-index></span><button type="button" data-cs-next aria-label="${t("下一步", "Next step")}">→</button></div>
      ${scene.guess ? `<label class="cs-guess"><span>${scene.guess}</span><input type="range" data-cs-guess min="0" max="20" step="1"><b aria-hidden="true" data-cs-count></b></label>` : ""}
      <div class="cs-description" hidden></div>
      <div class="cs-readout" aria-atomic="true"></div></div>`;
    const get = (q) => root.querySelector(q);
    const button = get("[data-cs-play]"),
      range = scene.slider ? get("input") : null;
    const guessInput = scene.guess ? get("[data-cs-guess]") : null;
    const readout = get(".cs-readout"),
      description = get(".cs-description");
    const picks = root.querySelectorAll("[data-cs-pick]");
    const fields = root.querySelectorAll("[data-cs-value]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused;
    let step = 0,
      visible = false,
      alive = true,
      timer,
      second;
    function render() {
      const { values, vars, summary, note, guess, edited } = scene.frame(step, second);
      root.dataset.csStep = String(step);
      for (const [key, v] of Object.entries(vars)) root.style.setProperty("--cs-" + key, v);
      fields.forEach((el) => (el.textContent = values[el.dataset.csValue]));
      picks.forEach((el, i) => el.setAttribute("aria-pressed", String(i === step && !edited)));
      if (guessInput) {
        root.dataset.csEdited = String(edited);
        guessInput.disabled = guess === null;
        guessInput.value = guess ?? 0;
        guessInput.setAttribute("aria-valuetext", values.c10);
        get("[data-cs-count]").textContent = values.c10;
      }
      get("[data-cs-index]").textContent = `${step + 1} / ${scene.steps}`;
      if (range) {
        range.value = step;
        range.setAttribute("aria-valuetext", groupsText());
      }
      function groupsText() {
        return t("有提示 ", "Hint ") + values.mix0 + " · " + t("无提示 ", "No hint ") + values.mix1;
      }
      description.hidden = !note;
      description.textContent = note || "";
      readout.textContent = summary;
    }
    function sync() {
      clearTimeout(timer);
      button.dataset.playing = String(playing);
      button.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      readout.setAttribute("aria-live", playing ? "off" : "polite");
      if (!alive || !playing || !visible || document.hidden) return;
      timer = setTimeout(() => {
        second = undefined;
        step = (step + 1) % scene.steps;
        render();
        sync();
      }, scene.delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    function seek(target) {
      pause();
      second = undefined;
      step = (target + scene.steps) % scene.steps;
      render();
    }
    button.onclick = () => {
      playing = !playing;
      sync();
    };
    get("[data-cs-reset]").onclick = () => seek(0);
    get("[data-cs-back]").onfocus = get("[data-cs-next]").onfocus = pause;
    get("[data-cs-back]").onclick = () => seek(step - 1);
    get("[data-cs-next]").onclick = () => seek(step + 1);
    picks.forEach((el, i) => {
      el.onclick = () => seek(i);
      el.onfocus = pause;
    });
    if (range) {
      range.onpointerdown = range.onfocus = pause;
      range.oninput = () => seek(+range.value);
    }
    if (guessInput) {
      guessInput.onpointerdown = guessInput.onfocus = pause;
      guessInput.oninput = () => {
        pause();
        second = +guessInput.value;
        render();
      };
    }
    const observer = new IntersectionObserver((entries) => {
      if (!alive) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    globalThis.EasyScenes?.register(root, {
      // At step 0 the counterfactual is unknown. Zero is a real guess on later steps.
      read: () => guessInput ? [step, second ?? missing[step]?.[1] ?? -1] : [step],
      valid: ([s, guess]) =>
        s >= 0 && s < scene.steps &&
        (!guessInput || (s === 0 ? guess === -1 : guess >= 0 && guess <= facts[1].n)),
      restore([s, guess]) {
        pause();
        step = s;
        second = s === 0 ? undefined : guess;
        render();
      },
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", pause);
    };
  }
  if (typeof module !== "undefined") module.exports = { facts, mix, standardize, worlds, createScene };
  if (typeof document === "undefined") return;
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-causal]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
