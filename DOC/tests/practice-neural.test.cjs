const test = require("node:test");
const assert = require("node:assert/strict");
const practice = require("../docs/javascripts/practice/neural.js");

function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-8, String(a) + " and " + b + " differ");
}

function check(q, answer, mistakes) {
  near(q.answer, answer);
  assert.deepEqual(
    q.traps.map((pair) => pair[0]),
    mistakes
  );
  assert.ok(
    q.solution
      .replaceAll("−", "-")
      .replace(/[。.]$/, "")
      .endsWith("= " + answer),
    q.solution
  );
}

test("all nine exercises keep the same data, precision and numerical feedback in both languages", () => {
  for (const chapter of [7, 8, 9]) {
    const results = [new Set(), new Set()];
    for (const variant of [0, 1, 2]) {
      const both = [practice(chapter, variant, true), practice(chapter, variant, false)];
      const [zh, en] = both;
      for (const p of both) {
        assert.deepEqual(Object.keys(p).sort(), [
          "head",
          "meters",
          "prompt",
          "questions",
          "rows",
          "takeaway",
          "title",
        ]);
        assert.ok(p.head.length >= 2 && p.head.length <= 4);
        assert.ok(p.rows.length >= 2 && p.rows.length <= 6);
        for (const row of p.rows) assert.equal(row.length, p.head.length);
        assert.equal(new Set(p.meters).size, p.meters.length);
        for (const col of p.meters) {
          assert.ok(Number.isInteger(col) && col >= 0 && col < p.head.length);
          assert.ok(p.rows.every((r) => Number.isFinite(r[col])));
        }
        assert.equal(p.questions.length, 2);
        for (const q of p.questions) {
          assert.deepEqual(Object.keys(q).sort(), [
            "answer",
            "ask",
            "digits",
            "hint",
            "solution",
            "traps",
            "unit",
          ]);
          assert.ok(Number.isFinite(q.answer));
          assert.equal(typeof q.unit, "string");
          assert.ok(Number.isInteger(q.digits) && q.digits >= 0 && q.digits <= 3);
          assert.ok(Number.isInteger(q.answer * 10 ** q.digits));
          if (q.digits) assert.ok(!Number.isInteger(q.answer * 10 ** (q.digits - 1)));
          assert.ok(q.traps.length >= 1);
          assert.equal(new Set(q.traps.map(([value]) => value)).size, q.traps.length);
          for (const [wrong, explanation] of q.traps) {
            assert.ok(Number.isFinite(wrong));
            assert.ok(Math.abs(wrong - q.answer) > 0.5 * 10 ** -q.digits);
            assert.ok(explanation.length > 6);
          }
          assert.ok(q.solution.includes("="));
        }
        const text = [
          p.title,
          p.prompt,
          ...p.head,
          p.takeaway,
          ...p.questions.flatMap((q) => [q.ask, q.hint, q.solution, ...q.traps.map(([, msg]) => msg)]),
        ];
        for (const message of text) {
          assert.equal(typeof message, "string");
          assert.ok(message.trim().length);
          assert.doesNotMatch(message, /[<>$\\]|NaN|undefined/);
          if (p === en) assert.doesNotMatch(message, /\p{Script=Han}/u);
        }
      }
      assert.notEqual(zh.title, en.title);
      assert.notEqual(zh.prompt, en.prompt);
      assert.notEqual(zh.takeaway, en.takeaway);
      const numeric = (p) => ({
        rows: p.rows.map((r) => r.filter(Number.isFinite)),
        meters: p.meters,
        questions: p.questions.map((q) => [q.answer, q.digits, q.traps.map((t) => t[0])]),
      });
      assert.deepEqual(numeric(zh), numeric(en));
      for (const i of [0, 1]) {
        for (const k of ["ask", "hint"]) assert.notEqual(zh.questions[i][k], en.questions[i][k]);
        results[i].add(en.questions[i].answer);
      }
    }
    assert.deepEqual(
      results.map((r) => r.size),
      [3, 3]
    );
  }
});

