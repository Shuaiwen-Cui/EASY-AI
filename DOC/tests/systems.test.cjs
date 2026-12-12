const test = require("node:test");
const assert = require("node:assert/strict");
const systemsLabs = require("../docs/javascripts/systems.js");
const fmt = (x, n = 3) => x.toFixed(n);
const english = systemsLabs({ tr: (_, en) => en, fmt });

function render(id, value, choice = 0) {
  const lab = english["b" + id];
  return lab.draw(value, lab.options.choices[choice][1], 680);
}
function readings(...args) {
  return [...render(...args).matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
}

test("systems diagrams have finite geometry throughout the controls in both languages", () => {
  for (const tr of [(zh) => zh, (_, en) => en]) {
    const labs = systemsLabs({ tr, fmt });
    assert.equal(Object.keys(labs).length, 8);
    for (const { options: o, draw } of Object.values(labs)) {
      for (const [, c] of o.choices) {
        const steps = Math.round((o.max - o.min) / o.step);
        for (let i = 0; i <= steps; i++) {
          const html = draw(+(o.min + i * o.step).toFixed(3), c, 300);
          assert.match(html, /<svg .*role="img"/);
          assert.doesNotMatch(html, /NaN|Infinity|undefined|width="-|height="-/);
        }
      }
    }
  }
});

test("repeated token IDs share embeddings but use distinct positions", () => {
  assert.deepEqual(readings(28, 4), ["3", "3 × 2"]);
  assert.deepEqual(readings(28, 4, 1), ["5", "5 × 2"]);
  assert.match(render(28, 1), /X\[0\].*?\(1, 2\)/);
  assert.match(render(28, 4), /X\[2\].*?\(1, 3\)/);
  assert.match(render(28, 4, 1), /X\[3\].*?\(1, 1.5\)/);
});

test("temperature moves the sampled interval without changing the logit winner", () => {
  assert.deepEqual(readings(30, 0.5), ["ball", "ball", "0.143"]);
  assert.deepEqual(readings(30, 1), ["ball", "fish", "0.408"]);
  assert.deepEqual(readings(30, 1, 1), ["ball", "light", "0.408"]);
});

test("A* finds the same shortest path cost with fewer pops; h=0 matches BFS", () => {
  const end = english.b31.options.max;
  assert.equal(end, 36);
  assert.match(render(31, 13), /13 popped.*13 popped.*Shortest · 11/);
  assert.equal(render(31, end).match(/Shortest · 11/g).length, 2);
  assert.equal(render(31, end, 1).match(/36 popped/g).length, 2);
});

test("delay discounts terminal rewards exactly once per preceding move", () => {
  assert.match(render(32, 0.8), /5\.120/);
  assert.match(render(32, 0.8, 1), /3\.277/);
  assert.equal(readings(32, 0.7)[2], "Near");
  assert.equal(readings(32, 0.71)[2], "Far");
  assert.equal(readings(32, 0.8, 1)[2], "Near");
});

test("exploration replay discovers B on its second visit", () => {
  assert.deepEqual(readings(33, 4), ["Explore", "6", "10"]);
  assert.match(render(33, 4), /Q\(B\).*3\.000/);
  assert.deepEqual(
    [0, 1, 2].map((c) => readings(33, 12, c)[2]),
    ["54", "24", "42"]
  );
});

test("a reading arriving at the cutoff qualifies, a later one falls back", () => {
  assert.deepEqual(readings(34, 1), ["9", "9", "0"]);
  assert.deepEqual(readings(34, 2), ["9", "6", "3"]);
  assert.deepEqual(readings(34, 3, 1), ["9", "9", "0"]);
  assert.deepEqual(readings(34, 4, 1), ["9", "6", "3"]);
});

test("batching respects both queue occupancy and arrival times", () => {
  assert.match(render(35, 10), /0\/8 done/);
  assert.match(render(35, 11), /4\/8 done/);
  assert.match(render(35, 19), /8\/8 done/);
  assert.deepEqual(readings(35, 19), ["3.5", "11.5", "421.1"]);
  assert.deepEqual(readings(35, 40, 1), ["14.0", "19.0", "200.0"]);
  assert.deepEqual(readings(35, 36, 3), ["6.0", "14.0", "222.2"]);
});

test("Simpson reversal vanishes under common weights", () => {
  assert.deepEqual(readings(36, 20), ["-31 pp", "+5 pp"]);
  assert.deepEqual(readings(36, 80), ["+5 pp", "+5 pp"]);
  assert.deepEqual(readings(36, 50, 1), ["+5 pp", "+5 pp"]);
});
