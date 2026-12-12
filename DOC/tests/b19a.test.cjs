"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { neuralLabs } = require("../docs/javascripts/neural.js");
const { frames } = require("../docs/javascripts/models.js");
const diagrams = [(cn) => cn, (_cn, en) => en].map((tr) => neuralLabs({ tr, fmt: String }).b19a);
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

const cases = [
  { mode: "double", scale: 2, eta: 0.5, score: [-0.25, -1.375] },
  { mode: "half", scale: 0.5, eta: 0.5, score: [-0.25, -1.375] },
  { mode: "small", scale: 2, eta: 0.25, score: [0.4375, -0.125] },
  { mode: "matched", scale: 2, eta: 0.5, score: [-0.25, -0.25] },
];
const close = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, a + " vs " + b);
const show = (x, d = 5) => String(+x.toFixed(d)).replace("-", "−");
const pair = (a, b) => "(" + show(a) + ", " + show(b) + ")";
const score = (a, b, s) => Math.max(0, s) - b * Math.max(0, a * (s - 1));
const loss = (a, b) => score(a, b, 2) ** 2 / 2;
const slope = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
const readings = (html) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => Number(m[1].replace("−", "-")));
function expected(c, i) {
  const a = i ? c.scale : 1,
    b = 1 / a;
  const ga = slope((x) => loss(x, b), a),
    gb = slope((x) => loss(a, x), b);
  close(ga, -b);
  close(gb, -a);
  const da = i && c.mode === "matched" ? 1 : c.eta * b;
  const db = i && c.mode === "matched" ? 0.25 : c.eta * a;
  return { a, b, da, db, ga, gb };
}
test("b19a restores both languages for every scale and every phase", () => {
  for (const { draw, options } of diagrams) {
    assert.equal(options.initial, 0);
    assert.ok(options.seconds > 0);
    assert.deepEqual([options.min, options.max, options.step], [0, 7, 1]);
    assert.deepEqual(options.stops, [1, 2, 3, 5]);
    assert.deepEqual(
      options.choices.map((c) => c[1]),
      cases.map((c) => c.mode)
    );
    for (const [mode, c] of cases.entries())
      for (let x = 0; x <= 7; x++) {
        const link = new URL(frames.url("https://example.org/BASICS/19/", "b19a", x, mode));
        assert.equal(link.hash, "#figure-b19a");
        const saved = frames.read(link.search, "b19a", options);
        assert.deepEqual(saved, { x, mode });
        const restored = draw(saved.x, options.choices[saved.mode][1], 265);
        draw(7, "matched", 265);
        assert.equal(draw(x, c.mode, 265), restored);
      }
  }
});
test("positive scaling preserves all original scores, including points between and outside switches", () => {
  for (let j = -20; j <= 80; j++) {
    const s = j / 20;
    for (const c of [1 / 16, 0.5, 1, 2, 7, 16]) close(score(c, 1 / c, s), score(1, 1, s));
  }
  assert.equal(score(-1, -1, 2), 2);
  assert.equal(score(1, 1, 2), 1);
  for (const { draw } of diagrams)
    for (const { mode } of cases) {
      const start = draw(1, mode, 300);
      assert.deepEqual(readings(start), [1, 0.5, 1, 0.5]);
      assert.match(start, /A · 3\/4 · q₁₁/);
      assert.match(start, /B · 3\/4 · q₁₁/);
    }
});
test("the slopes use both old parameters and intermediates are fractions of one simultaneous step", () => {
  for (const { draw } of diagrams)
    for (const c of cases)
      for (let k = 0; k <= 7; k++) {
        const html = draw(k, c.mode, 242),
          tags = labels(html);
        const numbers = readings(html);
        const percent = [0, 0, 0, 0, 0.25, 0.5, 0.75, 1][k];
        for (const i of [0, 1]) {
          const { a, b, ga, gb, da, db } = expected(c, i);
          const wide = a + percent * da,
            high = b + percent * db;
          assert.equal(at(tags, 186)[i], k < 2 ? "g ·" : "g " + pair(ga, gb));
          assert.equal(at(tags, 206)[i], k < 3 ? "Δ ·" : "Δ " + pair(da, db));
          assert.equal(at(tags, 139)[i], show(wide) + " × " + show(high));
          assert.equal(at(tags, 158)[i], "ab = " + show(wide * high, 6));
          const q = score(wide, high, 2);
          close(numbers[2 * i], q, 0.000000501);
          close(numbers[2 * i + 1], loss(wide, high), 0.00000501);
          const hits = [0, 1, 1, 2].filter((s) => score(wide, high, s) > 0.5 === (s === 1)).length;
          assert.ok(html.includes((i ? "B" : "A") + " · " + hits + "/4 · q₁₁"));
        }
        if (c.mode === "matched") assert.deepEqual(numbers.slice(0, 2), numbers.slice(2, 4));
      }
});
test("the strips, corner and actual plotted scores use the same area", () => {
  for (const { draw } of diagrams)
    for (const c of cases)
      for (let k = 4; k <= 7; k++) {
        for (const width of [242, 320, 680, 960]) {
          const html = draw(k, c.mode, width);
          const cards = rects(html).filter((r) => r.y < 140);
          const endpoints = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)];
          assert.equal(cards.length, 12);
          assert.equal(endpoints.length, 2);
          for (const i of [0, 1]) {
            const { a, b, da, db } = expected(c, i);
            const [old, side, top, corner, outline, now] = cards.slice(i * 6, i * 6 + 6);
            const d = old.w / a;
            close(old.h, b * d);
            const area = (r) => (r.w * r.h) / (d * d);
            const t = (k - 3) / 4;
            close(area(old), 1);
            close(area(outline), 1);
            close(area(side), t * da * b);
            close(area(top), t * db * a);
            close(area(corner), t * t * da * db);
            close(area(now), area(old) + area(side) + area(top) + area(corner));
            close(now.y + now.h, 118);
            const end = endpoints.find((x) => +x[3] === (i ? 4.7 : 6.4));
            close((292 - end[2]) / 38, 2 - area(now));
          }
        }
      }
});
test("correct labels can hide a rising loss, and a smaller shared rate reverses the loss ordering", () => {
  for (const { draw } of diagrams) {
    for (const c of cases) {
      const html = draw(7, c.mode, 300);
      assert.match(html, /A · 4\/4 · q₁₁/);
      assert.match(html, /B · 4\/4 · q₁₁/);
      const [a, la, b, lb] = readings(html);
      assert.deepEqual([a, b], c.score);
      close(la, (a * a) / 2, 0.00000501);
      close(lb, (b * b) / 2, 0.00000501);
      if (c.mode === "double" || c.mode === "half") assert.ok(la < 0.5 && lb > 0.5);
      if (c.mode === "small") assert.ok(la > lb);
      if (c.mode === "matched") {
        assert.match(html, /B · η 2, 0\.125/);
        assert.equal(la, lb);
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
test("all localized frame labels, rectangles and markers fit from phone to enlarged view", () => {
  for (const { draw } of diagrams)
    for (const { mode } of cases)
      for (let k = 0; k <= 7; k++) {
        for (const width of [220, 236, 242, 250, 265, 280, 320, 360, 410, 480, 491, 492, 493, 736, 960])
          geometry(draw(k, mode, width), width);
      }
});
