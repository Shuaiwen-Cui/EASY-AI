const test = require("node:test");
const assert = require("node:assert/strict");
const {
  adapters,
  identity,
  desired,
  matvec,
  add,
  merge,
  columnSum,
  orbit,
  train,
  orbitBackground,
  orbitMarks,
  trainingBackground,
  trainingMarks,
} = require("../docs/javascripts/lora.js");

function close(actual, expected, epsilon = 1e-10) {
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} != ${expected}`);
}

test("column contributions match the selected matrix and signed input", () => {
  assert.equal(columnSum(adapters.one.B, [-1]), "−1 × (0, 1)");
  assert.equal(columnSum(adapters.two.B, [0, 1]), "0 × (0, 1) + 1 × (−1, 0)");
  assert.equal(columnSum(adapters.parallel.B, [0, -1]), "0 × (0, 1) − 1 × (0, 1)");
});

test("the one-column update is vertical but the combined map retains rank two", () => {
  for (let angle = 0; angle <= 360; angle++) {
    const s = orbit("one", angle);
    close(s.delta[0], 0);
    close(s.delta[1], s.x[0]);
    close(s.gap, s.x[1] ** 2);
  }
  const { A, B } = adapters.one;
  assert.deepEqual(merge(identity, A, B), [
    [1, 0],
    [1, 1],
  ]);
  assert.deepEqual(orbit("one", 0).y, [1, 1]);
  assert.deepEqual(orbit("one", 90).y, [0, 1]);
  assert.deepEqual(orbit("one", 90).goal, [-1, 1]);
});

test("two columns can be independent or parallel and all three modes coincide at 0 degrees", () => {
  for (const [name, rank, mean] of [
    ["one", 1, 0.5],
    ["two", 2, 0],
    ["parallel", 1, 1],
  ]) {
    const { A, B } = adapters[name];
    const R = merge(
      [
        [0, 0],
        [0, 0],
      ],
      A,
      B
    );
    const determinant = R[0][0] * R[1][1] - R[0][1] * R[1][0];
    const s = orbit(name, 0);
    assert.equal(s.rank, rank);
    assert.equal(s.rank, determinant !== 0 ? 2 : 1);
    if (name === "two") assert.deepEqual(R, desired);
    close(s.gap, 0);
    close(s.average, mean);
    close([0, 90, 180, 270].reduce((t, theta) => t + orbit(name, theta).gap, 0) / 4, mean);
    close(Array.from({ length: 360 }, (_, i) => orbit(name, i).gap).reduce((a, b) => a + b, 0) / 360, mean);
  }
});

test("the merged matrix reproduces both branches, including rectangular matrices and nonunit scales", () => {
  const W = [
      [1, 2, -3],
      [3, 1, 0],
    ],
    A = [
      [1, 0, 0.2],
      [-1, 4, 0],
    ],
    B = [
      [-1, 1],
      [2, -2],
    ];
  for (const scale of [0, 1, 0.5, -2]) {
    const merged = merge(W, A, B, scale);
    for (const x of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [-2, 3, 0.25],
    ]) {
      const separate = add(
        matvec(W, x),
        matvec(B, matvec(A, x)).map((y) => scale * y)
      );
      matvec(merged, x).forEach((y, i) => close(y, separate[i]));
    }
  }
});

test("either nonzero factor lets the other move first, while a double zero is stationary", () => {
  const [start, first, second] = train("normal", 2);
  close(start.da, 0);
  close(start.db, -1);
  close(first.a, 1);
  close(first.b, 0.25);
  close(first.loss, 0.28125);
  close(second.a, 1.046875);
  close(second.b, 0.4375);
  const swapped = train("reverse", 1)[1];
  close(swapped.a, 0.25);
  close(swapped.b, 1);
  for (const state of train("zero", 10)) {
    close(state.value, 0);
    close(state.da, 0);
    close(state.db, 0);
    close(state.loss, 0.5);
  }
  close(train("normal", 10)[10].value, 0.9973229003277392);
});

test("both scalar gradients match centered differences at every training step", () => {
  const loss = (a, b) => (a * b - 1) ** 2 / 2,
    h = 1e-5;
  for (const name of ["normal", "zero", "reverse", "small"]) {
    let last = Infinity;
    for (const { a, b, da, db, loss: actual } of train(name, 10)) {
      close(da, (loss(a + h, b) - loss(a - h, b)) / (2 * h));
      close(db, (loss(a, b + h) - loss(a, b - h)) / (2 * h));
      assert.ok(actual <= last);
      last = actual;
    }
  }
});

test("all displayed coordinates remain finite across scenes, including coincident arrows", () => {
  function valid(svg) {
    assert.doesNotMatch(svg, /NaN|Infinity|undefined|width="-|height="-/);
  }
  for (const mode of Object.keys(adapters)) {
    for (const output of [false, true]) {
      valid(orbitBackground(mode, output));
      for (let angle = 0; angle <= 360; angle++) valid(orbitMarks(orbit(mode, angle), output));
    }
  }
  valid(trainingBackground());
  for (const name of ["normal", "zero", "reverse", "small"]) {
    const path = train(name, 10);
    path.forEach((s, i) => valid(trainingMarks(path, i)));
  }
});
