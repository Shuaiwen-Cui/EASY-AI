const test = require("node:test");
const assert = require("node:assert/strict");
const labs = require("../docs/javascripts/classical.js");
const models = require("../docs/javascripts/models.js");
const fmt = (value, digits = 3) => value.toFixed(digits);
const english = labs({ tr: (_, en) => en, fmt });

function readings(id, x, choice = 0) {
  const lab = english["b" + id];
  const markup = lab.draw(x, lab.options.choices?.[choice][1], 680);
  return [...markup.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
}

test("lessons 11–18 render paired plots at each preset and option in both languages", () => {
  for (const tr of [(zh) => zh, (_, en) => en]) {
    const registry = labs({ tr, fmt });
    assert.equal(Object.keys(registry).length, 8);
    for (const { options: o, draw } of Object.values(registry)) {
      for (const [, choice] of o.choices || [["", null]]) {
        for (const x of [o.min, o.initial, o.max, ...(o.stops || [])]) {
          const html = draw(x, choice, 300);
          assert.equal((html.match(/<svg /g) || []).length, 2);
          assert.doesNotMatch(html, /NaN|Infinity|undefined(?!"? precision)|width="-|height="-/);
        }
      }
    }
  }
});

test("ROC and PR sensitivity to prevalence and agreement with lesson 10", () => {
  const pct = (x) => (x === null ? "—" : fmt(100 * x, 1) + "%");
  for (let t = 0; t <= 100; t++) {
    const c = models.classification(t);
    assert.deepEqual(readings(11, t), [pct(c.fp / 98), pct(c.recall), pct(c.precision)]);
    assert.deepEqual(readings(11, t, 1).slice(0, 2), readings(11, t).slice(0, 2));
  }
  assert.equal(readings(11, 40, 1)[2], "9.1%");
});

test("bias and variance give the risk of three equally weighted fits", () => {
  for (const l of [0, 2 / 3, 1, 4]) {
    const risk = [0, 1, 2].reduce((v, s) => v + (s / (1 + l) - 1) ** 2, 0) / 3;
    assert.equal(readings(12, l)[2], fmt(risk));
  }
});

test("different local and margin decisions, Gini gain and bootstrap MSE", () => {
  assert.deepEqual(readings(13, 4.5), ["A", "B", "2.0"]);
  assert.deepEqual(readings(13, 4.5, 1), ["B", "B", "2.0"]);
  assert.deepEqual(readings(13, 3.5, 2), ["A", "B", "1.0"]);
  assert.deepEqual(readings(14, 3), ["0.500", "0.200", "0.300"]);
  assert.equal(readings(14, 4, 1)[2], "0.189");
  assert.deepEqual(readings(15, 1), ["0.500", "1.625"]);
  assert.equal(readings(15, 2)[0], "0.625");
});

test("fixed points, soft assignments and reconstruction invariants", () => {
  assert.deepEqual(
    [0, 1].map((i) => readings(16, 3, i)[2]),
    ["4", "36"],
  );
  assert.equal(readings(17, 0)[2], "50.0%");
  assert.equal(readings(17, 1)[2], "88.1%");
  assert.equal(readings(17, 1, 1)[2], "98.2%");
  for (let angle = 0; angle <= 180; angle++) {
    const [v, e] = readings(18, angle).map(Number);
    assert.equal(v + e, 5);
  }
  assert.deepEqual(readings(18, 45), ["4.00", "1.00", "80.0%"]);
});