test("B07 drum score and left weight derivative agree with perturbing only the left weight", () => {
  for (const [variant, w, negativeSlope] of [
    [0, 2, 0],
    [1, 1, 0],
    [2, 1, 0.25],
  ]) {
    for (const zh of [true, false]) {
      const {
        rows,
        questions: [score, gradient],
      } = practice(7, variant, zh);
      assert.deepEqual(
        rows.map((r) => r.slice(1)),
        [
          [3, w],
          [1, -1],
        ]
      );
      function points(left) {
        const input = 3 * left - 4;
        return 5 - 2 * (Math.max(0, input) + negativeSlope * Math.min(0, input));
      }
      const loss = (left) => (points(left) - 3) ** 2 / 2;
      const dx = 1 / 64; // A binary fraction that does not cross a kink.
      const df = (loss(w + dx) - loss(w - dx)) / (2 * dx);
      const s = points(w),
        e = s - 3;
      const pre = 3 * w - 4;
      const hidden = (5 - s) / 2;
      const scoreMistakes = [
        [hidden, 5 + 2 * hidden, 5 - 2 * (pre + 3)],
        [hidden, 5 - 2 * pre, 5 - 2 * (pre + 3)],
        [5, 5 - 2 * pre, 5 + 2 * hidden],
      ];
      const gradientMistakes = [
        [-2 * e, 3 * e, -df],
        [-6 * e, -2 * e, e],
        [0, -6 * e, -2 * e * negativeSlope, -df],
      ];
      check(score, s, scoreMistakes[variant]);
      check(gradient, df, gradientMistakes[variant]);
      assert.equal(score.unit, zh ? "分" : "pt");
      assert.equal(gradient.unit, "");
    }
  }
});

test("B08 residual gradients, buffer clearing and velocity are independent operations", () => {
  for (const variant of [0, 1, 2]) {
    for (const zh of [true, false]) {
      const {
        rows,
        questions: [buffer, weight],
      } = practice(8, variant, zh);
      assert.deepEqual(rows, [
        [1, 1, 4],
        [2, variant === 2 ? 3 : 1, -2],
      ]);
      const clear = variant !== 1;
      function simulate({ reset = clear, keepMomentum = true, sign = -1 } = {}) {
        let w = 6,
          v = 0,
          G = 0;
        const fresh = [];
        for (const [batch, a, d] of rows) {
          // Use the change in the local linear loss d*z over a unit step.
          const localLoss = (s) => d * (s + a * s);
          const g = localLoss(w + 1) - localLoss(w);
          fresh.push(g);
          if (reset) G = 0;
          G += g;
          v = (keepMomentum ? (3 * v) / 4 : 0) + G;
          w += ((batch === 1 ? -1 : sign) * v) / 4;
        }
        return { w, v, G, fresh };
      }
      const actual = simulate(),
        other = simulate({ reset: !clear });
      const [, a2, d2] = rows[1];
      const errors = [other.G, clear ? d2 : rows[0][2] + d2, variant === 2 ? a2 * d2 : actual.v];
      check(buffer, actual.G, errors);
      check(weight, actual.w, [simulate({ keepMomentum: false }).w, other.w, simulate({ sign: 1 }).w]);
      assert.equal(Math.sign(actual.w - 4), variant === 2 ? 1 : -1);
    }
  }
});

test("B09 dot products, signed pooling, frame order and memory decay agree with explicit windows", () => {
  const kernel = [-1, 0, 1];
  const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const max = (xs) => Math.max(...xs);
  const sum = (xs) => xs.reduce((s, x) => s + x, 0);
  const recall = (seq) => seq.reduce((m, p) => m / 2 + p, 0);
  for (const variant of [0, 1, 2]) {
    for (const zh of [true, false]) {
      const {
        rows,
        questions: [first, memory],
        meters,
      } = practice(9, variant, zh);
      assert.deepEqual(meters, [1, 2]);
      assert.deepEqual(
        rows.map((r) => r[0]),
        [1, 2, 3, 4]
      );
      const strips = meters.map((col) => rows.map((r) => r[col]));
      const expected = [
        [1, 4, 5, 5],
        [5, 7, 3, 3],
      ];
      assert.deepEqual(strips, variant === 1 ? expected.reverse() : expected);
      const raw = strips.map((pixels) =>
        [0, 1].map((i) => kernel.reduce((dot, w, j) => dot + w * pixels[i + j], 0))
      );
      const responses = raw.map(variant === 2 ? mean : max);
      const [left, right] = raw[0];
      const maxima = raw.map(max);
      const firstTraps = [
        [mean(raw[0]), right, left + right, max(raw[0].map((v) => -v))],
        [Math.max(0, maxima[0]), Math.min(left, right), max(raw[0].map(Math.abs)), mean(raw[0])],
        [maxima[0], left + right, -mean(raw[0])],
      ];
      check(first, responses[0], firstTraps[variant]);
      check(memory, recall(responses), [
        sum(responses),
        responses[1],
        recall(responses.slice().reverse()),
        variant === 2 ? recall(maxima) : recall(raw.map((col) => max(col.map(Math.abs)))),
      ]);
    }
  }
});
