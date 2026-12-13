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
    assert.deepEqual(Object.keys(registry).sort(), ["b11", "b11a", "b11c", "b12", "b12a", "b12c", "b12d", "b13", "b13a", "b13c", "b14", "b14a", "b15", "b15a", "b16", "b16a", "b17", "b17a", "b18", "b18a", "b18c", "b18d"]);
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

test("L1 soft-thresholds to exact zeros while L2 only rescales, matching a brute-force minimum", () => {
  for (const lambda of [0, 0.5, 1, 1.5, 2, 4]) {
    for (const [choice, penalty] of [[0, Math.abs], [1, (w) => w * w]]) {
      const shown = readings("12c", lambda, choice).slice(0, 2).map(Number);
      [2, 0.5].forEach((a, i) => {
        let best = 0, low = Infinity;
        for (let k = -400; k <= 400; k++) {
          const w = k / 100, loss = (w - a) ** 2 + lambda * penalty(w);
          if (loss < low - 1e-12) [low, best] = [loss, w];
        }
        assert.ok(Math.abs(best - shown[i]) <= 0.006, `${choice} ${lambda} ${i}`);
      });
    }
  }
  assert.deepEqual(readings("12c", 1.5, 0), ["1.25", "0.00", "1"]);
  assert.deepEqual(readings("12c", 1.5, 1), ["0.80", "0.20", "0"]);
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

const closeEnough = (x, y, tol = 1e-9) => assert.ok(Math.abs(x - y) < tol, x + " differs from " + y);

test("lesson 13 rejects the closest-pair bisector and distinguishes scores from geometric distances", () => {
  const A1 = [0, 2],
    A2 = [0, -2],
    B = [4, 1];
  const dist = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
  assert.ok(dist(A1, B) < dist(A2, B));
  // x - y/4 = 13/8 bisects the unique closest opposing pair.
  const toBisector = ([x, y]) => Math.abs(8 * x - 2 * y - 13) / (2 * Math.sqrt(17));
  closeEnough(toBisector(A1), dist(A1, B) / 2);
  closeEnough(toBisector(B), dist(A1, B) / 2);
  closeEnough(toBisector(A2), 9 / (2 * Math.sqrt(17)));
  assert.ok(english.b13a.draw(-0.25,1,265).includes("margin " + toBisector(A2).toFixed(3)));
  const recentered = readings("13a", -0.25);
  assert.deepEqual(recentered, ["3.25", "2.125", "1.576"]);
  assert.ok(toBisector(A2) < Number(recentered[2]) && Number(recentered[2]) < 2);
  assert.deepEqual(readings("13a", 0), ["4.00", "2.000", "2.000"]);
  assert.deepEqual(readings("13a", 0.5, 2), ["5.00", "3.500", Math.sqrt(5).toFixed(3)]);
  assert.deepEqual(readings("13a", 2, 2), ["8.00", "8.000", "1.789"]);
  assert.deepEqual(readings("13a", 2, 1), ["0.00", "—", "—"]);
  assert.deepEqual(readings("13a", -1, 2), ["-2.00", "—", "—"]);
});

test("lesson 13 scans every tilt against the closest point of the segment and round-trips its link", () => {
  const { options: o, draw } = english.b13a;
  for (const [mode, [, h]] of o.choices.entries()) {
    const best = Math.hypot(4, Math.max(0, h - 2)) / 2;
    const bestTilt = Math.max(0, h - 2) / 4;
    let winner;
    for (let i = 0; i <= Math.round((o.max - o.min) / o.step); i++) {
      const t = +(o.min + i * o.step).toFixed(2);
      const frame = new URL(models.frames.url("https://example.org/BASICS/13/", "b13a", t, mode));
      assert.deepEqual(models.frames.read(frame.search, "b13a", o), { x: t, mode });
      assert.equal(frame.hash, "#figure-b13a");
      const theta = Math.atan(t);
      // Project onto a unit normal, independently of the raw score formula.
      const A = [2, -2].map((y) => y * Math.sin(theta));
      const B = 4 * Math.cos(theta) + h * Math.sin(theta);
      const gap = B - Math.max(...A);
      const [g, b, m] = readings("13a", t, mode);
      const svg = draw(t, h, 265).split("</svg>")[0];
      closeEnough(+g, gap / Math.cos(theta));
      assert.equal(svg.includes("var(--a-red)"), h === 1);
      if (gap <= 1e-9) {
        assert.deepEqual([b, m], ["—", "—"]);
        assert.doesNotMatch(svg, /stroke-width="2.7"/);
        assert.ok(B >= Math.min(...A) - 1e-9);
        continue;
      }
      closeEnough(+m, gap / 2, 0.00051);
      closeEnough(+b * Math.cos(theta), (B + Math.max(...A)) / 2);
      assert.ok(gap / 2 <= best + 1e-9);
      if (Math.abs(gap / 2 - best) < 1e-9) winner = t;
      // The equal-scale plot uses 28 SVG units per data unit on both axes.
      const seg = [
        ...svg.matchAll(
          /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="([^"]+)" stroke-width="([\d.]+)"/g,
        ),
      ];
      const boundary = seg.filter((a) => a[6] === "2.7");
      assert.equal(boundary.length, 1);
      const [, x, y, u, v] = boundary[0];
      assert.ok(Math.hypot(x - u, y - v) > 1);
      for (const [X, Y] of [
        [x, y],
        [u, v],
      ])
        closeEnough((X - 84 + t * (152 - Y)) / 28, +b);
      const normals = seg.filter((a) => a[6] === "2.4");
      assert.equal(normals.length, t === 0 ? 3 : 2);
      for (const [, x, y, u, v] of normals) {
        closeEnough(Math.hypot(x - u, y - v) / 28, gap / 2);
        closeEnough(y - v, -t * (x - u));
        closeEnough((u - 84 + t * (152 - v)) / 28, +b);
      }
      if (h === 1) {
        const red = seg.find((a) => a[5] === "var(--a-red)");
        for (const [X, Y] of [
          [red[1], red[2]],
          [red[3], red[4]],
        ])
          closeEnough((X - 84 - (152 - Y) / 4) / 28, 13 / 8);
      }
    }
    assert.equal(winner, bestTilt);
  }
});

