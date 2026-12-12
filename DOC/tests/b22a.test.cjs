"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { neuralLabs } = require("../docs/javascripts/neural.js");
const { frames } = require("../docs/javascripts/models.js");
const diagrams = [(cn) => cn, (_cn, en) => en].map((tr) => neuralLabs({ tr, fmt: String }).b22a);
const cases = [
  { mode: 1, ys: [[3], [0, 0, 0]], g: -0.5, first: 2, final: 1 },
  {
    mode: 2,
    ys: [
      [3, 0],
      [0, 0],
    ],
    g: 0.25,
    first: 1.25,
    final: 0.625,
  },
  { mode: 3, ys: [[3, 0, 0], [0]], g: 0.5, first: 1, final: 0.5 },
  { mode: "swap", ys: [[0, 0, 0], [3]], g: -0.5, first: 0.5, final: 1.75 },
];
const show = (n) => String(n).replace("-", "−");
const close = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) < t, a + " vs " + b);
function labels(html) {
  return [...html.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)"[^>]*>([^<]+)<\/text>/g)].map(
    ([, x, y, anchor, text]) => ({ x: +x, y: +y, anchor, text })
  );
}
const at = (labels, y) => labels.filter((l) => l.y === y).map((l) => l.text);
function rects(html) {
  return [...html.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(
    ([, x, y, w, h]) => ({ x: +x, y: +y, w: +w, h: +h })
  );
}
test("b22a restores all four partitions and nine phases in either language", () => {
  for (const { options, draw } of diagrams) {
    assert.deepEqual(
      options.choices.map((c) => c[1]),
      cases.map((c) => c.mode)
    );
    assert.deepEqual([options.min, options.max, options.initial, options.step], [0, 8, 0, 1]);
    assert.ok(options.seconds > 0);
    assert.deepEqual(options.stops, [1, 4, 5, 6]);
    for (const [mode, c] of cases.entries())
      for (let x = 0; x <= 8; x++) {
        const link = new URL(frames.url("https://example.org/BASICS/22/", "b22a", x, mode));
        assert.equal(link.hash, "#figure-b22a");
        const saved = frames.read(link.search, "b22a", options);
        assert.deepEqual(saved, { x, mode });
        const restored = draw(saved.x, options.choices[saved.mode][1], 265);
        draw(8, "swap", 265);
        assert.equal(draw(x, c.mode, 265), restored);
      }
  }
});
test("every eligible token adds exactly one derivative and padding adds nothing", () => {
  for (const { draw } of diagrams)
    for (const { mode, ys } of cases)
      for (let k = 0; k <= 8; k++) {
        const html = draw(k, mode, 262),
          tags = labels(html);
        let read = 0;
        for (const [i, targets] of ys.entries()) {
          const n = Math.max(0, Math.min(targets.length, k - read));
          const sum = n - targets.slice(0, n).reduce((a, b) => a + b, 0);
          const name = (mode === "swap" ? ["B", "A"] : ["A", "B"])[i];
          assert.deepEqual(at(tags, 39 + 50 * i), targets.map(show));
          assert.deepEqual(
            at(tags, 60 + 50 * i),
            targets.map((y, j) => (j < n ? show(1 - y) : "·"))
          );
          assert.deepEqual(at(tags, 50 + 50 * i), [
            name,
            String(n),
            show(sum),
            n === targets.length ? show(sum / n) : "·",
          ]);
          assert.ok(html.includes("n = " + n + " · S = " + show(sum) + " · S/n = "));
          read += targets.length;
        }
        assert.equal(read, 4);
        assert.equal((html.match(/<g opacity="\.5">/g) || []).length, 2);
        if (k >= 1 && k <= 4) {
          const y = ys.flat()[k - 1];
          assert.ok(html.includes("g = 1 − " + y + " = " + show(1 - y)));
        }
      }
  for (const { draw } of diagrams) {
    assert.match(draw(4, 1, 300), /−2 \+ 3 = 1/);
    assert.match(draw(4, 1, 300), /−2 \+ 1 = −1/);
    assert.match(draw(4, "swap", 300), /1 − 2 = −1/);
    assert.doesNotMatch(draw(4, 1, 300), /G =/);
  }
});
test("ribbon areas reflect per-token and per-microbatch weights after subtracting gaps", () => {
  for (const { draw } of diagrams)
    for (const { mode, ys } of cases)
      for (const width of [242, 300, 863]) {
        const all = draw(5, mode, width),
          tags = labels(all);
        const order = mode === "swap" ? ["B", "A"] : ["A", "B"];
        const names = ys.flatMap((row, i) => row.map((_, j) => order[i] + (j + 1)));
        for (const lane of [0, 1]) {
          const y = 140 + 68 * lane;
          const bars = rects(all).filter((r) => r.y === y + 8);
          assert.equal(bars.length, 4);
          const length = bars.reduce((s, v) => s + v.w, 0);
          const denominators = ys.flatMap((row) => row.map(() => (lane ? row.length * 2 : 4)));
          assert.deepEqual(at(tags, y + 21), names);
          assert.deepEqual(
            at(tags, y + 37),
            denominators.map((n) => "1/" + n)
          );
          bars.forEach((r, i) => {
            close(r.w / length, 1 / denominators[i]);
            if (i) close(r.x - bars[i - 1].x - bars[i - 1].w, 4);
          });
        }
      }
});
test("independent loss derivatives predict the three trajectories and the sign reversal", () => {
  const mean = (xs) => xs.reduce((a, b) => a + b) / xs.length;
  const loss = (x, row) => mean(row.map((y) => (x - y) ** 2 / 2));
  const h = 1e-5,
    derivative = (fn, x) => (fn(x + h) - fn(x - h)) / (2 * h);
  for (const { mode, ys, g, first, final } of cases) {
    const full = (x) => loss(x, ys.flat());
    const equal = (x) => mean(ys.map((row) => loss(x, row)));
    close(derivative(full, 1), 0.25, 1e-8);
    close(derivative(equal, 1), g, 1e-8);
    close(1 - 0.5 * derivative((x) => loss(x, ys[0]), 1), first, 1e-8);
    close(first - 0.5 * derivative((x) => loss(x, ys[1]), first), final, 1e-8);
    if (mode === 1) assert.deepEqual([full(1), full(0.875), full(1 - 0.5 * g)], [0.875, 0.8515625, 0.96875]);
    for (const { draw } of diagrams)
      for (let k = 0; k <= 8; k++) {
        const html = draw(k, mode, 242),
          tags = labels(html);
        const expected = [k < 6 ? 1 : 0.875, k < 6 ? 1 : 1 - 0.5 * g, k < 7 ? 1 : k === 7 ? first : final];
        if (k >= 5) {
          assert.equal(at(tags, 140).at(-1), "G = 1 ÷ 4 = 0.25");
          assert.equal(at(tags, 208).at(-1), "G = " + show(g * 2) + " ÷ 2 = " + show(g));
        }
        const dots = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="5"/g)];
        assert.equal(dots.length, 3);
        expected.forEach((v, j) => {
          assert.equal(at(tags, 305 + 32 * j).at(-1), show(v));
          const positions = tags.filter((l) => l.y === 279 && l.anchor === "middle");
          const plotted = (dots[j][1] - positions[0].x) / (positions[1].x - positions[0].x);
          close(plotted, v);
        });
        if (k === 8) {
          const secondMean = mean(ys[1]);
          assert.ok(
            html.includes("g = " + show(first) + " − " + show(secondMean) + " = " + show(first - secondMean))
          );
          assert.equal((html.match(/<circle [^>]* r="4"/g) || []).length, 1);
        }
      }
  }
});
// Conservative bounds for 12 px SVG labels, including CJK and minus signs.
function measure(text) {
  return Array.from(text, (c) =>
    /\p{Script=Han}/u.test(c)
      ? 13
      : /[ .]/.test(c)
        ? 4.3
        : /[il/]/.test(c)
          ? 5
          : /[GABSTw=−+÷↓]/.test(c)
            ? 10
            : 8
  ).reduce((s, n) => s + n, 0);
}
function geometry(html, width) {
  assert.match(html, /<svg role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|(?:width|height)="-/);
  const [, W, H] = html.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  assert.equal(+W, Math.max(236, width));
  const inside = (x, y) => assert.ok(x >= 0 && x <= +W && y >= 0 && y <= +H, [x, y, W, H].join(", "));
  const cards = rects(html);
  for (const { x, y, w, h } of cards) {
    assert.ok(w > 0 && h > 0);
    inside(x, y);
    inside(x + w, y + h);
  }
  for (const [, x, y, X, Y] of html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+x, +y);
    inside(+X, +Y);
  }
  for (const [, x, y, r] of html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  const boxes = [];
  for (const { x, y, anchor, text } of labels(html)) {
    const length = measure(text);
    const l = x - (anchor === "middle" ? length / 2 : anchor === "end" ? length : 0),
      r = l + length;
    inside(l, y - 12);
    inside(r, y + 3);
    for (const prev of boxes) {
      if (Math.abs(prev.y - y) < 15)
        assert.ok(l > prev.r || r < prev.l, text + " overlaps " + prev.text + " at " + width);
    }
    const card = cards.find((a) => a.x < x && x < a.x + a.w && a.y < y && y < a.y + a.h);
    if (card) assert.ok(l > card.x && r < card.x + card.w, text + " exceeds its card at " + width);
    boxes.push({ l, r, y, text });
  }
}
test("all localized frame labels, tiles and markers fit from phone to enlarged view", () => {
  for (const { draw } of diagrams)
    for (const { mode } of cases)
      for (let k = 0; k <= 8; k++) {
        for (const width of [220, 236, 242, 250, 265, 280, 320, 360, 410, 480, 610, 624, 625, 736, 960])
          geometry(draw(k, mode, width), width);
      }
});
