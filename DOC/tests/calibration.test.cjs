"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const file = join(__dirname, "../docs/javascripts/calibration.js");
const { reveal, masks, pool, scale, measure, track, temperature, makeScene } = require(file);
const close = (x, y, eps = 1e-11) => assert.ok(Math.abs(x - y) < eps, x + " vs " + y);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const names = ["reliability", "bins", "temperature"];

// Expand every photo separately so the tests do not rely on the chart's grouped formulas.
const photos = [
  [60, 10, 4],
  [70, 10, 9],
  [80, 20, 15],
  [90, 10, 10],
].flatMap(([score, n, k]) => Array.from({ length: n }, (_, i) => ({ c: score / 100, h: Number(i < k) })));
const brier = (examples) => sum(examples.map(({ c, h }) => (c - h) ** 2)) / examples.length;
function ece(examples, cuts) {
  const boxes = Array.from({ length: cuts.length + 1 }, () => []);
  examples.forEach((r) => boxes[cuts.filter((v) => v <= r.c).length].push(r));
  return sum(
    boxes
      .filter((b) => b.length)
      .map((b) => {
        const conf = sum(b.map((d) => d.c)) / b.length,
          rate = sum(b.map((d) => d.h)) / b.length;
        return (b.length / examples.length) * Math.abs(conf - rate);
      }),
  );
}

test("five ten-photo batches move exactly the right dot on the reliability diagram", () => {
  const hits = [7, 8, 4, 9, 10],
    scores = [80, 80, 60, 70, 90];
  for (let n = 1; n <= 5; n++) {
    const { rows, groups, focus } = reveal(n);
    assert.equal(focus, scores[n - 1]);
    assert.deepEqual(
      rows.map((x) => x.hits),
      hits.slice(0, n),
    );
    assert.deepEqual(
      rows.map((x) => x.score),
      scores.slice(0, n),
    );
    assert.equal(sum(groups.map((g) => g.n)), n * 10);
    assert.equal(sum(groups.map((g) => g.hits)), sum(hits.slice(0, n)));
    assert.equal(sum(groups.map((g) => g.expected)), sum([8, 8, 6, 7, 9].slice(0, n)));
    for (const zh of [true, false]) {
      const { html } = makeScene("reliability", zh).draw(n - 1);
      assert.equal((html.match(/class="cal-check"/g) || []).length, sum(hits.slice(0, n)));
      assert.equal((html.match(/class="cal-hidden"/g) || []).length, 50 - 10 * n);
      const sticks = [
        ...html.matchAll(/<line class="cal-stick" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g),
      ];
      assert.equal(sticks.length, groups.length);
      const [ring] = html.matchAll(/class="cal-ring" cx="([^"]+)" cy="([^"]+)"/g);
      sticks.forEach(([, x1, y1, x2, y2], i) => {
        const g = groups[i];
        close(+x1, +x2);
        close((x1 - 43) / 3.36 + 30, g.score);
        close((249 - y1) / 3.36 + 30, g.score);
        close((249 - y2) / 3.36 + 30, (100 * g.hits) / g.n);
        if (g.score === focus) {
          close(+ring[1], +x2);
          close(+ring[2], +y2);
        }
      });
    }
  }
  assert.equal(reveal(1).groups[0].observed, 70);
  assert.equal(reveal(2).groups[0].observed, 75);
  assert.deepEqual(
    reveal(5).groups.map((g) => g.observed),
    [40, 90, 75, 100],
  );
});

test("even an honest 80% forecaster has finite-sample absolute error", () => {
  // Exhaust all 1024 sequences with their probabilities, independently of the binomial calculation.
  let mass = 0,
    eight = 0,
    gap = 0,
    expected = 0;
  for (let mask = 0; mask < 1024; mask++) {
    const k = mask.toString(2).split("1").length - 1;
    const weight = 0.8 ** k * 0.2 ** (10 - k);
    mass += weight;
    expected += weight * k;
    gap += weight * Math.abs(k / 10 - 0.8);
    if (k === 8) eight += weight;
  }
  close(mass, 1);
  close(expected, 8);
  close(eight, 0.301989888);
  close(gap, 0.09663676416);
});