test("lesson 13 keeps tilted strips, text and all three score lanes inside a narrow viewport", () => {
  for (const tr of [(zh) => zh, (_, en) => en]) {
    const lab = labs({ tr, fmt: (v, n) => v.toFixed(n).replace("-", "−") }).b13a;
    for (const [, h] of lab.options.choices) {
      for (let k = -20; k <= 40; k++) {
        const t = k / 20,
          html = lab.draw(t, h, 265);
        const charts = [
          ...html.matchAll(/<svg role="img" aria-label="[^"]+" viewBox="0 0 300 262">([\s\S]*?)<\/svg>/g),
        ];
        assert.equal(charts.length, 2);
        assert.doesNotMatch(html, /NaN|undefined|Infinity/);
        for (const [, body] of charts) {
          const size = +body.match(/font-size:([\d.]+)px/)[1];
          // Even the 250 px flex column keeps the digits above 12 px.
          assert.ok((size * 250) / 300 >= 12);
          for (const [, q] of body.matchAll(/<polygon points="([^"]+)"/g)) {
            for (const p of q.split(" ")) {
              const [x, y] = p.split(",").map(Number);
              assert.ok(x >= 27.999 && x <= 280.001 && y >= 11.999 && y <= 236.001);
            }
          }
          for (const [, name, value] of body.matchAll(/\b(x1|y1|x2|y2|cx|cy)="([^"]+)"/g)) {
            assert.ok(+value >= 0 && +value <= (name.includes("x") ? 300 : 262));
          }
          const boxes = [];
          for (const [, x, y, anchor, word] of body.matchAll(
            /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]*)<\/text>/g,
          )) {
            const width = [...word].reduce((s, c) => s + (c === "." ? 0.38 : 0.67) * size, 0);
            const left = x - width * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0);
            const right = left + width;
            assert.ok(left >= 0 && right <= 300 && +y >= 0.9 * size && +y + 0.28 * size <= 262, word);
            for (const q of boxes)
              assert.ok(Math.abs(y - q.y) >= size || left >= q.right || right <= q.left, word);
            boxes.push({ left, right, y });
          }
        }
        const rails = charts[1][1];
        const scores = [2 * t, -2 * t, 4 + t * h];
        scores.forEach((z, i) => {
          const x = 108 + 13.5 * z,
            y = 39 + 66 * i;
          const text = z.toFixed(2).replace("-", "−");
          assert.ok(rails.includes(`x="${x}" y="${y + 26}" text-anchor="middle">${text}</text>`));
          assert.ok(
            rails.includes(
              i === 2 ? `<rect x="${x - 6}" y="${y - 6}" width="12"` : `<circle cx="${x}" cy="${y}" r="6"`,
            ),
          );
        });
      }
    }
  }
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

