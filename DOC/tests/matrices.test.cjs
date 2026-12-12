const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const {
  base,
  target,
  parameters,
  reference,
  G,
  transpose,
  multiply,
  vary,
  trace,
  loss,
  probe,
} = require("../docs/javascripts/matrices.js");

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, "Expected " + b + ", got " + a);

test("a 2×3 scoreboard uses both rules for each player, including a zero product", () => {
  const { X, W } = base;
  assert.deepEqual(X, [
    [1, 2, 3],
    [4, 5, 6],
  ]);
  assert.deepEqual(W, [
    [1, -1],
    [1, 0],
    [1, 1],
  ]);
  assert.deepEqual(reference, [
    [6, 2],
    [15, 2],
  ]);
  assert.deepEqual(trace(base, 0, 1), [
    { x: 1, weight: -1, term: -1, sum: -1 },
    { x: 2, weight: 0, term: 0, sum: -1 },
    { x: 3, weight: 1, term: 3, sum: 2 },
  ]);
  assert.deepEqual(vary("X12", 3).Y, [
    [7, 2],
    [15, 2],
  ]);
  assert.deepEqual(vary("W22", 1).Y, [
    [6, 4],
    [15, 7],
  ]);
  assert.deepEqual(vary("W12", 0).delta, [
    [0, 1],
    [0, 4],
  ]);
});

test("transposition, order, elementwise pairing and loss of information", () => {
  const { X, W } = base;
  assert.throws(() => multiply(X, transpose(W)), RangeError);
  const pairwise = X.map((row, i) => row.map((x, j) => x * W[j][i]));
  assert.deepEqual(pairwise, [
    [1, 2, 3],
    [-4, 0, 6],
  ]);
  assert.deepEqual(multiply(W, X), [
    [-3, -3, -3],
    [1, 2, 3],
    [5, 7, 9],
  ]);
  assert.deepEqual(transpose(reference), multiply(transpose(W), transpose(X)));
  assert.deepEqual(
    multiply(
      X.map((row) => [...row].reverse()),
      W
    ),
    [
      [6, -2],
      [15, -2],
    ]
  );
  assert.deepEqual(
    multiply(
      [
        [2, 0, 4],
        [1, -2, 1],
      ],
      W
    ),
    [
      [6, 2],
      [0, 0],
    ]
  );
});

test("all 192 single-entry edits produce the predicted row or column and every intermediate sum", () => {
  const before = JSON.stringify(base);
  assert.equal(parameters.length, 12);
  assert.equal(new Set(parameters.map((p) => p.id)).size, 12);
  for (const p of parameters) {
    assert.equal(p.initial, base[p.matrix][p.i][p.j]);
    assert.equal(p.id, p.matrix + (p.i + 1) + (p.j + 1));
    for (let value = -6; value <= 9; value++) {
      const out = vary(p.id, value);
      for (const q of parameters) assert.equal(out[q.matrix][q.i][q.j], p === q ? value : q.initial);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const coefficient =
            p.matrix === "X" ? (p.i === i ? base.W[p.j][j] : 0) : p.j === j ? base.X[i][p.i] : 0;
          near(out.delta[i][j], (value - p.initial) * coefficient);
          assert.equal(out.Y[i][j], reference[i][j] + out.delta[i][j]);
          const path = trace(out, i, j);
          assert.equal(path.length, 3);
          let sum = 0;
          for (let k = 0; k < 3; k++) {
            const term = out.X[i][k] * out.W[k][j];
            sum += term;
            near(path[k].term, term);
            near(path[k].sum, sum);
          }
          near(sum, out.Y[i][j]);
        }
    }
  }
  assert.equal(JSON.stringify(base), before);
});

test("the three gradient presets separate local descent from cancellation", () => {
  assert.deepEqual(target, [
    [5, 4],
    [16, 1],
  ]);
  assert.deepEqual(G, [
    [1, -2],
    [-1, 1],
  ]);
  assert.equal(loss(reference), 3.5);
  const w = probe("W22", 1);
  assert.deepEqual(w.contributions, [
    { row: 0, col: 1, factor: 2, error: -2, term: -4 },
    { row: 1, col: 1, factor: 5, error: 1, term: 5 },
  ]);
  assert.deepEqual([w.left, w.center, w.right, w.slope], [17, 3.5, 19, 1]);
  near(probe("W22", 0.05).left, 3.48625);
  const zero = probe("W32", 1);
  assert.deepEqual(
    zero.contributions.map((c) => c.term),
    [-6, 6]
  );
  assert.deepEqual([zero.left, zero.right, zero.slope], [26, 26, 0]);
  const x = probe("X23", 1);
  assert.deepEqual([x.left, x.right, x.slope], [4.5, 4.5, 0]);
  // The second quiz changes one target only. No input has changed.
  const changedG = [
    [1, -3],
    [-1, 1],
  ];
  assert.equal(multiply(transpose(base.X), changedG)[2][1], -3);
});

test("all 12 gradients match the transpose identities, 240 symmetric probes and quadratic loss curves", () => {
  const gradients = { X: multiply(G, transpose(base.W)), W: multiply(transpose(base.X), G) };
  assert.deepEqual(gradients.X, [
    [3, 1, -1],
    [-2, -1, 0],
  ]);
  assert.deepEqual(gradients.W, [
    [-3, 2],
    [-3, 1],
    [-3, 0],
  ]);
  for (const p of parameters) {
    const slope = gradients[p.matrix][p.i][p.j];
    const factors = p.matrix === "X" ? base.W[p.j] : base.X.map((row) => row[p.i]);
    const curvature = factors.reduce((sum, n) => sum + n * n, 0);
    const expected = (t) => 3.5 + slope * t + (curvature * t * t) / 2;
    for (let step = 1; step <= 20; step++) {
      const h = step / 20;
      const d = probe(p.id, h);
      assert.deepEqual(
        d.contributions.map((c) => c.factor),
        factors
      );
      near(d.slope, slope);
      near(d.difference, slope);
      near(d.left, expected(-h));
      near(d.right, expected(h));
      near(d.center, 3.5);
      if (step === 1) for (let n = -40; n <= 40; n++) near(d.at(n / 40), expected(n / 40));
    }
  }
});

test("both editions use the same controls, exercises, formulae and Python", () => {
  const texts = ["zh", "en"].map((lang) =>
    readFileSync(join(__dirname, "../docs/BASICS/matrices." + lang + ".md"), "utf8").replace(/\r\n/g, "\n")
  );
  for (const text of texts) {
    assert.deepEqual(
      [...text.matchAll(/^## .+ \{ #(\w+) \}$/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...text.matchAll(/data-matrices="(\w+)"/g)].map((m) => m[1]),
      ["product", "gradient"]
    );
    const groups = [...text.matchAll(/<div class="ai-quiz"[^>]*>([\s\S]*?)<\/div>/g)];
    assert.equal(groups.length, 2);
    for (const [, html] of groups) {
      assert.equal(html.match(/data-correct="true"/g).length, 1);
      assert.equal(html.match(/data-why=/g).length, 3);
      assert.ok(html.includes('aria-live="polite"'));
    }
  }
  const python = (t) => t.match(/\x60{3}python\n([\s\S]*?)\x60{3}/)[1];
  assert.equal(python(texts[0]), python(texts[1]));
  const maths = (t) => t.match(/^\$\$\n[\s\S]*?^\$\$$/gm);
  assert.ok(maths(texts[0]).length >= 10);
  assert.deepEqual(maths(texts[0]), maths(texts[1]));
});
