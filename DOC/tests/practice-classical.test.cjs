const test = require("node:test");
const assert = require("node:assert/strict");
const cases = require("../docs/javascripts/practice/classical.js");

const indices = [0, 1, 2];
const numeric = (q) => q.answer;
const errors = (q) => q.traps.map(([bad]) => bad);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-10, `${x} differs from ${y}`);

test("Chapters 4–6 use one numerical problem in both languages and provide targeted distinct feedback", () => {
  for (const chapter of [4, 5, 6]) {
    for (const index of indices) {
      const cn = cases(chapter, index, true),
        en = cases(chapter, index, false);
      assert.deepEqual(cn.rows, en.rows);
      assert.deepEqual(cn.meters, en.meters);
      assert.equal(cn.head.length, en.head.length);
      assert.ok(cn.head.length >= 2 && cn.head.length <= 4);
      assert.ok(cn.rows.length >= 2 && cn.rows.length <= 6);
      for (const row of cn.rows) {
        assert.equal(row.length, cn.head.length);
        for (const col of cn.meters) assert.ok(Number.isFinite(row[col]));
      }
      assert.deepEqual(cn.questions.map(numeric), en.questions.map(numeric));
      assert.deepEqual(cn.questions.map(errors), en.questions.map(errors));
      assert.deepEqual(
        cn.questions.map((q) => q.digits),
        en.questions.map((q) => q.digits),
      );
      for (const problem of [cn, en]) {
        assert.equal(problem.questions.length, 2);
        const prose = [problem.title, problem.prompt, problem.takeaway];
        for (const q of problem.questions) {
          assert.ok(Number.isFinite(q.answer));
          assert.ok(Number.isInteger(q.digits) && q.digits >= 0 && q.digits <= 3);
          assert.equal(q.digits, Number.isInteger(q.answer) ? 0 : 1);
          assert.equal(typeof q.unit, "string");
          assert.ok(q.solution.includes(String(q.answer)));
          assert.ok(q.traps.length >= 2);
          assert.equal(new Set(errors(q)).size, q.traps.length);
          prose.push(q.ask, q.hint, q.solution);
          for (const [wrong, why] of q.traps) {
            assert.ok(Number.isFinite(wrong));
            assert.ok(Math.abs(q.answer - wrong) > 0.5 * 10 ** -q.digits);
            if (q.unit === "%") assert.notEqual(wrong * 100, q.answer);
            assert.notEqual(why, q.hint);
            prose.push(why);
          }
        }
        for (const text of prose) {
          assert.ok(text.length > 4);
          assert.doesNotMatch(text, /[<>$\\]|NaN|undefined|Infinity/);
          if (problem === cn) assert.match(text, /\p{Script=Han}/u);
          else assert.doesNotMatch(text, /\p{Script=Han}/u);
        }
      }
    }
  }
});

test("Meteor counts expanded to individual photos reproduce precision, costs and the reversal", () => {
  const expected = [
    [75, 10],
    [50, 24],
    [30, 26],
  ];
  const losses = [];
  for (const i of indices) {
    const {
      rows,
      questions: [p, cost],
      meters,
    } = cases(4, i, false);
    assert.deepEqual(meters, [1, 2]);
    assert.equal(p.unit, "%");
    const [from, to, miss] = [
      [80, 60, 3],
      [80, 60, 3],
      [60, 80, 5],
    ][i];
    const photos = rows.flatMap(([score, yes, no]) =>
      Array.from({ length: yes + no }, (_, j) => ({ score, meteor: j < yes })),
    );
    assert.equal(photos.length, i === 0 ? 30 : 70);
    const meteor = photos.filter((o) => o.meteor);
    assert.equal(meteor.length, 10);
    const kept = photos.filter((o) => o.score >= from);
    const tp = kept.filter((o) => o.meteor).length;
    const strict = photos.filter((o) => o.score > from);
    const penalty = (cut) =>
      sum(photos.map((o) => (o.meteor ? Number(o.score < cut) * miss : Number(o.score >= cut))));
    const wrong = photos.filter((o) => o.score >= to !== o.meteor);
    const before = penalty(from),
      after = penalty(to);
    assert.deepEqual([p.answer, cost.answer], expected[i]);
    near(p.answer, (100 * tp) / kept.length);
    assert.equal(cost.answer, after);
    assert.deepEqual(errors(p), [
      (100 * tp) / meteor.length,
      Math.round((100 * strict.filter((o) => o.meteor).length) / strict.length),
      tp,
    ]);
    assert.deepEqual(errors(cost), [
      wrong.filter((o) => !o.meteor).length,
      wrong.length,
      ...(before === after ? [] : [before]),
    ]);
    losses.push([before, after]);
  }
  assert.deepEqual(losses, [
    [14, 10],
    [18, 24],
    [26, 26],
  ]);
});

