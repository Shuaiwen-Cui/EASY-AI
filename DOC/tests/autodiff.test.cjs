"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {
  trace,
  evaluate,
  linearize,
  jacobian,
  seeds,
  difference,
  fork,
  products,
  check,
} = require("../docs/javascripts/autodiff.js");

const en = (_, s) => s,
  zh = (s) => s;
const total = (xs) => xs.reduce((a, b) => a + b, 0);
function close(a, b, eps = 1e-9) {
  assert.ok(Math.abs(a - b) < eps, String(a) + " versus " + String(b));
}
test("tape builds values before seeding and accumulates reverse edges", () => {
  const empty = { x: null, y: null, a: null, b: null, L: null };
  for (let n = 0; n < 4; n++) {
    assert.deepEqual(trace(n, 0).g, empty);
    assert.deepEqual(trace(n, 0).inputs, {
      x: 2,
      y: 3,
      a: n < 1 ? null : 6,
      b: n < 2 ? null : 5,
      L: n < 3 ? null : 30,
    });
  }
  assert.deepEqual(trace(4, 0).g, { x: 0, y: 0, a: 0, b: 0, L: 1 });
  assert.deepEqual(trace(5, 0).g, { x: 0, y: 0, a: 5, b: 6, L: 1 });
  assert.deepEqual(trace(6, 0).g, { x: 6, y: 6, a: 5, b: 6, L: 1 });
  assert.deepEqual(trace(7, 0).g, { x: 21, y: 16, a: 5, b: 6, L: 1 });
  assert.deepEqual(trace(7, 0).viaA, [15, 10]);
  assert.deepEqual(trace(7, 0).viaB, [6, 6]);
  assert.deepEqual(trace(7, 3).g, { x: 15, y: 10, a: 5, b: 6, L: 1 });
  assert.match(fork(7, 3, 240, en), /Deliberate bug/);
});

test("cancellation in one partial and a zero value with a nonzero gradient", () => {
  for (const [idx, [x, y]] of [
    [2, 3],
    [-1, 2],
    [2, -2],
  ].entries()) {
    const { inputs, g } = trace(7, idx);
    close(inputs.L, x * x * y + x * y * y);
    assert.equal(g.x, 2 * x * y + y * y);
    assert.equal(g.y, x * x + 2 * x * y);
    assert.deepEqual(linearize(x, y, [1, 1], [1, 0, 0]).jtu, [g.x, g.y]);
  }
  assert.equal(trace(7, 1).g.x, 0);
  assert.equal(trace(7, 1).g.y, -3);
  const { inputs, g } = trace(7, 2);
  close(inputs.L, 0);
  assert.deepEqual([g.x, g.y], [-4, -4]);
});

test("each pictured seed is a separate numerical experiment", () => {
  const expected = [
    [[5, 1, 0], [18, 15], 3],
    [[21, 3, 1], [21, 16], 21],
    [[37, 5, 2], [21, 16], 37],
    [[16, 2, 1], [-3, 0], 0],
  ];
  assert.deepEqual(jacobian(2, 3), [
    [21, 16],
    [3, 2],
    [1, 1],
  ]);
  for (const [i, { u, v }] of seeds.entries()) {
    const { left, right, jv, jtu } = linearize(2, 3, v, u);
    assert.deepEqual([jv, jtu, left], expected[i]);
    assert.equal(left, right);
    assert.ok(products(6, i, 265, en).includes("uᵀ(Jv) = " + left + " = vᵀ(Jᵀu)"));
  }
});

test("pushforward and pullback match direct polynomial expansion away from the pictured point", () => {
  for (let x = -3; x <= 3; x++)
    for (let y = -4; y <= 4; y++) {
      const J = [
        [2 * x * y + y * y, x * x + 2 * x * y],
        [y, x],
        [1, 1],
      ];
      jacobian(x, y).forEach((row, i) => row.forEach((z, j) => close(z, J[i][j])));
      for (const [v, u] of [
        [
          [2, -3],
          [-4, 8, 2],
        ],
        [
          [0, 0],
          [7, 1, 2],
        ],
        [
          [1, 5],
          [0, 0, 0],
        ],
      ]) {
        const { jv, jtu, left, right } = linearize(x, y, v, u);
        const dot = (a, b) => total(a.map((s, i) => s * b[i]));
        jv.forEach((q, i) => close(q, dot(J[i], v)));
        jtu.forEach((q, i) =>
          close(
            q,
            dot(
              J.map((r) => r[i]),
              u
            )
          )
        );
        close(dot(u, jv), left);
        close(dot(v, jtu), right);
        close(left, right);
        // Direct central difference has a known cubic remainder along this v.
        const p = (t) => evaluate(x + t * v[0], y + t * v[1]).L;
        close((p(1) - p(-1)) / 2, jv[0] + v[0] * v[1] * (v[0] + v[1]));
      }
    }
});

