const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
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

test("lesson 10 puts the empty-selection note outside the plot and shows both denominators", () => {
  const src = readFileSync(require.resolve("../docs/javascripts/diagrams.js"), "utf8");
  for (const lang of ["zh", "en"]) {
    const render = vm.runInNewContext(src + "\ndiagrams().classification", {
      document: { documentElement: { lang } },
      EasyAI: models,
    });
    for (const w of [265, 300, 680]) {
      const high = render(95, null, w);
      assert.match(high, /<\/svg><div class="step-note">(?:没有选中|No picks)/);
      const pr = high.split("<svg").at(-1).split("</svg>")[0];
      assert.doesNotMatch(pr, /精确率分母|undefined|--a-tan/);
      assert.match(render(85, null, w), /step-note">.*1\/1.*1\/2/);
      assert.match(render(40, null, w), /step-note">.*2\/4.*2\/2/);
    }
  }
});

test("the low-FPR zoom distinguishes adjacent operating points even after replicating negatives", () => {
  for (const mult of [1, 10]) {
    for (const [t, expected] of [[95, "0.00"], [85, "0.00"], [75, "1.02"], [40, "2.04"]]) {
      const html = english.b11.draw(t, mult, 300);
      assert.equal((html.match(/aria-current="true"/g) || []).length, 1);
      assert.ok(html.replace(/\s+/g, " ").includes("◆</span> " + expected + "%"));
    }
    assert.doesNotMatch(english.b11.draw(24, mult, 300), /aria-current="true"/);
  }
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

test("both classes use distinct shapes and each split names the child counts", () => {
  const y = [0, 0, 0, 1, 0, 1, 1, 1];
  const counts = (a) => "(" + [0, 1].map((c) => a.filter((v) => c === v).length).join(", ") + ")";
  for (const entropy of [false, true]) {
    for (let k = 1; k <= 7; k++) {
      const first = english.b14.draw(k, entropy, 300).split("</svg>")[0];
      assert.equal((first.match(/<rect /g) || []).length, 8);
      assert.equal((first.match(/<circle /g) || []).length, 8);
      const caption = "Left " + counts(y.slice(0, k)) + " · Right " + counts(y.slice(k));
      assert.ok(first.includes('aria-label="' + caption + '"'));
    }
  }
});

test("the sampled SSE chooses the midpoint and routes an unseen row at equality left", () => {
  const y = [0, 0, 2, 4];
  const sse = (pred) => [0, 0, 2, 3].reduce((total, i) => total + (pred[i]-y[i]) ** 2, 0);
  assert.equal(sse([0, 0, 3, 3]), 2);
  assert.ok(Math.abs(sse([2/3, 2/3, 2/3, 4]) - 8/3) < 1e-10);
  for (const rate of [0.1, 0.5, 1]) {
    assert.match(english.b15.draw(1, rate), /1 · 1 · 3 · 4, cut at 2\.<br>Residual tree cuts at 2.5,/);
    assert.match(english.b15.draw(2, rate), /1 · 2 · 2 · 3, cut at 2\.5\./);
    assert.match(english.b15.draw(1, rate).split("</svg>")[0], />0\.00<.*>0\.00<.*>3\.00<.*>3\.00</);
  }
});

test("a forced K-means reassignment temporarily costs more, then escapes the horizontal fixed point", () => {
  const points = [[0,0], [0,2], [6,0], [6,2]];
  const d = ([x,y],[u,v]) => (x-u)**2 + (y-v)**2;
  const loss = (groups, centers) => points.reduce((v,p,i) => v + d(p,centers[groups[i]]), 0);
  const assign = (centers) => points.map(p => Number(d(p,centers[1]) < d(p,centers[0])));
  const horizontal = [[3,0],[3,2]], forced = [1,1,0,1], moved = [[6,0],[2,4/3]];
  assert.equal(loss(assign(horizontal), horizontal), Number(readings(16,3,1)[2]));
  assert.equal(loss(forced, horizontal), 40);
  assert.ok(Math.abs(loss(forced, moved) - 80/3) < 1e-10);
  assert.deepEqual(assign(moved), [1,1,0,0]);
  assert.equal(loss(assign(moved), [[6,1],[0,1]]), Number(readings(16,3,0)[2]));
});

test("Gaussian tail densities stay positive at either extreme", () => {
  assert.deepEqual(readings(17, 3, 1), ["&lt; 0.0001", "0.1210", "&gt; 99.95%"]);
  assert.deepEqual(readings(17, -3, 1), ["0.1210", "&lt; 0.0001", "&lt; 0.05%"]);
  for (let x = -30; x <= 30; x++) {
    for (const choice of [0,1,2]) assert.ok(!readings(17, x/10, choice).includes("0.0000"));
  }
});

test("full and reduced singular value matrices give the same projected variances", () => {
  const small = [[4,0],[0,2]], full = [...small,[0,0],[0,0]];
  for (const sigma of [small, full]) {
    for (const [i, angle] of [[0,45], [1,135]]) {
      const squared = sigma.reduce((v,row) => v + row[i] ** 2, 0);
      assert.equal(squared / 4, Number(readings(18, angle)[0]));
    }
  }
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
