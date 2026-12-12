"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { neuralLabs, decayTrial } = require("../docs/javascripts/neural.js");
const { frames } = require("../docs/javascripts/models.js");
const modes = ["split", "flat", "cancel", "strong", "bare", "tiny"];
const cases = [
  [-0.05, 0.05],
  [0, 0.05],
  [-0.1, 0.05],
  [-0.2, 0.05],
  [-0.05, 0],
  [-1e-10, 0.05],
];
const diagrams = [(cn) => cn, (_, en) => en].map((tr) => neuralLabs({ tr, fmt: String }).b23a);
function near(actual, expected, eps = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= eps, actual + " vs " + expected);
}
test("routing a positive shrinkage gradient can reverse the first adaptive step", () => {
  const {
    coupled: [l],
    separate: [r],
    sgd,
  } = decayTrial("split");
  near(l.pull, 0.1);
  near(r.pull, 0.1);
  near(l.a, 0.05);
  near(r.a, -0.05);
  near(l.m, 0.005);
  near(r.m, -0.005);
  near(l.v, 2.5e-6);
  near(r.v, 2.5e-6);
  near(l.mh, 0.05);
  near(r.mh, -0.05);
  near(l.rms, 0.05);
  near(r.rms, 0.05);
  near(l.shrink, 0);
  near(r.shrink, -0.01);
  near(l.theta, 1.900000019999996);
  near(r.theta, 2.089999980000004);
  near(decayTrial("bare").separate[0].theta - r.theta, 0.01);
  near(sgd, 1.995);
});
test("after turning decay off, a zero second gradient carries both histories forward", () => {
  const {
    coupled: [a, l],
    separate: [b, r],
  } = decayTrial("split");
  for (const [from, to] of [
    [a, l],
    [b, r],
  ]) {
    near(to.old, from.theta);
    near(to.a, 0);
    near(to.shrink, 0);
    near(to.m, 0.9 * from.m);
    near(to.v, 0.999 * from.v);
    near(to.rms, 0.035346494696697844);
    near(Math.abs(to.delta), 0.0670058064568077);
  }
  near(l.mh, 0.0236842105263158);
  near(r.mh, -0.0236842105263158);
  near(l.theta, 1.8329942135431883);
  near(r.theta, 2.157005786456812);
});
test("flat, cancel, strong, unpenalized and tiny signals expose different limits", () => {
  const flat = decayTrial("flat"),
    cancel = decayTrial("cancel");
  assert.deepEqual(
    flat.separate.map((a) => a.theta),
    [1.99, 1.99]
  );
  assert.ok(flat.coupled[1].theta < flat.coupled[0].theta);
  assert.deepEqual(
    cancel.coupled.map((a) => a.theta),
    [2, 2]
  );
  assert.ok(cancel.separate[0].theta > 2);
  const strong = decayTrial("strong"),
    bare = decayTrial("bare");
  assert.ok(strong.coupled[0].theta > strong.separate[0].theta && strong.separate[0].theta > 2);
  for (const i of [0, 1]) near(bare.coupled[i].theta, bare.separate[i].theta);
  const tiny = decayTrial("tiny").separate[0];
  near(tiny.a, -1e-10, 1e-23);
  near(tiny.v, 1e-23, 1e-36);
  near(tiny.adaptive, 0.1 / 101);
  near(tiny.theta, 1.990990099009901);
  assert.ok(tiny.delta < 0);
});
test("closed-form bias corrections reproduce every direction, scale and update", () => {
  for (const [id, mode] of modes.entries()) {
    const [g, lambda] = cases[id],
      state = decayTrial(mode);
    near(state.g1, g);
    near(state.lambda1, lambda);
    near(state.sgd, (1 - 0.1 * lambda) * 2 - 0.1 * g);
    for (const [i, branch] of [state.coupled, state.separate].entries()) {
      const a = i ? g : g + 2 * lambda;
      let theta = 2;
      for (const [step, row] of branch.entries()) {
        const avg = step ? (a * 9) / 19 : a;
        const rms = step ? Math.abs(a) * Math.sqrt(999 / 1999) : Math.abs(a);
        const direct = i && !step ? -0.2 * lambda : 0;
        const adaptive = (-0.1 * avg) / (rms + 1e-8);
        near(row.mh, avg, Math.abs(avg) * 1e-12);
        near(row.rms, rms, Math.abs(rms) * 1e-12);
        near(row.shrink, direct);
        near(row.adaptive, adaptive);
        near(row.delta, direct + adaptive);
        theta += direct + adaptive;
        near(row.theta, theta);
      }
    }
    const s = -g;
    assert.equal(
      state.coupled[0].delta < 0 && state.separate[0].delta > 0,
      lambda > 0 && s > 1e-8 / 9 && s < 0.1
    );
  }
});

