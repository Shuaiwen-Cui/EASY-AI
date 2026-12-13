const test = require("node:test");
const assert = require("node:assert/strict");
const introLabs = require("../docs/javascripts/intro.js");
const model = require("../docs/javascripts/models.js");
const fmt = (v, n = 3) => v.toFixed(n);
const labs = introLabs({ tr: (_, en) => en, fmt }, model);
const read = (key, x, c) =>
  labs[key]
    .draw(x, c, 680)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

test("all input presets and mode switches render for narrow and wide lessons", () => {
  for (const tr of [(zh) => zh, (_, en) => en]) {
    for (const [id, lab] of Object.entries(introLabs({ tr, fmt }, model))) {
      const o = lab.options;
      for (const x of [o.min, o.initial, o.max, ...(o.stops || [])]) {
        for (const [, c] of o.choices || [["", null]]) {
          for (const w of [280, 680, 960]) {
            const html = lab.draw(x, c, w);
            assert.match(html, /<svg role="img" aria-label=".+?"/, id);
            assert.doesNotMatch(html, /NaN|undefined|Infinity|height="-|width="-/, id);
          }
        }
      }
    }
  }
});

test("one window gives four distinct tasks", () => {
  assert.match(read("b01", 4, 0), /Prediction 5 Actual 7/);
  assert.match(read("b01", 4, 1), /Predicted 0 Actual 1/);
  assert.match(read("b01", 4, 2), /Mean 3.33 Cluster Low/);
  assert.match(read("b01", 4, 3), /Action Skip Cost 5/);
  assert.match(read("b01", 5, 0), /\[2, 5, 7\]/);
});

test("cell indices, row/column broadcasting and dot product", () => {
  assert.match(read("b02", 4, 0), /4 \+ 10 = 14/);
  assert.match(read("b02", 4, 1), /4 \+ 20 = 24/);
  assert.match(read("b04", 2), /2 × 2 \+ 1 × 0 = 4/);
});
test("held-out points, base rates and one-sided slopes", () => {
  assert.match(read("b03", 8), /z\(4\) = 0.000.*z\(4\) = -0.447/);
  assert.match(read("b05", 1, 10), /90 \/ 1080 = 8.3%/);
  assert.match(read("b05", 1, 1), /90 \/ 189 = 47.6%/);
  assert.match(read("b06", 1, 0), /Left 1.99 Right 2.01/);
  assert.match(read("b06", 1, 1), /Left -1.00 Right 1.00/);
});
test("refitting, stable logits and attention heatmap", () => {
  const slope = (x) => Number(read("b07", x).match(/Slope ([\d.]+)/)[1]);
  assert.ok(Math.abs(slope(11) - slope(5) - 9 / 17.5) < 0.001);
  for (const delta of [-1000, 0, 1000]) assert.match(read("b09", 2, delta), /P\(A\) 0.6652 Loss 0.408/);
  const expected = model
    .attention(true, 9)
    .weights.map((v) => fmt(v))
    .join(", ");
  assert.ok(read("b29", 3, true).includes(expected));
  assert.equal((read("b29", 4, true).match(/×/g) || []).length, 6);
  assert.equal((read("b29", 4, false).match(/×/g) || []).length, 0);
});

test("decision threshold moves with consequences, including every tie", () => {
  for (const cost of [2, 5, 10]) {
    for (let p = 0; p <= 100; p++) {
      const choice = p === 100 / cost ? "Tie" : p > 100 / cost ? "Intervene" : "Skip";
      const display = read("b01a", p, cost);
      assert.ok(display.includes("Tie at " + 100 / cost + "%"));
      assert.ok(display.includes("Choice " + choice));
    }
  }
});

test("turning a fixed-length step separates linear prediction from actual loss", () => {
  const d = (degrees, step) => read("b06a", degrees, step).replaceAll("-0.000", "0.000");
  assert.match(d(0, 0.5), /Linear Δ -3.162 Quadratic 0.700 Actual Δ -2.462/);
  assert.match(d(0, 2.5), /Linear Δ -15.811 Quadratic 17.500 Actual Δ 1.689/);
  assert.match(d(90, 0.5), /Linear Δ 0.000 Quadratic 0.300 Actual Δ 0.300/);
  assert.match(d(90, 0.1), /Linear Δ 0.000 Quadratic 0.012 Actual Δ 0.012/);
  for (const step of [0.1, 0.5, 2.5]) {
    for (let turn = 0; turn <= 360; turn++) {
      const values = d(turn, step).match(/Linear Δ ([-.\d]+) Quadratic ([-.\d]+) Actual Δ ([-.\d]+)/);
      const [linear, quadratic, actual] = values.slice(1).map(Number);
      const predicted = -Math.sqrt(40) * step * Math.cos(turn * Math.PI / 180);
      assert.ok(Math.abs(linear - predicted) < 0.000501);
      assert.ok(Math.abs(linear + quadratic - actual) < 0.0011);
      assert.ok(quadratic >= step * step - 0.00051 && quadratic <= 3 * step * step + 0.00051);
    }
  }
});

test("a test value of 20 shifts the scale only when it leaks into the fit", () => {
  assert.match(read("b03", 20), /z\(4\) = 0.000.*σ = 7.071.*μ = 8.00.*z\(4\) = -0.566/);
});

test("a secant stays above the horizontal tick labels even when h tends to zero", () => {
  for (const k of [1, 10, 50, 99, 100]) {
    const html = labs.b06.draw(k, 0, 320);
    const lines = [...html.matchAll(/<line [^>]+y2="([^"]+)"[^>]+stroke-dasharray="6 3"/g)];
    assert.equal(lines.length, 2);
    for (const [, y] of lines) assert.ok(Number(y) <= 192.01);
  }
});

test("two positive votes need conditional rates, not just two marginal scores", () => {
  const {bothPicks} = labs.b05a;
  for (const p of [.01,.1,.5]) {
    let previous=1;
    for(let i=0; i<=100; i++) {
      const r=i/100;
      const d=bothPicks(r,p);
      // Count using the two latent branches. On copied photos one vote is
      // sufficient. A rechecked photo must pass two independent tests.
      const cats=p*10000*(r*.9+(1-r)*.81);
      const other=(1-p)*10000*(r*.1+(1-r)*.01);
      assert.ok(Math.abs(10000*d.yes-cats)<1e-9);
      assert.ok(Math.abs(10000*d.no-other)<1e-9);
      assert.ok(Math.abs(d.posterior-cats/(cats+other))<1e-12);
      assert.ok(d.posterior<previous);
      previous=d.posterior;
    }
  }
  assert.match(read("b05a",0,1), /Positive 81 Negative 99 Precision 45.0%/);
  assert.match(read("b05a",50,1), /Positive 85.5 Negative 544.5 Precision 13.6%/);
  assert.match(read("b05a",100,1), /Positive 90 Negative 990 Precision 8.3%/);
  assert.match(read("b05a",100,10), /Positive 900 Negative 900 Precision 50.0%/);
});
