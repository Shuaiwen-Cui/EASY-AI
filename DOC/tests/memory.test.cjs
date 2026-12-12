"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { memoryTrial, neuralLabs } = require("../docs/javascripts/neural.js");
const { frames } = require("../docs/javascripts/models.js");

const order = ["keep", "quiet", "cancel", "replace", "feedback"];
const diagrams = [(zh) => zh, (_, en) => en].map((tr) => neuralLabs({ tr, fmt: String }).b27a);
function close(actual, expected, tolerance = 1e-11) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + " != " + expected);
}

test("each gate scales its own branch and each write is added to the retained cell", () => {
  for (const mode of order) {
    const {
      steps: [a, b, c],
    } = memoryTrial(mode);
    close(a.old, 0);
    close(a.c, 0.6);
    close(a.h, 0.26852478349901765);
    close(b.old, 0.6);
    close(b.kept, 0.3);
    close(c.old, b.c);
    close(c.kept, 0.8 * b.c);
    close(c.write, 0);
    for (const row of [a, b, c]) {
      for (const gate of [row.f, row.i, row.o]) assert.ok(gate > 0 && gate < 1);
      assert.ok(Math.abs(row.g) < 1);
      close(row.kept, row.old * row.f);
      close(row.write, 0.75 * row.g);
      close(row.c, row.kept + row.write);
      close(row.h, row.o * Math.tanh(row.c));
    }
  }
});
test("quiet and cancellation have different memories and output sensitivities", () => {
  const keep = memoryTrial("keep"),
    quiet = memoryTrial("quiet"),
    cancel = memoryTrial("cancel");
  assert.deepEqual(
    keep.steps.map((x) => x.c),
    quiet.steps.map((x) => x.c)
  );
  close(keep.steps[1].h, 0.005826252249031818);
  close(keep.steps[2].h, 0.21194617458464815);
  close(quiet.steps[2].c, 0.24);
  close(quiet.steps[2].h, 0.004709914990769959);
  close(keep.dh3 / quiet.dh3, 45);
  close(cancel.steps[1].write, -0.3);
  close(cancel.steps[2].c, 0);
  close(cancel.steps[2].h, 0);
  close(cancel.dc3, 0.4);
  close(cancel.dh3, 0.36);
  close(memoryTrial("cancel", 0.1).steps[2].c, 0.04);
});
test("a stronger negative write reverses the sign but preserves the first clue’s local influence", () => {
  const s = memoryTrial("replace");
  close(s.steps[1].write, -0.6);
  close(s.steps[2].c, 0.24 - 0.48);
  close(s.steps[2].h, -0.21194617458464815);
  close(s.direct, 0.4);
  close(s.dc3, 0.4);
  close(memoryTrial("replace", 0.1).steps[2].c, -0.2);
});
test("matched forward traces can have opposite derivatives through the second forget gate", () => {
  const a = memoryTrial("keep"),
    b = memoryTrial("feedback");
  assert.deepEqual(a.steps, b.steps);
  close(a.viaGate, 0);
  close(a.direct, b.direct);
  close(b.dh1, 0.3557888812936113);
  close(b.df2, -1.4231555251744452);
  close(b.viaGate, -0.6831146520837338);
  close(b.dc3, -0.28311465208373376);
  close(b.dh3, -0.24067224853351807);
  close(memoryTrial("keep", 0.1).steps[2].c, 0.28);
  const changed = memoryTrial("feedback", 0.1);
  assert.equal(changed.reference, b.reference);
  close(changed.steps[1].f, 0.3685259587459926);
  close(changed.steps[2].c, 0.20637453689775587);
});
test("full slopes agree with independent central differences on and off the displayed trajectory", () => {
  const eps = 1e-5;
  for (const mode of order) {
    function probe(delta) {
      const c1 = 0.6 + delta,
        h1 = 0.5 * Math.tanh(c1);
      const f2 = mode === "feedback" ? 1 / (1 + Math.exp(16 * h1 - 8 * Math.tanh(0.6))) : 0.5;
      const c3 = 0.8 * c1 * f2 - (mode === "replace" ? 0.48 : mode === "cancel" ? 0.24 : 0);
      const h3 = (mode === "quiet" ? 0.02 : 0.9) * Math.tanh(c3);
      return [h1, f2, c3, h3];
    }
    for (const delta of [-0.2, -0.04, 0, 0.03, 0.14]) {
      const trial = memoryTrial(mode, delta);
      const left = probe(delta - eps),
        right = probe(delta + eps);
      [trial.dh1, trial.df2, trial.dc3, trial.dh3].forEach((v, j) =>
        close(v, (right[j] - left[j]) / (2 * eps), 1e-8)
      );
      close(trial.dc3, trial.direct + trial.viaGate);
      close(trial.dh3, trial.dc3 * trial.readSlope);
    }
  }
});