function geometry(html, width) {
  assert.match(html, /<svg role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(html, /undefined|Infinity|NaN/);
  const [, w, h] = html.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  assert.equal(w, Math.max(width, 240));
  const span = Math.min(w - 26, 506);
  const inside = (x, y) => assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, "outside " + [x, y, w, h]);
  for (const [, x, y, a, b] of html.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    assert.ok(+a >= 0 && +b >= 0);
    inside(+x, +y);
    inside(+x + +a, +y + +b);
  }
  for (const [, x, y, a, b] of html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+x, +y);
    inside(+a, +b);
  }
  for (const [, path] of html.matchAll(/<path d="([^"]+)"/g)) {
    const points = path
      .split(/\s+/)
      .filter((x) => !/[MLQC]/.test(x))
      .map(Number);
    for (let q = 0; q < points.length; q += 2) inside(points[q], points[q + 1]);
  }
  const boxes = [];
  for (const [, cx, cy, s] of html.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g)) {
    const x = +cx,
      y = +cy;
    const len = Array.from(s, (c) =>
      /\p{Mark}/u.test(c) ? 0 : /[ .]/.test(c) ? 3.9 : /[₂₁]/.test(c) ? 5 : /[λθΔ]/.test(c) ? 8.8 : 7.6
    ).reduce((a, b) => a + b);
    const min = x - len / 2,
      max = x + len / 2;
    inside(min, y - 12);
    inside(max, y + 3);
    if (y <= 314) assert.ok(len <= span / 2 - 8, s + " too large for " + w);
    for (const r of boxes)
      if (Math.abs(r.y - y) < 15) assert.ok(min >= r.max || max <= r.min, s + " vs " + r.s);
    boxes.push({ min, max, s, y });
  }
}
test("phase labels reveal state only when available, including carried averages in frame six", () => {
  for (const { draw } of diagrams) {
    const f = (k, m = "split") => draw(k, m, 265);
    assert.match(f(0), /a = \?/);
    assert.match(f(1), /a = −0\.05/);
    assert.match(f(1), /m = \?/);
    assert.match(f(2), /v=2\.5e−6/);
    assert.match(f(3), /m̂ = −0\.05/);
    assert.match(f(3), /r = 0\.05/);
    assert.match(f(4), /D = −0\.01/);
    assert.match(f(4), /Δθ = \?/);
    assert.match(f(5), /Δθ ≈ 0\.09/);
    assert.match(f(6), /m₁ = −0\.005/);
    assert.match(f(7), /m = −0\.0045/);
    assert.match(f(8), /r ≈ 0\.03535/);
    assert.match(f(9), /A ≈ 0\.06701/);
    assert.match(f(10), /1\.83299/);
    assert.match(f(10), /2\.15701/);
    assert.match(f(5, "tiny"), /1\.99099/);
  }
});
test("both number lines and all signed move bars reflect the computed values", () => {
  for (const { draw } of diagrams)
    for (const mode of modes) {
      const t = decayTrial(mode);
      for (const width of [224, 265, 628]) {
        const w = Math.max(width, 240),
          span = Math.min(w - 26, 506),
          mid = w / 2;
        const x0 = mid - span / 2 + 28,
          x1 = mid + span / 2 - 7;
        for (let k = 0; k <= 10; k++) {
          const html = draw(k, mode, width);
          const markers = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="4\.6"/g)];
          assert.equal(markers.length, 2);
          const complete = Math.floor(k / 5),
            step = k > 5 ? 1 : 0;
          const lanes = [t.coupled, t.separate];
          const expected = [];
          for (const [j, lane] of lanes.entries()) {
            const parameter = complete ? lane[complete - 1].theta : 2;
            near(1.8 + (0.4 * (markers[j][1] - x0)) / (x1 - x0), parameter);
            if (k - step * 5 >= 4) {
              for (const v of [lane[step].adaptive, lane[step].shrink]) if (v !== 0) expected.push(v);
            }
          }
          const bars = [
            ...html.matchAll(
              /<line x1="([^"]+)" y1="[^"]+" x2="([^"]+)" y2="[^"]+" stroke="[^"]+" stroke-width="4\.5"/g
            ),
          ];
          assert.equal(bars.length, expected.length);
          bars.forEach(([, x, X], i) => near(((X - x) * 0.11) / (span / 4 - 12), expected[i]));
        }
      }
    }
});
test("both locales support every frame and preset with bounded geometry and shareable state", () => {
  for (const { draw, options } of diagrams) {
    assert.deepEqual(
      options.choices.map((v) => v[1]),
      modes
    );
    assert.equal(options.max, 10);
    assert.equal(options.min, 0);
    assert.deepEqual(options.stops, [1, 3, 5, 8, 10]);
    for (const [mode, key] of modes.entries())
      for (let x = 0; x <= 10; x++) {
        const link = new URL(frames.url("https://example.org/BASICS/23/", "b23a", x, mode));
        assert.equal(link.hash, "#figure-b23a");
        assert.deepEqual(frames.read(link.search, "b23a", options), { x, mode });
        for (const width of [219, 240, 256, 265, 300, 320, 450, 520, 650, 940])
          geometry(draw(x, key, width), width);
      }
  }
});
