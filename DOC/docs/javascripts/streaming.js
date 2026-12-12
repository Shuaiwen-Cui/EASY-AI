(function streaming() {
  "use strict";

  // A null summary is the identity, including a tile masked at every position.
  function summarize(scores, values) {
    const m = Math.max(...scores);
    if (m === -Infinity) return null;
    const w = scores.map((s) => Math.exp(s - m));
    return { m, l: w.reduce((s, x) => s + x, 0), u: w.reduce((s, x, i) => s + x * values[i], 0) };
  }

  function rescale(block, m) {
    const factor = Math.exp(block.m - m);
    return { m, l: factor * block.l, u: factor * block.u, factor };
  }

  function merge(a, b) {
    if (!a || !b) return a || b;
    const m = Math.max(a.m, b.m);
    const left = rescale(a, m),
      right = rescale(b, m);
    return { m, l: left.l + right.l, u: left.u + right.u };
  }

  // Two visible tiles let the reader compare both sets of units side by side.
  function example(mask = true, shift = 0) {
    const scores = [1, -1, 2, 4].map((x) => x / Math.sqrt(2) + shift);
    if (mask) scores[3] = -Infinity;
    const values = [2, 0, 1, 9];
    const a = summarize(scores.slice(0, 2), values.slice(0, 2));
    const b = summarize(scores.slice(2), values.slice(2));
    const total = merge(a, b);
    return {
      scores,
      values,
      local: [a, b],
      scaled: [rescale(a, total.m), rescale(b, total.m)],
      total,
      output: total.u / total.l,
      wrong: (a.u + b.u) / (a.l + b.l),
    };
  }

  // Count score slots only. Each square is one tile, including its own scratch space.
  function tileAt(n, side, index) {
    const width = n / side;
    const slots = side * side;
    return {
      width,
      steps: width * width,
      row: Math.floor(index / width) + 1,
      col: (index % width) + 1,
      stored: (index + 1) * slots,
      scratch: slots,
    };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { summarize, merge, example, tileAt };
  if (typeof document === "undefined") return;

  const tr = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
  const fmt = (x) => (x === -Infinity ? "−∞" : x.toFixed(4).replace("-", "−"));
  const kib = (slots) => `${(slots * 2) / 1024} KiB`;

  function select(label, name, items) {
    return `<label>${label} <select name="${name}">${items.map(([value, title]) => `<option value="${value}">${title}</option>`).join("")}</select></label>`;
  }

  function rowScene(root) {
    const names = tr(["小猫", "正在", "追", "球"], ["Cat", "is", "chasing", "ball"]);
    const tiles = ["A", "B"];
    const stages = tr(
      ["收下 A 块", "单独算 B 块", "统一指数的基准", "合并两块", "最后再除"],
      ["Summarize A", "Compute B separately", "Align the scales", "Add the blocks", "Divide once"]
    );
    root.innerHTML = `<div class="st-options">
      ${select(tr("因果掩码", "Causal mask"), "mask", [
        [1, tr("开", "On")],
        [0, tr("关", "Off")],
      ])}
      ${select(tr("分数平移", "Score shift"), "shift", [
        [0, "0"],
        [1000, "+1000"],
      ])}
      </div>
      <div class="st-scores">${tiles
        .map(
          (id, i) => `
        <section class="st-block st-${id}">
          <div class="st-top"><b>${id}</b><span></span></div>
          <div class="st-pair">${names
            .slice(2 * i, 2 * i + 2)
            .map(
              (name) => `
            <div class="st-token"><b>${name}</b><div></div><div></div><strong></strong><span class="st-weight"><i></i></span></div>`
            )
            .join("")}</div>
          <div class="st-factor"></div>
        </section>`
        )
        .join("")}</div>
      <div class="st-scale"></div>
      <div class="st-bars">${["ℓ", "u"]
        .map(
          (k) => `
        <div class="st-metric">
          <b>${k}</b>
          ${tiles.map((id) => `<div class="st-piece st-${id}"><div class="st-track"><div></div><i></i></div><span></span></div>`).join("")}
          <strong></strong>
        </div>`
        )
        .join("")}</div>
      <div class="st-equation"></div>`;
    const blocks = root.querySelectorAll(".st-block");
    const metrics = root.querySelectorAll(".st-metric");
    const tokens = root.querySelectorAll(".st-token");
    const mask = root.querySelector('[name="mask"]');
    const shift = root.querySelector('[name="shift"]');
    return {
      count: () => stages.length,
      delay: 3800,
      draw(step) {
        const { scores, values, local, scaled, total, output, wrong } = example(
          mask.value === "1",
          Number(shift.value)
        );
        const aligned = step >= 2;
        const active = aligned ? scaled : local;
        const scale = scaled[0].factor;
        blocks.forEach((block, i) => {
          const known = i === 0 || step > 0;
          block.classList.toggle("st-wait", !known);
          block.querySelector(".st-top span").textContent = known
            ? `m = ${fmt(active[i].m)}`
            : tr("待处理", "Pending");
          block.querySelector(".st-factor").textContent = !known
            ? "…"
            : step === 4
              ? `p = w / ${fmt(total.l)}`
              : aligned
                ? `${tr("换算", "Scale")} × ${fmt(active[i].factor)}`
                : tr("块内基准", "Local scale");
        });
        tokens.forEach((token, i) => {
          const hidden = scores[i] === -Infinity;
          const weight = Math.exp(scores[i] - active[Math.floor(i / 2)].m);
          token.classList.toggle("st-masked", hidden);
          token.children[1].textContent = `s ${fmt(scores[i])}`;
          token.children[2].textContent = `v ${values[i]}`;
          const pending = step === 0 && i >= 2;
          const shown = step === 4 ? weight / total.l : weight;
          token.children[3].textContent = `${step === 4 ? "p" : "w"} ${pending ? "…" : fmt(shown)}`;
          token.querySelector(".st-weight i").style.width = `${pending ? 0 : shown * 100}%`;
        });
        const label = root.querySelector(".st-scale");
        label.textContent = aligned
          ? `m = ${fmt(total.m)}　·　${tr("虚线标出换算前的长度", "Dashes = old lengths")}`
          : tr("每条横柱从零起，同一行使用同一刻度。", "Bars in a row use the same scale.");
        root.querySelector(".st-bars").classList.toggle("st-add", step >= 3);
        metrics.forEach((metric, index) => {
          const k = index === 0 ? "l" : "u";
          const limit = Math.max(local[0][k], local[1][k]);
          metric.querySelectorAll(".st-piece").forEach((piece, i) => {
            const known = i === 0 || step > 0;
            const amount = known ? active[i][k] : 0;
            const track = piece.querySelector(".st-track");
            track.children[0].style.width = `${(amount / limit) * 100}%`;
            track.children[1].style.width = aligned ? `${(local[i][k] / limit) * 100}%` : "0";
            piece.querySelector("span").textContent = `${tiles[i]} ${known ? fmt(amount) : "…"}`;
          });
          metric.querySelector("strong").textContent = step >= 3 ? `= ${fmt(total[k])}` : "";
        });
        const eq = root.querySelector(".st-equation");
        eq.textContent = [
          `ℓ = 1 + ${fmt(local[0].l - 1)}　·　u = 1 × 2 + 0`,
          `m(A) = ${fmt(local[0].m)} < m(B) = ${fmt(local[1].m)}`,
          `a = exp(${fmt(local[0].m - total.m)}) ≈ ${fmt(scale)}`,
          `ℓ = ${fmt(total.l)}　·　u = ${fmt(total.u)}`,
          `o ≈ ${fmt(total.u)} / ${fmt(total.l)} ≈ ${fmt(output)}`,
        ][step];
        const detail = [
          tr(
            "把 A 中最高分的指数权重定为 1。第二个词的值是 0，仍会增加分母。",
            "A's top score gets weight 1. A zero value still adds weight to the denominator."
          ),
          mask.value === "1"
            ? tr(
                "球被挡住了。「追」的权重也写成 1。两个 1 依据的最高分不同，还不能相加。",
                "The mask excludes “ball”. “Chasing” also gets weight 1. The two ones use different maxima."
              )
            : tr(
                "球的分数最高，现在它也参与计算。A 和 B 里的两个 1 仍基于不同的分数。",
                "“Ball” now participates and has the highest score. The ones in A and B still use different maxima."
              ),
          tr(
            `把 A 的分母和分子同时缩到原来的 ${(100 * scale).toFixed(1)}%。B 已经用全局最高分作基准。`,
            `Shrink both sums in A to ${(100 * scale).toFixed(1)}% of their original size. B already uses the global maximum.`
          ),
          tr(
            "现在横向相加。上行是指数权重之和，下行是权重乘值之和。",
            "Add across each row. The top row sums weights and the lower row sums weights times values."
          ),
          tr(
            `直接相加会得到 ${fmt(wrong)}。${Number(shift.value) ? "平移后直接取指数会溢出，减去最高分仍能算对。" : "把分数都加 1000，观察输出是否变化。"}`,
            `Skipping the scale change gives ${fmt(wrong)}. ${Number(shift.value) ? "Raw exponentials overflow after the shift. Subtracting the maximum still works." : "Add 1000 to the scores. Does the output change?"}`
          ),
        ][step];
        return { heading: stages[step], detail, description: eq.textContent };
      },
    };
  }

  function tileScene(root) {
    root.innerHTML = `<div class="st-options">
      ${select(
        tr("序列长度 N", "Length N"),
        "n",
        [256, 512, 1024].map((n) => [n, n])
      )}
      ${select(tr("块边长 B", "Tile side B"), "b", [
        [64, 64],
        [128, 128],
      ])}
    </div><div class="st-maps">${[tr("整表保留", "Keep all scores"), tr("复用一个块", "Reuse one tile")].map((title, i) => `<div class="st-map st-${i === 0 ? "A" : "B"}"><b>${title}</b><div class="st-grid" aria-hidden="true"></div><strong></strong><span></span></div>`).join("")}</div>
    <div class="st-equation"></div>`;
    const maps = root.querySelectorAll(".st-map");
    const n = root.querySelector('[name="n"]');
    const side = root.querySelector('[name="b"]');
    const frame = (i) => tileAt(Number(n.value), Number(side.value), i);
    const count = () => frame(0).steps;
    return {
      count,
      delay: 750,
      draw(step) {
        const { width, steps, row, col, stored, scratch } = frame(step);
        const peak = kib(steps * scratch);
        maps.forEach((map, i) => {
          const grid = map.querySelector(".st-grid");
          if (grid.childElementCount !== steps) {
            grid.style.setProperty("--st-width", width);
            grid.innerHTML = "<i></i>".repeat(steps);
          }
          Array.from(grid.children).forEach((cell, j) => {
            cell.className = j === step ? "st-current" : j < step ? (i ? "st-released" : "st-kept") : "";
          });
          map.querySelector("strong").textContent = `${tr("已保留", "Held")} ${kib(i ? scratch : stored)}`;
          map.querySelector("span").textContent = `${tr("峰值", "Peak")} ${i ? kib(scratch) : peak}`;
        });
        const eq = root.querySelector(".st-equation");
        eq.textContent = `${tr("已计算分数", "Scores computed")}　${stored.toLocaleString("en-US")} / ${(steps * scratch).toLocaleString("en-US")}`;
        return {
          heading: tr(`查询块 ${row} × 键块 ${col}`, `Query tile ${row} × key tile ${col}`),
          detail: tr(
            `描边格是当前块。左图保留紫色块，右图斜线表示分数已用完。两边都要算 ${steps} 块。`,
            `The outlined square is active. Purple tiles stay in memory. Stripes mark discarded scores. Both sides compute ${steps} tiles.`
          ),
          description: tr(
            `当前保留 ${kib(stored)} 与 ${kib(scratch)}。`,
            `Currently holding ${kib(stored)} versus ${kib(scratch)}.`
          ),
        };
      },
    };
  }

  function mount(root) {
    root.classList.add("ai-act", "st-demo");
    root.setAttribute("role", "group");
    const row = root.dataset.streaming === "row";
    root.setAttribute(
      "aria-label",
      row ? tr("分块注意力", "Blockwise attention") : tr("分数占用空间", "Score storage")
    );
    root.innerHTML = `<div class="run">
      <button type="button" class="play-toggle"></button>
      <label><input aria-label="${tr("播放进度", "Step")}" type="range" min="1" value="1" step="1"></label>
      <span class="st-progress"></span>
    </div>
    <div class="adjust">
      <div><button type="button" data-move="-1">${tr("上一步", "Back")}</button><button type="button" data-move="1">${tr("下一步", "Next")}</button></div>
      ${select(tr("速度", "Speed"), "speed", [
        [1, "1×"],
        [0.5, "0.5×"],
        [2, "2×"],
      ])}
    </div>
    <div class="st-caption"><strong></strong><div></div></div>
    <div class="st-scene"></div>
    <span class="st-sr" aria-live="polite" aria-atomic="true"></span>`;
    const find = (selector) => root.querySelector(selector);
    const scene = (row ? rowScene : tileScene)(find(".st-scene"));
    const range = find("input");
    const play = find(".play-toggle");
    const speed = find('[name="speed"]');
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let step = 0,
      playing = !media.matches && !globalThis.EasyMotion?.paused,
      visible = false,
      timer;
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      if (!playing || !visible || document.hidden) return;
      const hold = step === scene.count() - 1 ? 1.6 : 1;
      timer = setTimeout(
        () => render((step + 1) % scene.count(), false),
        (scene.delay * hold) / Number(speed.value)
      );
    }
    function render(index, manual) {
      const count = scene.count();
      if (manual) playing = false;
      step = Math.max(0, Math.min(count - 1, index));
      const { heading, detail, description } = scene.draw(step);
      find(".st-caption strong").textContent = heading;
      find(".st-caption div").textContent = detail;
      find(".st-progress").textContent = `${step + 1} / ${count}`;
      range.max = count;
      range.value = step + 1;
      range.setAttribute("aria-valuetext", `${step + 1} / ${count} · ${heading}`);
      if (manual) find(".st-sr").textContent = `${heading}. ${detail} ${description}`;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    range.oninput = () => render(Number(range.value) - 1, true);
    root
      .querySelectorAll("[data-move]")
      .forEach(
        (b) =>
          (b.onclick = () => render((step + Number(b.dataset.move) + scene.count()) % scene.count(), true))
      );
    const settings = root.querySelectorAll(".st-options select");
    settings.forEach((s) => (s.onchange = () => render(row ? step : 0, true)));
    speed.onchange = sync;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const respectMotion = () => {
      if (media.matches) {
        playing = false;
        sync();
      }
    };
    render(0, false);
    globalThis.EasyScenes?.register(root, {
      read: () => [step + 1, +settings[0].value, +settings[1].value, 2 * Number(speed.value)],
      valid: ([x, a, b, rate]) =>
        [1, 2, 4].includes(rate) && x >= 1 && (row
          ? [0, 1].includes(a) && [0, 1000].includes(b) && x <= scene.count()
          : [256, 512, 1024].includes(a) && [64, 128].includes(b) && x <= tileAt(a, b, 0).steps),
      restore: ([x, a, b, rate]) => {
        settings[0].value = String(a);
        settings[1].value = String(b);
        speed.value = String(rate / 2);
        render(x - 1, true);
      },
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", respectMotion);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", respectMotion);
    };
  }
  let cleanups = [];
  function init() {
    cleanups.forEach((cleanup) => cleanup());
    cleanups = Array.from(document.querySelectorAll("[data-streaming]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