test("all eight partitions use sample weights and change one boundary per step", () => {
  assert.deepEqual(masks.slice().sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  for (const [i, m] of masks.entries()) {
    assert.ok([1, 2, 4].includes(m ^ masks[(i + 1) % 8]));
    const cuts = [0.65, 0.75, 0.85].filter((_, j) => m & (1 << j));
    const f = pool(m);
    assert.equal(f.bins.length, cuts.length + 1);
    close(f.ece, ece(photos, cuts));
    assert.equal(sum(f.bins.map((r) => r.n)), 50);
    assert.equal(sum(f.bins.map((r) => r.expected)), 38);
    assert.equal(sum(f.bins.map((r) => r.hits)), 38);
    for (const b of f.bins) assert.equal(b.gap, b.hits - b.expected);
    for (const bit of [1, 2, 4]) assert.ok(pool(m & ~bit).ece <= f.ece);
    for (const zh of [false, true]) {
      const scene = makeScene("bins", zh);
      scene.groups[1].items.forEach((item, j) => {
        assert.equal(item.active(i), !!(m & (1 << j)));
        assert.equal(masks[item.go(i)], m ^ (1 << j));
      });
      const { html, summary } = scene.draw(i);
      const cells = [...html.matchAll(/grid-column:span (\d+)">\s*<b>(.*?)<\/b><span>(.*?)<\/span>/g)];
      assert.equal(cells.length, f.bins.length);
      f.bins.forEach((b, j) => {
        assert.equal(+cells[j][1], b.scores.length);
        assert.equal(+cells[j][2].replace("−", "-"), b.gap);
        assert.equal(cells[j][3], b.hits + "/" + b.n);
      });
      assert.ok(summary.includes(f.misses + " / 50 = " + f.ece * 100 + "%"));
      assert.ok(html.includes("0.1600") && html.includes("0.1824"));
    }
  }
  assert.deepEqual(
    pool(7).bins.map((b) => b.gap),
    [-2, 2, -1, 1],
  );
  close(pool(7).ece, 0.12);
  close(pool(2).ece, 0);
  close(pool(1).ece, 0.08);
  close(sum(reveal(5).groups.map((g) => Math.abs(g.observed - g.score))) / 400, 0.1375);
});

test("Brier counts individual hits and misses and can rank the same forecasts differently from ECE", () => {
  const constant = photos.map((d) => ({ ...d, c: 0.76 }));
  close(brier(photos), 0.16);
  close(brier(constant), 0.1824);
  for (const mask of masks) {
    const f = pool(mask);
    close(f.raw, brier(photos));
    close(f.flat, brier(constant));
    close(
      ece(
        constant,
        [0.65, 0.75, 0.85].filter((_, j) => mask & (1 << j)),
      ),
      0,
    );
  }
  const oneMiss = photos.map((d, i) => (i === 49 ? { ...d, h: 0 } : d));
  close(ece(oneMiss, [0.65, 0.75, 0.85]), 0.1);
  close(brier(oneMiss), 0.176);
  for (const [s, mask] of masks.entries()) {
    const changed = pool(mask, true);
    const cuts = [0.65, 0.75, 0.85].filter((_, i) => mask & (1 << i));
    close(changed.ece, ece(oneMiss, cuts));
    close(changed.raw, brier(oneMiss));
    close(changed.flat, 0.1928);
    close(changed.flatECE, 0.02);
    assert.equal(changed.groups[3].hits, 9);
    for (const zh of [false, true]) {
      const f = makeScene("bins", zh).draw(s, true);
      assert.ok(f.html.includes("0.1760") && f.html.includes("0.1928") && f.html.includes("2%"));
    }
    assert.equal(reveal(5).groups.at(-1).hits, 10);
    close(pool(mask).raw, 0.16);
  }
  for (const r of [0, 0.4, 0.75, 1])
    for (const c of [0, 0.2, 0.75, 0.9, 1]) {
      close(r * (1 - c) ** 2 + (1 - r) * c ** 2, (c - r) ** 2 + r * (1 - r));
    }
});

function directNLL(T, idx) {
  const [n, a, b] = [
    [12, 8, 9],
    [10, 7, 8],
    [10, 8, 9],
  ][idx];
  const costs = [
    [4, a],
    [9, b],
  ].flatMap(([o, k]) => {
    const logits = [Math.log(o), 0].map((x) => x / T);
    const logZ = Math.log(sum(logits.map(Math.exp)));
    return Array.from({ length: n }, (_, i) => logZ - logits[i < k ? 0 : 1]);
  });
  return sum(costs) / costs.length;
}

test("temperature divides logits, preserves labels and transfers in opposite directions on the two albums", () => {
  close(scale(0.8, 2), 2 / 3);
  close(scale(0.9, 2), 0.75);
  for (const p of [0.5, 0.6, 0.8, 0.9, 0.99]) {
    close(scale(p, 1), p);
    for (const T of [0.4, 1, 1.5, 2, 3, 8]) {
      const a = p ** (1 / T),
        b = (1 - p) ** (1 / T);
      close(scale(p, T), a / (a + b));
      assert.ok(scale(p, T) >= 0.5);
    }
  }
  const grid = Array.from({ length: 9 }, (_, i) => 1 + i / 4);
  const losses = grid.map((T) => directNLL(T, 0));
  const best = grid[losses.indexOf(Math.min(...losses))];
  assert.equal(best, 2);
  assert.deepEqual(
    track.slice(0, 9),
    grid.map((t) => [0, t]),
  );
  assert.deepEqual(track.slice(-3), [
    [0, best],
    [1, best],
    [2, best],
  ]);
  for (const [index, [album, T]] of track.entries()) {
    const frame = temperature(index);
    assert.equal(frame.album, album);
    close(frame.current.nll, directNLL(T, album));
    close(frame.baseline.nll, directNLL(1, album));
    close(frame.training.nll, directNLL(T, 0));
    close(frame.current.accuracy, [17 / 24, 0.75, 0.85][album]);
    close(frame.current.accuracy, frame.baseline.accuracy);
  }
  assert.ok(measure(1, best).nll < measure(1, 1).nll);
  assert.ok(measure(2, best).nll > measure(2, 1).nll);
  assert.ok(directNLL(1.5, 1) < directNLL(best, 1), "test A would favor a different temperature");
});

test("the loss curve always uses calibration data, and the ticks show the active album", () => {
  for (const zh of [true, false]) {
    const lab = makeScene("temperature", zh);
    for (const [i, [album, T]] of track.entries()) {
      const { html, summary } = lab.draw(i);
      assert.ok(summary.includes(directNLL(T, album).toFixed(4)));
      const path = html.match(/class="cal-curve" points="([^"]+)"/)[1].split(" ");
      assert.equal(path.length, 81);
      for (const [j, p] of path.entries()) {
        const [x, y] = p.split(",").map(Number);
        close((x - 50) / 113 + 1, 1 + j / 40);
        close((142 - y) / 1250 + 0.59, directNLL(1 + j / 40, 0));
        assert.ok(x >= 50 && x <= 276 && y >= 25 && y <= 142);
      }
      const [, x, y] = html.match(/class="cal-pointer" cx="([^"]+)" cy="([^"]+)"/);
      close((x - 50) / 113 + 1, T);
      close((142 - y) / 1250 + 0.59, directNLL(T, 0));
      const bars = [...html.matchAll(/width:([0-9.]+)%"><\/i><b style="left:([0-9.]+)%"/g)];
      assert.equal(bars.length, 2);
      const [n, a, b] = [
        [12, 8, 9],
        [10, 7, 8],
        [10, 8, 9],
      ][album];
      bars.forEach(([, p, q], j) => {
        close(+p / 100, scale([0.8, 0.9][j], T));
        close(+q / 100, [a, b][j] / n);
      });
    }
  }
});

test("labels and marks fit both plots and compact score rows at phone width", () => {
  for (const zh of [true, false])
    for (const name of names) {
      const scene = makeScene(name, zh);
      for (let i = 0; i < scene.steps; i++) {
        const { html, summary, note } = scene.draw(i);
        assert.doesNotMatch(html + summary + note, /NaN|Infinity|undefined|null/);
        if (!zh) assert.doesNotMatch(html + summary + note, /[\u3400-\u9fff]/);
        if (name === "bins") continue;
        const h = +html.match(/viewBox="0 0 300 (\d+)"/)[1];
        const labels = [];
        for (const [, sx, sy, anchor, s] of html.matchAll(
          /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g,
        )) {
          const x = +sx,
            y = +sy,
            width = s.length * 16 * 0.66;
          const left = x - (anchor === "middle" ? width / 2 : width),
            right = left + width;
          assert.ok(left >= 0 && right <= 300 && y >= 14 && y + 4 < h, s);
          for (const prev of labels)
            assert.ok(Math.abs(y - prev.y) >= 18 || left >= prev.right || right <= prev.left);
          labels.push({ left, right, y });
        }
        for (const [, xs, ys, rs] of html.matchAll(/<circle[^>]*cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
          const x = +xs,
            y = +ys,
            r = +rs;
          assert.ok(x - r >= 0 && x + r <= 300 && y - r >= 0 && y + r <= h);
          for (const l of labels)
            assert.ok(x + r <= l.left || x - r >= l.right || y + r < l.y - 14 || y - r > l.y + 4);
        }
      }
    }
  const rem = 20,
    inner = 265 - 2 - 0.84 * rem;
  assert.ok((inner - 2.31 * rem - 0.15 * rem * 4) / 4 > 5 * 0.65 * rem * 0.66);
  assert.ok((inner - (1.82 + 2.2 + 0.077 * 11 + 0.14) * rem) / 10 > 0.64 * rem);
  assert.ok((16 * inner) / 300 >= 12);
});
// Drive the same callbacks used by the actual player without browser or timer dependencies.
function checkPlayer(kind, zh, reduced, paused) {
  const map = new Map(),
    events = {};
  const control = () => ({
    dataset: {},
    setAttribute(k, v) {
      this[k] = v;
    },
  });
  function get(selector) {
    if (selector === "input" && kind !== "temperature") return null;
    if (!map.has(selector)) map.set(selector, control());
    return map.get(selector);
  }
  const root = {
    ...control(),
    dataset: { calibration: kind },
    style: {
      setProperty(k, v) {
        this[k] = v;
      },
    },
    querySelector: get,
    querySelectorAll(selector) {
      assert.equal(selector, "[data-cal-item]");
      return Array.from(this.innerHTML.matchAll(/data-cal-item="([^"]+)"/g), (m) => {
        const button = get(m[1]);
        button.dataset.calItem = m[1];
        return button;
      });
    },
  };
  let init,
    timer,
    seen,
    disconnect = false;
  const listeners = {
    addEventListener(k, f) {
      events[k] = f;
    },
    removeEventListener(k, f) {
      assert.equal(f, events[k]);
      delete events[k];
    },
  };
  const document = {
    ...listeners,
    hidden: false,
    documentElement: { lang: zh ? "zh" : "en" },
    querySelectorAll: () => [root],
  };
  vm.runInNewContext(readFileSync(file, "utf8"), {
    document,
    document$: {
      subscribe(f) {
        init = f;
      },
    },
    EasyMotion: { paused },
    clearTimeout() {
      timer = undefined;
    },
    setTimeout(f, delay) {
      assert.ok(delay >= 2000);
      assert.equal(timer, undefined);
      timer = f;
      return 1;
    },
    matchMedia: () => ({ ...listeners, matches: reduced }),
    IntersectionObserver: class {
      constructor(callback) {
        seen = (visible) => callback([{ isIntersecting: visible }]);
      }
      observe(r) {
        assert.equal(r, root);
      }
      disconnect() {
        disconnect = true;
      }
    },
  });
  init();
  const scene = makeScene(kind, zh);
  const play = get("[data-cal-play]"),
    reset = get("[data-cal-reset]"),
    summary = get(".cal-summary");
  const read = () => +root.dataset.calStep;
  assert.equal(root.innerHTML.match(/\bdata-cal-play\b/g).length, 1);
  assert.equal(read(), 0);
  assert.equal(timer, undefined);
  assert.equal(play.dataset.playing, String(!reduced && !paused));
  seen(true);
  if (paused || reduced) {
    assert.equal(timer, undefined);
    play.onclick();
  }
  assert.equal(play.dataset.playing, "true");
  assert.equal(summary["aria-live"], "off");
  for (let i = 1; i <= scene.steps; i++) {
    timer();
    const step = i % scene.steps;
    assert.equal(read(), step);
    assert.equal(summary.textContent, scene.draw(step).summary);
    assert.equal(get(".cal-visual").innerHTML, scene.draw(step).html);
  }
  seen(false);
  assert.equal(timer, undefined);
  seen(true);
  assert.equal(typeof timer, "function");
  document.hidden = true;
  events.visibilitychange();
  assert.equal(timer, undefined);
  document.hidden = false;
  events.visibilitychange();
  assert.equal(typeof timer, "function");
  get("[data-cal-prev]").onclick();
  assert.equal(read(), scene.steps - 1);
  assert.equal(timer, undefined);
  assert.equal(summary["aria-live"], "polite");
  get("[data-cal-next]").onclick();
  assert.equal(read(), 0);
  play.onclick();
  if (kind === "reliability") {
    get("0-4").onclick();
    assert.equal(read(), 4);
    assert.equal(get("0-4")["aria-pressed"], "true");
  }
  if (kind === "bins") {
    get("1-0").onclick();
    assert.equal(masks[read()], 6);
    get("1-2").onclick();
    assert.equal(masks[read()], 2);
    assert.equal(get("0-1")["aria-pressed"], "true");
    get("0-2").onclick();
    assert.equal(masks[read()], 0);
    get("1-0").onclick();
    assert.equal(masks[read()], 1);
    assert.ok(summary.textContent.includes("8%"));
    get("0-0").onclick();
    const flip = get("[data-cal-flip]");
    flip.onclick();
    assert.equal(flip["aria-pressed"], "true");
    assert.ok(summary.textContent.includes("10%") && summary.textContent.includes("0.1760"));
    get("1-0").onclick();
    assert.equal(flip["aria-pressed"], "true");
    reset.onclick();
    assert.equal(flip["aria-pressed"], "false");
    assert.ok(summary.textContent.includes("12%") && summary.textContent.includes("0.1600"));
  }
  if (kind === "temperature") {
    const slider = get("input");
    slider.onfocus();
    assert.equal(timer, undefined);
    slider.value = 3;
    slider.oninput();
    assert.equal(read(), 8);
    assert.equal(slider.disabled, false);
    get("0-1").onclick();
    assert.equal(slider.value, 2);
    assert.equal(slider.disabled, true);
    assert.equal(slider["aria-valuetext"], "T = 2");
    get("0-2").onclick();
    assert.ok(summary.textContent.includes("0.5604"));
    get("0-3").onclick();
    assert.ok(summary.textContent.includes("0.4708"));
    slider.value = 1;
    slider.oninput();
    assert.equal(read(), 11);
    get("0-0").onclick();
    assert.equal(slider.disabled, false);
  }
  assert.equal(timer, undefined);
  seen(false);
  seen(true);
  assert.equal(timer, undefined);
  play.onclick();
  assert.equal(typeof timer, "function");
  reset.onclick();
  assert.equal(read(), 0);
  assert.equal(timer, undefined);
  assert.equal(play.dataset.playing, "false");
  play.onclick();
  events.change();
  assert.equal(timer, undefined);
  play.onclick();
  play.onclick();
  assert.equal(timer, undefined);
  play.onclick();
  document.querySelectorAll = () => [];
  init();
  seen(true);
  assert.equal(disconnect, true);
  assert.equal(timer, undefined);
  assert.deepEqual(events, {});
}
test("all three players honor the tab setting, OS preference, focus, reset, visibility and teardown", () => {
  for (const key of names)
    for (const zh of [true, false])
      for (const [reduced, paused] of [
        [false, false],
        [false, true],
        [true, false],
        [true, true],
      ])
        checkPlayer(key, zh, reduced, paused);
});

test("the two lesson pages share sections, accessible fallbacks, quizzes, links and standalone code", () => {
  let before;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(
      join(__dirname, "../docs/BASICS", "calibration." + lang + ".md"),
      "utf8",
    );
    const demos = [...md.matchAll(/<div data-calibration="([^"]+)">([^<]+)<\/div>/g)];
    assert.deepEqual(
      demos.map((m) => m[1]),
      names,
    );
    demos.forEach((m) => assert.ok(m[2].length > 24));
    assert.equal((md.match(/class="ai-quiz"/g) || []).length, 3);
    assert.equal((md.match(/data-correct="true"/g) || []).length, 3);
    assert.equal((md.match(/data-why=/g) || []).length, 9);
    assert.equal((md.match(/<output aria-live="polite">/g) || []).length, 3);
    const anchors = [...md.matchAll(/^## .*{ #(\w+) }$/gm)].map((m) => m[1]);
    assert.deepEqual(anchors, ["intuition", "derive", "research"]);
    const python = md
      .split("\x60\x60\x60python")
      .slice(1)
      .map((s) => s.split("\x60\x60\x60")[0]);
    assert.equal(python.length, 1);
    const math = [...md.matchAll(/\$\$([\s\S]*?)\$\$/g)].map((m) => m[1]);
    const headings = [...md.split("\x60\x60\x60")[0].matchAll(/^(#+) /gm)].map((m) => m[1]);
    const links = [...md.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    if (before) assert.deepEqual({ math, headings, links, python }, before);
    before = { math, headings, links, python };
  }
});
