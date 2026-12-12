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
    assert.equal(Object.keys(labs).length, 11);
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

test("Bellman updates read only the previous row even if S has already repeated", () => {
  const cases = [
    ["—", "—", "0"],
    ["Near", "Cash out", "4"],
    ["Near", "Go on", "4"],
    ["Far", "Go on", "5.12"],
    ["Far", "Go on", "5.12"],
  ];
  cases.forEach((expected, k) => assert.deepEqual(readings("32a", k), expected));
  assert.match(render("32a", 2), /S · 0\.8 × 3 = 2\.4 &lt; 4/);
  assert.match(render("32a", 3), /S · 0\.8 × 6\.4 = 5\.12 &gt; 4/);
  assert.deepEqual(readings("32a", 3, 1), ["Near", "Go on", "4"]);
  assert.match(render("32a", 3, 1), /S · 0\.8 × 4\.8 = 3\.84 &lt; 4/);
  assert.deepEqual(readings("32a", 3, 2), ["Near", "Cash out", "4"]);
  assert.match(render("32a", 3, 2), /S · 0\.8 × 3 = 2\.4 &lt; 4/);
  assert.deepEqual(readings("32a", 3, 4), ["Either", "Go on", "4"]);
  assert.deepEqual(readings("32a", 3, 5), ["Near", "Either", "4"]);
});

test("all six Bellman settings agree with direct route enumeration at every horizon and width", () => {
  // Enumerate feasible complete routes rather than repeating the Bellman update.
  function values(k, p) {
    const b = k >= 1 ? 8 * p : 0;
    const a = Math.max(k >= 1 ? 3 : 0, k >= 2 ? 6.4 * p : 0);
    const s = Math.max(k >= 1 ? 4 : 0, k >= 2 ? 2.4 : 0, k >= 3 ? 5.12 * p : 0);
    return [s, a, b].map((n) => String(Number(n.toFixed(2))));
  }
  const probabilities = [1, 3 / 4, 1 / 4, 0, 25 / 32, 15 / 32];
  for (const tr of [(zh) => zh, (_, en) => en]) {
    const { options: o, draw } = systemsLabs({ tr, fmt }).b32a;
    assert.deepEqual([o.min, o.initial, o.max, o.step], [0, 0, 4, 1]);
    assert.ok(o.seconds > 0);
    assert.equal(o.choices.length, probabilities.length);
    for (const [mode, p] of probabilities.entries()) {
      const choice = o.choices[mode][1];
      for (let k = 0; k <= 4; k++) {
        for (const w of [235, 265, 680]) {
          const svg = draw(k, choice, w).split("</svg>")[0];
          const labels = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" [^>]*>([^<]+)<\/text>/g)];
          // Keep the text centers inside the viewBox and check every revealed table row.
          assert.ok(labels.every(([, x, y]) => +x >= 8 && +x <= w - 8 && +y >= 12 && +y < 350));
          const table = labels.slice(labels.findIndex((m) => m[3] === "V(B)") + 1);
          for (let r = 0; r <= 4; r++) {
            const row = table.slice(4 * r, 4 * r + 4).map((m) => m[3]);
            assert.deepEqual(row, [String(r), ...(r <= k ? values(r, p) : ["·", "·", "·"])]);
          }
        }
      }
    }
  }
});

test("both editions open the same three paused Bellman comparisons through the common player", () => {
  const { readFileSync } = require("node:fs");
  const { join } = require("node:path");
  const { frames } = require("../docs/javascripts/models.js");
  for (const lang of ["zh", "en"]) {
    const page = readFileSync(join(__dirname, "../docs/BASICS/32." + lang + ".md"), "utf8");
    assert.equal(page.match(/data-ai-demo="b32a" data-autoplay="true"/g).length, 1);
    const links = [...page.matchAll(/\((\?lab=b32a[^#]+)#figure-b32a\)/g)];
    assert.deepEqual(
      links.map(([, q]) => frames.read(q, "b32a", english.b32a.options)),
      [
        { x: 2, mode: 0 },
        { x: 3, mode: 0 },
        { x: 3, mode: 1 },
      ]
    );
  }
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