test("Predict growth from explicit leaf memberships. Equal inputs and repeated splits have different effects", () => {
  const expected = [
    [9, 8.5],
    [12, 15],
    [3, 3],
  ];
  for (const i of indices) {
    const {
      rows,
      questions: [base, boost],
      meters,
    } = cases(5, i, false);
    assert.deepEqual(meters, [1]);
    assert.deepEqual(
      rows.map(([x]) => x),
      [1, 2, 4, 6],
    );
    const y = rows.map(([, v]) => v);
    const left = (y[0] + y[1]) / 2,
      right = (y[2] + y[3]) / 2;
    const fitted = [left, left, right, right];
    const residual = y.map((value, j) => value - fitted[j]);
    near(residual[0] + residual[1], 0);
    near(residual[2] + residual[3], 0);
    const query = [2, 3, 1][i];
    const secondRows = [[0, 1, 2], [3], [0, 1]][i];
    const delta = sum(secondRows.map((j) => residual[j])) / secondRows.length;
    near(delta, [-1, 6, 0][i]);
    const orig = fitted[query];
    const wrongTarget = sum(secondRows.map((j) => y[j])) / secondRows.length;
    assert.deepEqual([base.answer, boost.answer], expected[i]);
    assert.equal(base.answer, orig);
    assert.equal(boost.answer, orig + delta / 2);
    assert.deepEqual(errors(base), [y[query], query < 2 ? right : left, 2 * orig]);
    assert.deepEqual(errors(boost), [delta, orig + wrongTarget / 2, [8, 18, 1.5][i]]);
  }
});

test("PCA reconstructed coordinates and two fixed centroids give different losses, including the tied square", () => {
  for (const i of indices) {
    const {
      rows,
      questions: [mse, sse],
      meters,
    } = cases(6, i, false);
    assert.deepEqual(meters, [1, 2]);
    const points = rows.map(([, x, y]) => [x, y]);
    const dist2 = ([x, y], [u, v]) => (x - u) ** 2 + (y - v) ** 2;
    const projected = (theta) => {
      const c = Math.cos(theta),
        s = Math.sin(theta);
      return points.map(([x, y]) => {
        const a = c * x + s * y;
        return [a * c, a * s];
      });
    };
    const loss = (arr) => sum(arr.map((p, j) => dist2(p, points[j]))) / 4;
    const grouped = (arr) => {
      const centers = [0, 2].map((k) => arr[k].map((v, j) => (v + arr[k + 1][j]) / 2));
      return sum(arr.map((p, k) => dist2(p, centers[k < 2 ? 0 : 1])));
    };
    const best = projected([0, Math.PI / 2, Math.PI / 4][i]);
    assert.deepEqual(
      [mse.answer, sse.answer],
      [
        [1, 0],
        [4, 64],
        [9, 18],
      ][i],
    );
    near(loss(best), mse.answer);
    near(grouped(best), sse.answer);
    for (let deg = 0; deg <= 180; deg++) {
      const l = loss(projected((deg * Math.PI) / 180));
      assert.ok(l >= mse.answer - 1e-10);
      if (i === 2) near(l, mse.answer);
    }
    const total = sum(points.map((p) => dist2(p, [0, 0]))) / 4;
    assert.deepEqual(errors(mse), [total, i === 2 ? 0 : total - mse.answer]);
    assert.deepEqual(
      errors(sse),
      [
        [4, 36],
        [0, 16],
        [36, 4.5],
      ][i],
    );
    if (i === 2) {
      near(grouped(projected(0)), 0);
      near(grouped(projected(Math.PI / 2)), 36);
    }
  }
});
