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
    assert.equal(Object.keys(labs).length, 27);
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

test("top-p keeps the shortest prefix reaching p and adapts to the shape; temperature reshapes first", () => {
  const kept = (p, t = 0) => readings("30c", p, t).slice(0, 2).map(Number);
  assert.deepEqual(kept(0.8), [2, 6]);
  assert.deepEqual(kept(0.9), [3, 7]);
  assert.deepEqual(kept(1), [8, 8]);
  // Cooling sharpens both distributions, so the same p keeps no more candidates than before.
  for (const p of [0.5, 0.8, 0.9]) {
    const [a, b] = kept(p), [c, d] = kept(p, 1), [e, f] = kept(p, 2);
    assert.ok(c <= a && d <= b && e >= a && f >= b, String(p));
  }
});

test("the Kalman gain reaches the closed-form steady state and fusion weights by inverse variance", () => {
  const gain = (t, choice) => Number(readings("33c", t, choice)[0]);
  const q = 0.25;
  for (const [choice, r] of [[0, 1], [1, 4], [2, 0.25]]) {
    const prior = (q + Math.sqrt(q * q + 4 * q * r)) / 2;
    assert.equal(gain(20, choice).toFixed(2), (prior / (prior + r)).toFixed(2));
  }
  assert.equal(gain(1, 0), 0.2);
  // With σ = 1 the fused estimate beats both the sensor and the plan at step 10.
  const [, est, sensor, plan] = readings("33c", 10, 0).map(Number);
  assert.ok(est < sensor && est < plan);
  // N(0, 1) fused with N(2, 1): mean 1, standard deviation √0.5.
  const fused = readings("33d", 1, 0).map(Number);
  assert.deepEqual(fused, [0.5, 1, Number(Math.sqrt(0.5).toFixed(2))]);
});

test("behavior cloning leaves the demonstrated band after the pothole and DAgger recovers", () => {
  const status = (t, choice) => readings("33e", t, choice);
  assert.equal(status(30, 0)[2], "Off the road");
  assert.equal(status(30, 1)[2], "Off the road");
  assert.equal(status(30, 2)[2], "On the road");
  assert.equal(status(30, 2)[1], "0");
  assert.ok(Number(status(12, 0)[1]) >= 5);
  // Before the pothole every variant stays near the center.
  for (const c of [0, 1, 2]) assert.ok(Math.abs(Number(status(5, c)[0])) < 0.1);
});

test("P leaves an error of d/Kp, I removes it and D damps the overshoot", () => {
  const r = (Kp, c) => readings("31c", Kp, c);
  for (const Kp of [2, 4, 8]) assert.ok(Math.abs(Number(r(Kp, 0)[1]) - 0.6 / Kp) < 0.02, String(Kp));
  assert.equal(r(4, 1)[1], "0.01");
  assert.equal(r(4, 2)[0], "4%");
  assert.equal(r(4, 2)[2], "1.7 s");
  assert.equal(r(4, 0)[2], "—");
  assert.ok(Number(r(8, 0)[0].replace("%", "")) > Number(r(2, 0)[0].replace("%", "")));
});

test("about 14,000 users per group detect a 1-point lift with 80% power", () => {
  const r = (x, c) => readings("36c", x, c);
  // n = 2·p(1−p)·(1.96 + 0.84)²/δ² = 14,112 for p = 10% and δ = 1 point.
  assert.equal(r(4.15, 0)[0], "14,125");
  assert.equal(r(4.15, 0)[2], "80.0%");
  // Twice the effect needs a quarter of the users.
  assert.equal(r(3.55, 1)[2], "80.2%");
  assert.equal(r(3, 2)[2], "5.0%");
  assert.equal(r(4, 0)[1], "0.83 pt");
});

test("magnitude pruning loses only the smallest share of output energy", () => {
  const err = (k, c) => Number(readings("30d", k, c)[1].replace("%", ""));
  // Removing the 16 smallest of weights e^{-i/10} keeps all but (e^{-3.2} − e^{-6.4})/(1 − e^{-6.4}) of Σw².
  const expected = (100 * (Math.exp(-3.2) - Math.exp(-6.4))) / (1 - Math.exp(-6.4));
  assert.ok(Math.abs(err(16, 0) - expected) < 0.06, String(err(16, 0)));
  for (const k of [8, 16, 24]) assert.ok(err(k, 0) < err(k, 1));
  assert.equal(err(0, 0), 0);
});

test("the PPO clip stops pushing only once the ratio has moved in the advantage's direction", () => {
  const r = (x, c) => readings("33f", x, c);
  assert.deepEqual(r(1.3, 0).slice(0, 2), ["1.20", "0"]);
  assert.deepEqual(r(1.1, 0).slice(0, 2), ["1.10", "1"]);
  // A good action whose probability fell is not clipped: the update still pushes it back up.
  assert.equal(r(0.6, 0)[1], "1");
  assert.deepEqual(r(0.6, 1).slice(0, 2), ["-0.80", "0"]);
  assert.equal(r(1.5, 1)[1], "-1");
});

test("noise-aware training trades clean loss for a lower loss under weight noise", () => {
  const r = (x, c) => readings("30e", x, c);
  assert.deepEqual(r(0.3, 0), ["-1.00", "0.00", "0.55"]);
  assert.deepEqual(r(0.3, 1), ["1.20", "0.25", "0.33"]);
  // Below σ ≈ 0.14 the blurred sharp valley is still deeper.
  assert.deepEqual(r(0.1, 1), r(0.1, 0));
});

test("input drift scores catch shifted inputs but miss a changed rule", () => {
  const r = (x, c) => readings("34c", x, c);
  assert.deepEqual(r(1, 0), ["0.54", "73.9%", "Alarm"]);
  assert.deepEqual(r(1, 1), ["0.00", "75.5%", "Quiet"]);
  // More positives move PSI, but each side of the threshold keeps its error rate.
  assert.deepEqual(r(2, 2), ["0.43", "84.1%", "Alarm"]);
});

test("a gain tuned over randomized dynamics stays stable where the nominal one fails", () => {
  const r = (x, c) => readings("31d", x, c);
  assert.deepEqual(r(1, 0), ["1.00", "0.00", "1.00"]);
  assert.deepEqual(r(1, 1), ["0.60", "0.40", "1.19"]);
  assert.deepEqual(r(2.4, 0), ["1.00", "-1.40", "Never settles"]);
  assert.deepEqual(r(2.4, 1), ["0.60", "-0.44", "1.24"]);
});
