/* A synthetic five-week diary. Day numbers start at one in the lesson,
   the animation and Python. The prediction routine only receives a prefix. */
(() => {
  "use strict";
  const diary = Object.freeze([
    null,
    2,
    4,
    6,
    4,
    2,
    10,
    14,
    4,
    6,
    7,
    6,
    6,
    11,
    15,
    3,
    6,
    5,
    6,
    7,
    14,
    17,
    6,
    8,
    9,
    8,
    8,
    16,
    20,
    3,
    4,
    7,
    6,
    4,
    13,
    17,
  ]);
  const spike = Object.freeze([...diary.slice(0, 29), 14, 10, 11, 10, 10, 18, 22]);
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const mean = (xs) => sum(xs) / xs.length;
  const fmt = (v) => String(+v.toFixed(2)).replace("-", "−");
  const sign = (v) => (v > 0 ? "+" : "") + fmt(v);
  const dayLabel = (t, d) => t("第 " + d + " 天", "Day " + d);
  const baseColor = "var(--ts-p)",
    dailyColor = "var(--ts-t)",
    actualColor = "var(--ts-o)";

  function predict(history, day, w) {
    const cut = history.length - 1;
    if (![day, w].every(Number.isInteger) || day <= cut || day - cut > 7 || w < 0 || w > cut - 7) {
      throw new RangeError("Need a past weekly anchor and complete pairs");
    }
    const anchor = day - 7,
      base = history[anchor];
    const pairs = list(w, (j) => {
      const upper = cut - w + j + 1,
        lower = upper - 7;
      return { upper, lower, diff: history[upper] - history[lower] };
    });
    const b = w ? mean(pairs.map((r) => r.diff)) : 0;
    return { day, cut, base, anchor, pairs, b, pred: base + b };
  }
  function score(data, day, w, origin = day - 1, late = false) {
    // Arrival at the end of a day precedes the nightly forecast. The simulated
    // change in sync speed starts AFTER the validation period.
    const cut = origin - Number(late && origin >= 29);
    const f = predict(data.slice(0, cut + 1), day, w);
    const actual = data[day];
    return { ...f, origin, actual, err: Math.abs(f.pred - actual) };
  }
  function run(data, first, n, w, fixed = false, late = false) {
    const rows = list(n, (i) => score(data, first + i, w, fixed ? first - 1 : first + i - 1, late));
    return { w, rows, last: rows[n - 1], mae: mean(rows.map((x) => x.err)) };
  }
  function validate(data) {
    const prefix = data.slice(0, 29);
    const [a, b] = [3, 7].map((w) => run(prefix, 22, 7, w));
    return a.mae < b.mae - 1e-12 ? 3 : 7;
  }
  const chosen = validate(diary);
  const legend = (items) =>
    '<div class="ts-legend">' +
    items.map(([c, s]) => `<span style="color:${c}">${s}</span>`).join("") +
    "</div>";
  const tiles = (items) =>
    '<div class="ts-tiles">' +
    items.map(([c, k, v]) => `<div><span>${k}</span><b style="color:${c}">${v}</b></div>`).join("") +
    "</div>";
  const note = (s, extra = "") => `<div class="ts-note ${extra}">${s}</div>`;
  const equals = (b) => (Number.isInteger(b) ? " = " : " ≈ ");
  const add = (b) => (b < 0 ? " − " : " + ") + fmt(Math.abs(b));
  function fit(t, { step, w, reveal }) {
    const day = 21 + step;
    const f = predict(diary.slice(0, day), day, w);
    const paired = new Set(f.pairs.flatMap((r) => [r.upper, r.lower]));
    const week = t("一 二 三 四 五 六 日", "Mon Tue Wed Thu Fri Sat Sun").split(" ");
    const squares = list(28, (j) => {
      const d = j + 1,
        known = d < day || (d === day && reveal);
      const role = d === day ? "target" : d === f.anchor ? "anchor" : paired.has(d) ? "pair" : "";
      const val = known ? diary[d] : d === day ? "?" : "·";
      const tag = {
        target: t("待预测", "Target"),
        anchor: t("上周同日", "Weekly anchor"),
        pair: t("参与配对", "In fit"),
        "": "",
      }[role];
      const both = role === "anchor" && paired.has(d);
      const speech =
        dayLabel(t, d) +
        ", " +
        (known ? val + t(" 页", " pages") : t("未知", "unknown")) +
        " " +
        tag +
        (both ? t("，参与配对", ", also in fit") : "");
      return `<div class="ts-page ${role ? "ts-" + role : ""} ${known ? "" : "ts-unseen"} ${both ? "ts-both" : ""}" role="img" aria-label="${speech}">
         <small>${d}</small><b>${val}</b></div>`;
    }).join("");
    const sums = f.pairs
      .map(
        ({ lower, upper, diff }) =>
          `<div role="img" aria-label="${dayLabel(t, upper)} − ${dayLabel(t, lower)} = ${sign(diff)}"><small>${upper}</small><b>${sign(diff)}</b></div>`,
      )
      .join("");
    const explanation = t("每格上方是日期，下方是页数", "Each cell shows day above pages");
    const plot =
      note(explanation) +
      legend([
        [baseColor, t("■ 上周同日", "■ Last week")],
        [dailyColor, t("▨ 配对", "▨ Pairs")],
        [actualColor, t("◇ 目标日", "◇ Target")],
      ]) +
      `<div class="ts-calendar">${week.map((d) => "<b>" + d + "</b>").join("")}${squares}</div>` +
      `<div class="ts-pairs-label">${t("当天比一周前多读几页？", "Change from a week earlier")}</div><div class="ts-pairs">${sums}</div>`;
    const diffs = f.pairs.map((r) => r.diff);
    const detail =
      note(
        t("增量均值", "Mean change") +
          "　" +
          fmt(sum(diffs)) +
          " ÷ " +
          w +
          equals(f.b) +
          fmt(f.b) +
          "<br>" +
          dayLabel(t, day) +
          "　" +
          f.base +
          add(f.b) +
          equals(f.b) +
          fmt(f.pred),
      ) +
      tiles([
        [baseColor, t("上周", "Last week"), f.base],
        [dailyColor, t("校正后", "Forecast"), fmt(f.pred)],
        [actualColor, t("实际", "Actual"), reveal ? diary[day] : "?"],
      ]);
    return { plot, detail, f };
  }

  // Both plots use seven evenly spaced day centres. Keep all text annotations
  // on the axes, with the selected row of values rendered in reflowable HTML.
  function chart(width, max, first, step) {
    const W = Math.max(220, Math.min(540, Math.round(width || 270)));
    const H = W < 340 ? 186 : 220;
    const dx = (W - 30) / 7;
    const x = (i) => +(26 + (i + 0.5) * dx).toFixed(3);
    const y = (v) => +(H - 26 - ((H - 40) * v) / max).toFixed(3);
    const tag = (x, y, text, anchor = "middle") =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
    const focus = `<rect x="${x(step - 1) - dx * 0.46}" y="6" width="${dx * 0.92}" height="${H - 34}" rx="6" fill="var(--ts-p)" opacity=".09"/>`;
    const lines = list(4, (i) => {
      const val = (i * max) / 3;
      return (
        `<path d="M24 ${y(val)}H${W - 3}" stroke="currentColor" opacity=".2"/>` +
        tag(20, y(val) + 4, val, "end")
      );
    }).join("");
    const labels = list(7, (i) => tag(x(i), H - 7, first + i)).join("");
    const svg = (body, desc) =>
      `<svg role="img" viewBox="0 0 ${W} ${H}" aria-label="${desc}">${focus + lines + labels + body}</svg>`;
    return { x, y, dx, svg };
  }
  function walk(t, { step, test }, width) {
    const first = test ? 29 : 22,
      end = first + step - 1;
    const rows = (test ? [0, chosen] : [0, 3, 7]).map((w) => run(diary, first, step, w));
    const colors = [baseColor, dailyColor, actualColor];
    const names = [t("上周", "Last week"), t("3 对", "3 pairs"), t("7 对", "7 pairs")];
    const { x, y, dx, svg } = chart(width, 6, first, step);
    const slot = (dx * 0.81) / rows.length,
      barW = slot * 0.82;
    let body = "";
    rows.forEach((run, j) => {
      run.rows.forEach(({ day, err }, i) => {
        const left = x(i) + (j - (rows.length - 1) / 2) * slot - barW / 2;
        const label = dayLabel(t, day) + ", " + names[j] + ", " + t("差", "Error ") + fmt(err);
        body += `<rect data-day="${day}" data-method="${run.w}" class="${i + 1 === step ? "ts-now" : ""}" x="${left}" y="${y(err)}" width="${barW}" height="${y(0) - y(err)}" rx="1.6" fill="${colors[j]}"><title>${label}</title></rect>`;
        if (err === 0) body += `<circle cx="${left + barW / 2}" cy="${y(0)}" r="2.6" fill="${colors[j]}"/>`;
      });
    });
    const title = dayLabel(t, end) + t("，实际 ", " · Actual ") + diary[end] + t(" 页", " pages");
    const description =
      title +
      ", " +
      rows
        .map(({ last }, i) => names[i] + " " + t("绝对误差 ", "absolute error ") + fmt(last.err))
        .join(", ");
    const plot =
      note(
        (test ? t("测试", "Test") : t("验证", "Validation")) +
          t(" · 每天差几页", " · Daily absolute error in pages"),
      ) +
      legend(rows.map((_, i) => [colors[i], "▮ " + names[i]])) +
      svg(body, description);
    const entries = rows.map(({ last, mae }, i) => [names[i], fmt(last.pred), fmt(last.err), fmt(mae)]);
    const head = [t("方法", "Method"), t("预测", "Guess"), t("相差", "Error"), "MAE"];
    const table =
      `<div role="table" class="ts-score" aria-label="${title}">` +
      [head, ...entries]
        .map(
          (r, i) =>
            `<div role="row" style="color:${i ? colors[i - 1] : "inherit"}">` +
            r
              .map(
                (s, j) => `<span role="${!i ? "columnheader" : j === 0 ? "rowheader" : "cell"}">${s}</span>`,
              )
              .join("") +
            "</div>",
        )
        .join("") +
      "</div>";
    const context = test
      ? t("沿用验证期选出的 3 对", "3 pairs chosen on validation")
      : step === 7
        ? t("比较 3 对和 7 对，选 3 对", "3 pairs beat 7 on validation")
        : t("第 28 天结束后再选窗口", "Choose the window after day 28");
    const detail =
      note(
        title +
          "<br>" +
          t("MAE 统计第 ", step === 1 ? "MAE covers day " : "MAE covers days ") +
          first +
          (step === 1 ? "" : "–" + end) +
          t(" 天", ""),
      ) +
      table +
      note(context);
    return { plot, detail, rows };
  }
  function arrivalStrip(t, data, forecast) {
    // Even retrospectively the strip shows only what could be read that night.
    const cells = list(10, (i) => {
      const d = 26 + i;
      const status =
        d === forecast.day
          ? "target"
          : d > forecast.origin
            ? "future"
            : d > forecast.cut
              ? "waiting"
              : d > forecast.cut - forecast.pairs.length
                ? "used"
                : "old";
      const [label, value] = {
        target: [t("预测日", "Target"), "?"],
        future: [t("未来", "Future"), "·"],
        waiting: [t("还没同步", "Not synced"), "…"],
        old: [t("已知", "Available"), "✓"],
        used: [t("拟合增量", "Fitted change"), d <= forecast.cut ? sign(data[d] - data[d - 7]) : ""],
      }[status];
      return `<div class="ts-${status}" role="img" aria-label="${dayLabel(t, d)}, ${label} ${value}">
        <small>${d}</small><b>${value}</b></div>`;
    }).join("");
    return `<div class="ts-origin">${t("逐晚用青框三对，… 表示未同步", "Nightly fit in teal · … not synced")}</div>
      <div class="ts-strip">${cells}</div>`;
  }
  function horizon(t, { step, late, shock }, width) {
    const data = shock ? spike : diary,
      day = 28 + step;
    const prefix = data.slice(0, 29);
    const weekly = list(7, (i) => predict(prefix, 29 + i, chosen));
    const fixed = weekly[step - 1];
    const daily = run(data, 29, step, chosen, false, late);
    const fresh = daily.last;
    const { x, y, svg } = chart(width, 24, 29, step);
    const series = (points, color, marker) => {
      const path = points.map((v, i) => x(i) + "," + y(v)).join(" ");
      return (
        `<polyline points="${path}" stroke="${color}" fill="none" stroke-width="2.2" stroke-dasharray="${marker === "fixed" ? "5 3" : marker === "actual" ? "2 3" : "none"}"/>` +
        points
          .map((v, i) => {
            const a = x(i),
              b = y(v);
            if (marker === "fixed")
              return `<rect x="${a - 6}" y="${b - 6}" width="12" height="12" rx="1" stroke="${color}" fill="none" stroke-width="2.2"/>`;
            return `<circle cx="${a}" cy="${b}" r="${marker === "actual" ? 2.9 : 4.5}" fill="${marker === "actual" ? color : "var(--ts-bg)"}" stroke="${color}" stroke-width="${marker === "actual" ? 0 : 2.1}"/>`;
          })
          .join("")
      );
    };
    const body =
      series(
        weekly.map((r) => r.pred),
        baseColor,
        "fixed",
      ) +
      series(
        daily.rows.map((r) => r.pred),
        dailyColor,
        "daily",
      ) +
      series(
        daily.rows.map((r) => r.actual),
        actualColor,
        "actual",
      );
    const labels = [t("□ 整周", "□ Fixed"), t("○ 逐晚", "○ Nightly"), t("● 实际", "● Actual")];
    const dataLine = [
      [baseColor, labels[0], fmt(fixed.pred)],
      [dailyColor, labels[1], fmt(fresh.pred)],
      [actualColor, labels[2], fresh.actual],
    ];
    const desc = dayLabel(t, day) + ", " + dataLine.map(([, s, v]) => s + " " + v).join(", ");
    const plot =
      note(t("第 28 天定整周，逐晚再猜明天", "Week set on day 28, then nightly guesses")) +
      legend(dataLine) +
      svg(body, desc) +
      arrivalStrip(t, data, fresh);
    const old = run(data, 29, step, chosen, false, false);
    const wmae = mean(daily.rows.map((x, i) => Math.abs(weekly[i].pred - x.actual)));
    const eq = fresh.pairs.map((x) => sign(x.diff)).join("　");
    const source = t(
      "第 " + fresh.origin + " 天晚，只见到第 " + fresh.cut + " 天",
      "Night " + fresh.origin + " · Seen through day " + fresh.cut,
    );
    const detail =
      tiles(dataLine) +
      note(
        source +
          "<br>" +
          t("逐晚增量", "Nightly changes") +
          "　" +
          eq +
          "<br>" +
          dayLabel(t, day) +
          "　" +
          fresh.base +
          add(fresh.b) +
          equals(fresh.b) +
          fmt(fresh.pred),
      ) +
      note(
        "MAE · " +
          (step === 1 ? "29" : "29–" + day) +
          "　" +
          labels[0] +
          " " +
          fmt(wmae) +
          "　" +
          labels[1] +
          " " +
          fmt(daily.mae),
      ) +
      (late
        ? note(
            t("若忽略晚到", "Ignoring delay") +
              "　" +
              dayLabel(t, day) +
              " → " +
              fmt(old.last.pred) +
              "　MAE " +
              fmt(old.mae),
            fresh.cut < fresh.origin ? "ts-leak" : "",
          )
        : "");
    return { plot, detail, weekly, daily, old, wmae };
  }
  function config(t) {
    return {
      fit: {
        name: t("日历上的预测", "Calendar forecast"),
        start: { step: 1, w: 3, reveal: 0 },
        first: () => 22,
        marks: [1, 2, 7],
        groups: [
          [
            "w",
            t("平均几对", "Window"),
            [
              [3, t("3 对", "3 pairs")],
              [7, t("7 对", "7 pairs")],
            ],
          ],
          [
            "reveal",
            t("当天", "Target"),
            [
              [0, t("先猜", "Predict")],
              [1, t("揭晓", "Reveal")],
            ],
          ],
        ],
        draw: fit,
        delay: 1850,
      },
      walk: {
        name: t("逐日计分", "Score the week"),
        start: { step: 1, test: 0 },
        first: (s) => (s.test ? 29 : 22),
        marks: [1, 2, 7],
        groups: [
          [
            "test",
            t("比较", "Period"),
            [
              [0, t("验证期", "Validation")],
              [1, t("测试期", "Test")],
            ],
          ],
        ],
        draw: walk,
        delay: 1940,
      },
      horizon: {
        name: t("比较预测时刻", "Compare forecast origins"),
        start: { step: 1, late: 0, shock: 0 },
        first: () => 29,
        marks: [1, 3, 4, 7],
        groups: [
          [
            "late",
            t("同步", "Sync"),
            [
              [0, t("即时", "On time")],
              [1, t("晚一天", "1 day late")],
            ],
          ],
          [
            "shock",
            t("第五周", "Week 5"),
            [
              [0, t("整周回落", "Downturn")],
              [1, t("单日突增", "One-day spike")],
            ],
          ],
        ],
        draw: horizon,
        delay: 2100,
      },
    };
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = { diary, spike, predict, score, run, validate, config };
  if (typeof document === "undefined") return;
  function mount(root) {
    const zh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const t = (a, b) => (zh ? a : b);
    const key = root.dataset.series,
      scene = config(t)[key];
    if (!scene) return () => {};
    const state = { ...scene.start };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !motion.matches && !globalThis.EasyMotion?.paused,
      active = true,
      visible = false,
      timer;
    const controls = ([name, label, items]) =>
      `<div class="ts-buttons" role="group" aria-label="${label}">${name === "step" ? "" : "<b>" + label + "</b>"}${items.map(([v, text]) => `<button type="button" data-ts="${name}" data-num="${v}">${text}</button>`).join("")}</div>`;
    const label = t("预测日期", "Target day");
    root.classList.add("ai-act");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", scene.name);
    root.innerHTML = `<div class="ts-toolbar">
      <button class="ts-play" type="button"></button>
      <label><b></b><input type="range" min="1" max="7" step="1" aria-label="${label}"></label>
      <button data-reset type="button">${t("复位", "Reset")}</button>
    </div>
    <div class="ts-controls">${controls(["step", label, scene.marks.map((v) => [v, ""])])}${scene.groups.map(controls).join("")}</div>
    <div class="ts-plot"></div><div class="ts-reading" aria-atomic="true"></div>`;
    const get = (s) => root.querySelector(s),
      play = get(".ts-play"),
      slider = get("input"),
      date = get(".ts-toolbar b"),
      plot = get(".ts-plot"),
      detail = get(".ts-reading");
    const items = root.querySelectorAll("[data-ts]");
    function render() {
      const base = scene.first(state) - 1;
      slider.value = state.step;
      date.textContent = dayLabel(t, base + state.step);
      slider.setAttribute("aria-valuetext", date.textContent);
      items.forEach((b) => {
        const field = b.dataset.ts,
          n = Number(b.dataset.num);
        if (field === "step") b.textContent = dayLabel(t, base + n);
        b.setAttribute("aria-pressed", String(state[field] === n));
      });
      const html = scene.draw(t, state, plot.clientWidth - 20);
      plot.innerHTML = html.plot;
      detail.innerHTML = html.detail;
    }
    function sync() {
      clearTimeout(timer);
      play.textContent = playing ? t("暂停", "Pause") : t("播放", "Play");
      play.dataset.playing = String(playing);
      const moving = active && playing && visible && !document.hidden;
      root.dataset.moving = String(moving);
      detail.setAttribute("aria-live", playing ? "off" : "polite");
      if (!moving) return;
      const hold = state.step === 7 && key !== "fit" ? 2 : 1;
      timer = setTimeout(() => {
        if (key === "fit" && !state.reveal) state.reveal = 1;
        else {
          state.step = (state.step % 7) + 1;
          if (key === "fit") state.reveal = 0;
        }
        render();
        sync();
      }, hold * scene.delay);
    }
    function pause() {
      playing = false;
      sync();
    }
    play.onclick = () => {
      playing = !playing;
      sync();
    };
    slider.onfocus = slider.onpointerdown = pause;
    slider.oninput = () => {
      pause();
      state.step = +slider.value;
      render();
    };
    items.forEach(
      (b) =>
        (b.onclick = () => {
          pause();
          const field = b.dataset.ts;
          state[field] = +b.dataset.num;
          render();
        }),
    );
    get("[data-reset]").onclick = () => {
      pause();
      Object.assign(state, scene.start);
      render();
    };
    const intersection = new IntersectionObserver((entries) => {
      if (!active) return;
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    intersection.observe(root);
    let width = plot.clientWidth;
    const resize = new ResizeObserver(() => {
      if (active && plot.clientWidth !== width) {
        width = plot.clientWidth;
        render();
      }
    });
    resize.observe(root);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", pause);
    render();
    sync();
    globalThis.EasyScenes?.register(root, {
      read: () => [state.step, ...scene.groups.map(([name]) => state[name])],
      valid: ([step, ...values]) =>
        step >= 1 && step <= 7 &&
        scene.groups.every(([, , options], i) => options.some(([n]) => n === values[i])),
      restore([step, ...values]) {
        pause();
        state.step = step;
        scene.groups.forEach(([name], i) => (state[name] = values[i]));
        render();
      },
    });
    return () => {
      active = false;
      clearTimeout(timer);
      intersection.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", pause);
    };
  }
  let cleanup = [];
  function init() {
    cleanup.forEach((fn) => fn());
    cleanup = Array.from(document.querySelectorAll("[data-series]"), mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
