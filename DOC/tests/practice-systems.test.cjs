const test = require("node:test");
const assert = require("node:assert/strict");
const practice = require("../docs/javascripts/practice/systems.js");

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} differs from ${expected}`);
function checkTraps(q, expected) {
  assert.equal(q.traps.length, expected.length);
  expected.forEach((value, i) => near(q.traps[i][0], value));
}
const plain = (s) => {
  assert.equal(typeof s, "string");
  assert.ok(s.trim().length > 0);
  assert.doesNotMatch(s, /[<>$\\]|NaN|Infinity|undefined/);
};

test("nine systems cases have matching bilingual numbers and distinct diagnostic feedback", () => {
  for (const chapter of [10, 11, 12]) {
    for (const v of [0, 1, 2]) {
      const zh = practice(chapter, v, true),
        en = practice(chapter, v, false);
      assert.deepEqual(zh.meters, en.meters);
      assert.deepEqual(
        zh.rows.map((r) => r.filter(Number.isFinite)),
        en.rows.map((r) => r.filter(Number.isFinite))
      );
      for (const key of ["title", "prompt", "takeaway"]) assert.notEqual(zh[key], en[key]);
      for (const bank of [zh, en]) {
        assert.ok(bank.head.length >= 2 && bank.head.length <= 4);
        assert.ok(bank.rows.length >= 2 && bank.rows.length <= 6);
        [bank.title, bank.prompt, ...bank.head, bank.takeaway].forEach(plain);
        for (const row of bank.rows) {
          assert.equal(row.length, bank.head.length);
          row.filter((x) => !Number.isFinite(x)).forEach(plain);
          for (const i of bank.meters) assert.ok(Number.isFinite(row[i]));
        }
        assert.equal(bank.questions.length, 2);
        for (const q of bank.questions) {
          [q.ask, q.hint, q.solution].forEach(plain);
          assert.ok(Number.isFinite(q.answer));
          assert.equal(q.digits, String(q.answer).split(".")[1]?.length || 0);
          assert.ok(q.digits <= 3);
          assert.equal(typeof q.unit, "string");
          assert.ok(q.solution.includes(String(q.answer).replace("-", "−")));
          assert.ok(q.traps.length >= 2);
          assert.equal(new Set(q.traps.map(([value]) => value)).size, q.traps.length);
          for (const [value, why] of q.traps) {
            plain(why);
            assert.ok(Number.isFinite(value));
            assert.ok(Math.abs(value - q.answer) > 0.5 * 10 ** -q.digits);
          }
        }
      }
      for (let i = 0; i < 2; i++) {
        const a = zh.questions[i],
          b = en.questions[i];
        assert.equal(a.answer, b.answer);
        assert.equal(a.digits, b.digits);
        assert.notEqual(a.ask, b.ask);
        assert.notEqual(a.hint, b.hint);
        assert.notEqual(a.solution, b.solution);
        checkTraps(
          a,
          b.traps.map(([n]) => n)
        );
        a.traps.forEach(([, hint], index) => assert.notEqual(hint, b.traps[index][1]));
      }
    }
  }
});

test("chapter 10 masks future positions before normalization and scales logits, not probabilities", () => {
  const expected = [
    [6, 75],
    [4, 80],
    [1, 20],
  ];
  for (const v of [0, 1, 2]) {
    const {
      rows,
      meters,
      questions: [context, pick],
    } = practice(10, v, false);
    assert.deepEqual(meters, [2]);
    assert.deepEqual(
      rows.map((r) => r[1]),
      [1, 2, 1, 6]
    );
    const T = [1, 0.5, 0.5][v];
    assert.ok(pick.ask.includes("T = " + T + ","));
    assert.equal(pick.unit, "%");
    // The three normalized causal weights are 1/4, 1/2, 1/4.
    const [first, second, third, future] = rows.map((r) => r[2]);
    const h = first / 4 + second / 2 + third / 4;
    assert.equal(second, 0);
    assert.equal(context.answer, h);
    const probability = (temp) => 100 / (1 + Math.exp((Math.log(2) - Math.log(h)) / temp));
    near(pick.answer, probability(T));
    assert.deepEqual([context.answer, pick.answer], expected[v]);
    checkTraps(context, [0.4 * h + 0.6 * future, 0.4 * h, (first + third) / 2, 4 * h]);
    checkTraps(pick, [
      100 - pick.answer,
      probability(T === 1 ? 0.5 : 1),
      (100 * pick.answer) / (100 - pick.answer),
      h > 2 ? 100 : 0,
    ]);
  }
});

test("chapter 11 backs up a nonterminal transition and enumerates all 100 action tickets", () => {
  const settings = [
    [4, 20, 5, 90],
    [-1, 20, 4, 10],
    [1, 40, 4, 20],
  ];
  for (const [v, [reward, epsilon, newQ, pct]] of settings.entries()) {
    const {
      rows,
      prompt,
      meters,
      questions: [move, choose],
    } = practice(11, v, false);
    assert.deepEqual(meters, [2]);
    assert.equal(choose.unit, "%");
    assert.ok(prompt.includes("was " + String(reward).replace("-", "−") + "."));
    assert.ok(choose.ask.includes(epsilon + "%"));
    const [chest, old, fish, fruit] = rows.map((r) => r[2]);
    const best = fish > fruit ? fish : fruit;
    const target = reward + best / 2;
    near((target + old) / 2, newQ);
    assert.equal(move.answer, newQ);
    const tickets = Array.from({ length: 100 }, (_, i) => (i < epsilon ? i % 2 === 0 : newQ > chest));
    assert.equal(tickets.filter(Boolean).length, pct);
    assert.equal(choose.answer, pct);
    checkTraps(move, [target, newQ + best / 4, newQ - best / 4]);
    checkTraps(choose, [100 - pct, newQ > chest ? 100 - epsilon : epsilon, 50]);
    if (v === 2) {
      assert.equal(newQ, chest);
      assert.equal(100 - epsilon + epsilon / 2, 80);
    }
  }
});

test("chapter 12 reconstructs individual photo latencies and checks each sign reversal", () => {
  const cases = [
    [50, 3, -1.5],
    [25, -2.8, 1.25],
    [80, 4.7, -0.4],
  ];
  for (const [v, [fraction, before, after]] of cases.entries()) {
    const {
      rows,
      meters,
      questions: [raw, matched],
    } = practice(12, v, false);
    assert.deepEqual(meters, [2, 3]);
    assert.ok(matched.ask.includes(fraction + "% small"));
    assert.ok(matched.ask.includes(100 - fraction + "% large"));
    assert.ok([raw, matched].every((q) => q.unit === "ms"));
    // Recreate the actual sample and a matched 100-photo sample for each version.
    function mean(version, share, serviceOnly) {
      const times = rows.slice(version, version + 2).flatMap(([, count, wait, run], i) => {
        const n = share === null ? count : i === 0 ? share : 100 - share;
        return Array(n).fill(serviceOnly ? run : wait + run);
      });
      return times.reduce((a, b) => a + b, 0) / times.length;
    }
    const gap = (share, serviceOnly = false) => mean(2, share, serviceOnly) - mean(0, share, serviceOnly);
    near(gap(null), before);
    near(gap(fraction), after);
    assert.equal(raw.answer, before);
    assert.equal(matched.answer, after);
    assert.ok(before * after < 0);
    checkTraps(raw, [gap(50), gap(null, true), -before]);
    checkTraps(matched, [before, gap(fraction, true), -after]);
    if (v === 0) assert.ok(gap(0) < 0 && gap(100) < 0);
    else near((2 * gap(100) + gap(0)) / 3, 0);
  }
});