test("a positive weight w moves the boundary to where the true posterior equals 1/(1+w)", () => {
  for (const [choice, prior] of [[0, 0.05], [1, 0.2]]) {
    for (const w of [1, 4, 19, 40]) {
      const cut = Number(readings("11c", w, choice).length && Math.log((1 - prior) / (prior * w)) / 2);
      const post = (prior * Math.exp(-((cut - 1) ** 2) / 2)) /
        (prior * Math.exp(-((cut - 1) ** 2) / 2) + (1 - prior) * Math.exp(-((cut + 1) ** 2) / 2));
      assert.ok(Math.abs(post - 1 / (1 + w)) < 1e-12);
      assert.equal(readings("11c", w, choice)[2], (1 / (1 + w)).toFixed(3));
    }
  }
  // Balanced weight for a 5% share puts the boundary at the midpoint: recall = Φ(1) = 84.1%.
  assert.deepEqual(readings("11c", 19, 0).slice(0, 2), ["84.1%", "21.8%"]);
  assert.deepEqual(readings("11c", 1, 0).slice(0, 2), ["31.8%", "71.4%"]);
});

test("the soft-margin SVM narrows its margin as C grows and keeps every point on the hinge", () => {
  const svm = (logC, choice) => readings("13c", logC, choice).map(Number);
  // With the outlier: cheap crossing keeps a wide margin, expensive crossing tilts the line.
  const [wide, , slackWide, errorsWide] = svm(-1, 0);
  const [narrow, sv, slackNarrow, errorsNarrow] = svm(2, 0);
  assert.ok(wide > 3 && narrow < 0.8, wide + " / " + narrow);
  assert.equal(errorsWide, 1);
  assert.equal(errorsNarrow, 0);
  assert.equal(slackNarrow, 0);
  assert.equal(sv, 3);
  assert.ok(slackWide > 2);
  // Without the outlier, large C reaches the hard-margin solution and stops changing.
  assert.deepEqual(svm(1, 1), svm(2, 1));
  // The width never grows as C grows.
  let last = Infinity;
  for (let x = -1; x <= 2.001; x += 0.25) {
    const [width] = svm(x, 0);
    assert.ok(width <= last + 1e-6, x + ": " + width);
    last = width;
  }
});

test("early stopping finds an interior validation minimum that fades with more data", () => {
  const at = (x, choice) => readings("12d", x, choice);
  const train = (x, c) => Number(at(x, c)[0]),
    val = (x, c) => Number(at(x, c)[1]);
  for (const c of [0, 1]) {
    let last = Infinity;
    for (let x = 0; x <= 5.001; x += 0.05) {
      assert.ok(train(x, c) <= last + 1e-12, "training error rose at " + x);
      last = train(x, c);
    }
  }
  assert.equal(at(0, 0)[2], "t = 35");
  const best = val(1.5, 0);
  assert.ok(val(0, 0) > 3 * best && val(5, 0) > 30 * best);
  // With twenty points, training to the end costs less than doubling the best error.
  const best20 = Math.min(...Array.from({ length: 101 }, (_, k) => val(k / 20, 1)));
  assert.ok(val(5, 1) < 2 * best20);
});

test("Mahalanobis distance catches readings that break the correlation; per-axis limits miss them", () => {
  const at = (k, choice) => readings("18c", k, choice);
  assert.deepEqual(at(3, 0), ["A B C", "—", "1 / 150"]);
  assert.deepEqual(at(3, 1), ["B", "A C", "0 / 150"]);
  for (let k = 1.5; k <= 5.001; k += 0.1) assert.ok(!at(k, 1)[0].includes("A") && !at(k, 1)[0].includes("C"));
  assert.deepEqual(at(4, 0).slice(0, 2), ["A C", "B"]);
  // In two dimensions P(d > k) = exp(−k²/2): the observed count stays near 150·e^{−4.5} ≈ 1.7 at k = 3.
  assert.ok(Math.abs(Number(at(3, 0)[2].split(" ")[0]) - 150 * Math.exp(-4.5)) < 2);
});

test("t-SNE equalizes cluster sizes that PCA keeps apart", () => {
  // PCA keeps B about 5 times wider than A and C about 3 times farther than B.
  assert.deepEqual(readings("18d", 5), ["5.2 → 0.9", "3.1 → 0.9", "56 / 180", "119 / 180"]);
  // Higher perplexity recovers part of the global layout but still squeezes B.
  assert.deepEqual(readings("18d", 30), ["5.2 → 2.1", "3.1 → 2.7", "56 / 180", "69 / 180"]);
});