function labels(html) {
  return [...html.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g)].map(([, x, y, s]) => ({
    x: +x,
    y: +y,
    s,
  }));
}
test("the timeline reveals c on write and h only on read, with the same localized numerical labels", () => {
  for (const { draw } of diagrams) {
    for (const mode of order) {
      const { steps } = memoryTrial(mode);
      for (let k = 0; k <= 11; k++) {
        const tags = labels(draw(k, mode, 265));
        for (const [j, { c, h }] of steps.entries()) {
          const fmt = (n) => String(+n.toFixed(4)).replace("-", "−");
          assert.equal(tags.filter((a) => a.y === 134)[j].s, "c " + (k >= 3 * j + 2 ? fmt(c) : "·"));
          assert.equal(tags.filter((a) => a.y === 151)[j].s, "h " + (k >= 3 * j + 3 ? fmt(h) : "·"));
        }
      }
    }
    assert.match(draw(9, "quiet", 265), /h₃ ≈ 0.0047/);
    assert.match(draw(11, "cancel", 265), /dh₃\/dc₁ ≈ 0.36/);
    assert.match(draw(11, "feedback", 265), /dc₃\/dc₁ ≈ −0.2831/);
    assert.match(draw(11, "feedback", 265), /dh₃\/dc₁ ≈ −0.2407/);
  }
});
test("orange probes hold the gate fixed at k=10 and recompute the full path at k=11", () => {
  for (const { draw } of diagrams) {
    for (let k = 9; k <= 11; k++) {
      const html = draw(k, "feedback", 265);
      const markers = [
        ...html.matchAll(
          /<line x1="[^"]+" y1="([^"]+)" x2="[^"]+" y2="([^"]+)" stroke="var\(--a-tan\)" stroke-width="2\.5"/g
        ),
      ];
      assert.equal(markers.length, k === 9 ? 0 : 3);
      const targets = k === 10 ? [0.7, 0.35, 0.28] : [0.7, 0.25796817112219483, 0.20637453689775587];
      markers.forEach(([, y, Y], i) => {
        close(+y, +Y);
        close((88 - y) / 86, targets[i]);
      });
    }
  }
});

function geometry(html, width) {
  assert.match(html, /<svg role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined/);
  const [, w, h] = html.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.equal(+w, Math.max(width, 232));
  const inside = (x, y) => assert.ok(x >= 0 && y >= 0 && x <= +w && y <= +h, [x, y, w, h].join(" "));
  for (const [, x, y, s, t] of html.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    assert.ok(+s >= 0 && +t >= 0);
    inside(+x, +y);
    inside(+x + +s, +y + +t);
  }
  for (const [, x, y, X, Y] of html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+x, +y);
    inside(+X, +Y);
  }
  for (const [, d] of html.matchAll(/<path d="([^"]+)"/g)) {
    const coords = d
      .split(/\s+/)
      .filter((n) => !/[MCL]/.test(n))
      .map(Number);
    for (let i = 0; i < coords.length; i += 2) inside(coords[i], coords[i + 1]);
  }
  const boxes = [];
  for (const { x, y, s } of labels(html)) {
    const length = Array.from(s, (c) =>
      /\p{Script=Han}/u.test(c) ? 12.5 : /[\s.]/.test(c) ? 3.9 : /[₀₁₂₃²]/.test(c) ? 6 : 7.5
    ).reduce((a, b) => a + b, 0);
    const l = x - length / 2,
      r = x + length / 2;
    inside(l, y - 11);
    inside(r, y + 3);
    const span = Math.min(w - 12, 582);
    const allowed = y < 160 ? span / 3 - 4 : y <= 226 ? span / 2 - 9 : Math.min(282, span - 12);
    assert.ok(length <= allowed, s + " cannot fit in " + allowed);
    for (const box of boxes)
      if (Math.abs(box.y - y) < 14) assert.ok(l >= box.r || r <= box.l, s + " overlaps " + box.s);
    boxes.push({ l, r, y, s });
  }
}
test("all frames have valid geometry and survive a bookmarked replay in English and Chinese", () => {
  for (const { draw, options } of diagrams) {
    assert.deepEqual(
      options.choices.map((a) => a[1]),
      order
    );
    assert.deepEqual(options.stops, [3, 6, 9, 11]);
    assert.ok(options.seconds > 0);
    for (const [mode, name] of order.entries()) {
      for (let x = 0; x <= 11; x++) {
        const link = new URL(frames.url("https://example.org/BASICS/27/", "b27a", x, mode));
        assert.equal(link.hash, "#figure-b27a");
        assert.deepEqual(frames.read(link.search, "b27a", options), { x, mode });
        for (const width of [220, 232, 240, 265, 300, 320, 420, 650, 840])
          geometry(draw(x, name, width), width);
      }
    }
  }
});
