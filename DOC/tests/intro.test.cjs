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
  assert.match(read("b01", 4, 3), /Action Wait Cost 5/);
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
