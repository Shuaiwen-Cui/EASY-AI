"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { neuralLabs } = require("../docs/javascripts/neural.js");
const { frames } = require("../docs/javascripts/models.js");
const diagrams = [(cn) => cn, (_cn, en) => en].map((tr) => neuralLabs({ tr, fmt: String }).b21a);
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

const rates = [0.5, 0.4, 0.25, 0.1];
const near = (x, y, d = 1e-9) => assert.ok(Math.abs(x - y) < d, x + " vs " + y);
const loss = (w, v) => 0.5 * (v * Math.max(0, 2 * w - 1)) ** 2;
const slope = (f, x, h = 0.01) => (f(x + h) - f(x - h)) / (2 * h);
const show = (x) => String(+x.toFixed(4)).replace("-", "−");
const readings = (html) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => Number(m[1].replace("−", "-")));
const chart = (html, thick = 2) =>
  [
    ...html.matchAll(
      /<path d="M([\d.]+) ([\d.]+)Q([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)" stroke="[^"]+" stroke-width="(\d+)"/g
    ),
  ]
    .filter((m) => +m[7] === thick)
    .map((m) => m.slice(1, 7).map(Number));
const dots = (html) =>
  [...html.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));

test("b21a bookmarks restore every rate, stage and language independently", () => {
  for (const { options: o, draw } of diagrams) {
    assert.deepEqual([o.min, o.max, o.initial, o.step], [0, 8, 0, 1]);
    assert.deepEqual(
      o.choices.map((c) => c[1]),
      rates
    );
    assert.ok(o.seconds > 0);
    assert.deepEqual(o.stops, [2, 4, 5]);
    for (const [mode, rate] of rates.entries())
      for (let x = 0; x <= 8; x++) {
        const url = new URL(frames.url("https://example.org/DEEP_LEARNING/backprop/", "b21a", x, mode));
        assert.equal(url.hash, "#figure-b21a");
        const saved = frames.read(url.search, "b21a", o);
        assert.deepEqual(saved, { x, mode });
        const expected = draw(saved.x, o.choices[saved.mode][1], 265);
        draw(8, 0.1, 265);
        assert.equal(draw(x, rate, 265), expected);
      }
  }
});

test("independent loss differences recover the two valid gradients and isolate the mixed product", () => {
  const gv = slope((v) => loss(1.5, v), 0.5);
  near(gv, 2);
  near(loss(1.49, -0.5), 0.49005);
  near(loss(1.51, -0.5), 0.51005);
  for (const rate of rates) {
    const v = 0.5 - 2 * rate;
    const g = [slope((w) => loss(w, 0.5), 1.5), 2 * v, slope((w) => loss(w, v), 1.5)];
    near(g[0], 1);
    near(g[2], (1 - 4 * rate) ** 2);
    if (rate > 0.25) assert(g[1] < 0 && g[2] > 0);
    for (const { draw } of diagrams)
      for (let k = 0; k <= 8; k++) {
        const html = draw(k, rate, 265),
          marks = labels(html);
        assert.deepEqual(at(marks, 16), ["w₀ = 1.5", "a = 2", "∂L/∂v = " + (k >= 1 ? "2" : "…")]);
        assert.deepEqual(at(marks, 43), ["v₀ = 0.5", "v₁ = " + (k >= 2 ? show(v) : "…")]);
        assert.deepEqual(at(marks, 62), ["e₀ = 1", "e₁ = " + (k >= 5 ? show(2 * v) : "…")]);
        const [initial, ...updates] = readings(html);
        near(initial, 0.5);
        assert.equal(updates.length, 3);
        for (let i = 0; i < 3; i++) {
          const mid = 124 + 104 * i,
            active = k >= i + 3;
          const left = i === 2 ? 2 * v : 1,
            right = i === 0 ? 0.5 : v;
          assert.deepEqual(at(marks, mid - 5), [i === 2 ? "e₁" : "e₀", i === 0 ? "v₀" : "v₁"]);
          assert.deepEqual(at(marks, mid + 12), active ? [show(left), show(right)] : ["…", "…"]);
          assert.equal(at(marks, mid + 4).at(-1), active ? show(g[i]) : "…");
          const part = k < 6 ? 0 : 2 ** (k - 8);
          near(updates[i], -part * rate * g[i]);
          const w = 1.5 + updates[i],
            L = loss(w, k < 2 ? 0.5 : v);
          assert.equal(at(marks, mid + 48)[0], "w = " + show(w));
          const shown = at(marks, mid + 67)[0];
          near(Number(shown.slice(4)), L, 0.00005000001);
          assert.equal(shown.includes("≈"), Math.abs(Number(shown.slice(4)) - L) > 1e-10);
        }
      }
  }
});

test("all three quadratic curves and markers follow the indicated loss, including the flat case", () => {
  const mix = (l, m, r, t) => (1 - t) ** 2 * l + 2 * t * (1 - t) * m + t * t * r;
  for (const { draw } of diagrams)
    for (const rate of rates)
      for (const width of [242, 529, 530, 740])
        for (let k = 0; k <= 8; k++) {
          const html = draw(k, rate, width),
            paths = chart(html),
            positions = dots(html);
          const v = k < 2 ? 0.5 : 0.5 - 2 * rate,
            wide = width >= 530,
            scale = wide ? 46 : 39;
          const dw = readings(html).slice(1),
            moved = chart(html, 5);
          assert.equal(moved.length, dw.filter((n) => n !== 0).length);
          assert.equal(paths.length, 3);
          assert.equal(positions.length, 3);
          for (const [i, [x0, y0, xc, yc, x1, y1]] of paths.entries()) {
            const axis = 104 + (wide ? 72 : 104) * i + (wide ? 60 : 92);
            for (let tick = 0; tick <= 20; tick++) {
              const t = tick / 20;
              near(mix(x0, xc, x1, t), x0 + t * (x1 - x0));
              near((axis - mix(y0, yc, y1, t)) / scale, loss(1 + t, v));
            }
            const [x, y] = positions[i],
              w = 1.5 + dw[i];
            near((x - x0) / (x1 - x0), w - 1);
            near((axis - y) / scale, loss(w, v));
            if (dw[i]) {
              const [u, j, m, t, z, h] = moved.shift();
              near(u, xc);
              near(j, axis - scale * loss(1.5, v));
              near(m, (u + x) / 2);
              near(z, x);
              near(h, y);
              near((axis - mix(j, t, h, 0.5)) / scale, loss(1.5 + dw[i] / 2, v));
            }
          }
        }
});

test("one sign error can raise the loss or stay hidden beneath the improvement of the last layer", () => {
  const run = (eta) => {
    const v = 0.5 - 2 * eta;
    return readings(diagrams[0].draw(8, eta, 242))
      .slice(1)
      .map((d) => loss(1.5 + d, v));
  };
  assert.deepEqual(run(0.5), [0.125, 1.125, 0.125]);
  const [a, b, c] = run(0.4);
  near(a, 0.0648);
  near(b, 0.276768);
  near(c, 0.13189248);
  assert.ok(loss(1.5, -0.3) < b && b < loss(1.5, 0.5));
  assert.deepEqual(run(0.25), [0, 0, 0]);
  assert.deepEqual(readings(diagrams[0].draw(8, 0.25, 242)), [0.5, -0.25, 0, 0]);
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
    for (const eta of rates)
      for (let k = 0; k <= 8; k++) {
        for (const width of [220, 236, 242, 250, 265, 280, 320, 360, 410, 480, 529, 530, 531, 736, 960])
          geometry(draw(k, eta, width), width);
      }
});