test("truncation error, cancellation and input rounding remain distinct", () => {
  for (let n = 0; n <= 17; n++) {
    const { minus, plus, h, center, ad, error } = difference(n, 0);
    const expanded = (t) => 30 + 37 * t + 15 * t * t + 2 * t * t * t;
    close(minus, expanded(-h), 1e-12);
    close(plus, expanded(h), 1e-12);
    assert.equal(ad, 37);
    assert.equal(error, Math.abs(center - 37));
    if (n <= 4) close(center, 37 + 2 * h * h);
    if (n >= 16) {
      assert.equal(plus, 30);
      assert.equal(minus, 30);
      assert.equal(center, 0);
      assert.equal(error, 37);
    }
  }
  assert.equal(difference(0, 0).center, 39);
  assert.ok(difference(5, 0).error < 1e-8);
  assert.ok(difference(14, 0).error > 0.1);
});
test("the ReLU programs separate derivative existence from agreement with AD", () => {
  for (let n = 0; n <= 17; n++) {
    const identity = difference(n, 1),
      corner = difference(n, 2);
    assert.deepEqual([identity.left, identity.center, identity.right, identity.ad], [1, 1, 1, 0]);
    assert.deepEqual([corner.left, corner.center, corner.right, corner.ad], [-1, 0, 1, 0]);
    for (const [m, q] of [
      [1, identity],
      [2, corner],
    ]) {
      assert.equal(q.minus, m === 1 ? -q.h : q.h);
      assert.equal(q.plus, q.h);
    }
  }
});
test("plotted error uses a logarithmic axis and the actual floating point samples", () => {
  for (const w of [240, 265, 480, 760]) {
    for (let n = 0; n <= 17; n++) {
      const html = check(n, 0, w, en);
      const points = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)];
      assert.equal(points.length, 18);
      const [, x, y, r] = points[n];
      close(+x, 54 + ((w - 72) * n) / 17);
      close(+y, 38 + 13 * (2 - Math.log10(difference(n, 0).error)));
      assert.ok(+r > 5);
    }
  }
});

function paths(html) {
  return [...html.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
}
function pairs(d) {
  const values = d
    .split(/\s+/)
    .filter((x) => !/^[A-Z]$/.test(x))
    .map(Number);
  assert.equal(values.length % 2, 0);
  return Array.from({ length: values.length / 2 }, (_, i) => [values[2 * i], values[2 * i + 1]]);
}

// Use conservative glyph widths as a dependency-free regression check.
function checkGeometry(html, w) {
  assert.doesNotMatch(html, /undefined|NaN|Infinity/);
  assert.match(html, /<svg [^>]*role="img" aria-label="[^"]+"/);
  assert.match(html, /class="autodiff-values"/);
  assert.match(html, /class="autodiff-caption"/);
  const [_, width, height] = html.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.equal(+width, w);
  const inside = (x, y) =>
    assert.ok(x >= -1e-8 && x <= w + 1e-8 && y >= 0 && y <= +height, String([x, y, width, height]));
  for (const [, x, y, a, b] of html.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    assert.ok(+a >= 0 && +b >= 0);
    inside(+x, +y);
    inside(Number(x) + Number(a), Number(y) + Number(b));
  }
  for (const [, x, y, r] of html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(Number(x) + Number(r), Number(y) + Number(r));
  }
  for (const [, a, b, x, y] of html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+a, +b);
    inside(+x, +y);
  }
  for (const d of paths(html)) {
    for (const p of pairs(d)) inside(...p);
  }
  const labels = [];
  for (const [, x, y, anchor, value] of html.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)"[^>]*>([^<]+)<\/text>/g
  )) {
    const length = total(
      Array.from(value, (c) => (/\p{Script=Han}|\u3000/u.test(c) ? 12 : /[. ,]/.test(c) ? 4 : 7.4))
    );
    const l = x - length * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0);
    const r = l + length;
    inside(l, y - 11);
    inside(r, Number(y) + 3);
    for (const box of labels) {
      if (Math.abs(y - box.y) < 14)
        assert.ok(l >= box.r || r <= box.l, box.value + " overlaps " + value + " at " + w);
    }
    labels.push({ l, r, y, value });
  }
}

test("all 114 frames per language and width have readable text, valid coordinates and no overlapping labels", () => {
  for (const tr of [en, zh]) {
    for (const w of [240, 265, 320, 420, 680, 760]) {
      for (const [render, last, choices] of [
        [fork, 7, 4],
        [products, 6, 4],
        [check, 17, 3],
      ]) {
        for (let mode = 0; mode < choices; mode++) {
          for (let n = 0; n <= last; n++) checkGeometry(render(n, mode, w, tr), w);
        }
      }
    }
  }
});
