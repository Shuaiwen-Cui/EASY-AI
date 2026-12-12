const test = require("node:test");
const assert = require("node:assert/strict");
const { radius, cards, replay, series, rankView, driftView } = require("../docs/javascripts/conformal.js");

test("nine plus one unseen score: quantile boundaries use exact ranks, never interpolation", () => {
  const errors = [7, 1, 4, 6, 3, 2, 0, 5, 9];
  assert.deepEqual(radius(errors, 80), { k: 8, q: 7 });
  assert.deepEqual(radius(errors, 90), { k: 9, q: 9 });
  assert.deepEqual(radius(errors, 91), { k: 10, q: Infinity });
  assert.deepEqual(radius(errors, 95), { k: 10, q: Infinity });
  assert.equal(radius(errors, 0).q, -Infinity);
  assert.equal(radius(errors, 108).q, Infinity);
  assert.equal(errors[0], 7);
});
test("each distinct test rank is covered exactly when rank <= k", () => {
  for (let n = 1; n <= 20; n++) {
    const all = Array.from({ length: n + 1 }, (_, i) => i * 2 + 1);
    for (let target = 1; target <= 100; target++) {
      const k = Math.ceil(((n + 1) * target) / 100);
      const hits = all.map(
        (v, i) =>
          v <=
          radius(
            all.filter((_, j) => j !== i),
            target,
          ).q,
      );
      assert.equal(hits.filter(Boolean).length, k);
      assert.ok(hits.every((v, i) => v === i < k));
    }
  }
});
test("leave-one-out replay handles a tie and exposes the naive 75% rule", () => {
  const base = cards();
  assert.deepEqual(base[8], { observed: [0, 1, 2, 3, 4, 5, 6, 7, 9], score: 8, k: 8, q: 7, hit: false });
  assert.equal(base[7].q, 8);
  const tied = cards(true);
  assert.equal(tied[8].hit, true);
  assert.equal(tied[7].q, 7);
  assert.equal(tied.filter((r) => r.hit).length, 9);
  assert.equal(cards(false, 75).filter((r) => r.hit).length, 8);
  assert.equal(base.filter((r) => r.score <= r.observed[Math.ceil(9 * 0.75) - 1]).length, 7);
  assert.ok(cards(false, 95).every((r) => r.q === Infinity && r.hit));
});
test("weekend scaling redistributes errors, with an extra tie at 1.5", () => {
  const counts = [1, 1.4, 1.5, 2].map((scale) => {
    const scores = [0, 1, 2, 3, 4, 5, 6, 7, 8 / scale, 9 / scale];
    const hits = scores.map(
      (score, i) =>
        score <=
        radius(
          scores.filter((_, j) => j !== i),
          80,
        ).q,
    );
    return [hits.slice(0, 8).filter(Boolean).length, hits.slice(8).filter(Boolean).length];
  });
  assert.deepEqual(counts, [
    [8, 0],
    [7, 1],
    [7, 2],
    [6, 2],
  ]);
});
test("the cutoffs precede the outcome, including after the shift", () => {
  const raw = series(true);
  const recorded = replay(raw);
  for (let i = 0; i < raw.length; i++) {
    const alternative = raw.map((s, j) => (j < i ? s : 1000 + s));
    const changed = replay(alternative);
    for (const key of ["fixed", "rolling", "alpha", "k", "q"])
      assert.equal(recorded[i][key], changed[i][key]);
  }
  assert.equal(recorded[10].alpha, 20);
  assert.equal(recorded[10].q, 8);
  assert.equal(recorded[10].next, 12);
  assert.equal(recorded[13].q, Infinity);
});
test("the synthetic reading diary reports both coverage and unbounded cost", () => {
  for (const shift of [false, true]) {
    const rows = replay(series(shift));
    const counts = (block) =>
      ["fixed", "rolling", "q"].map((key) => block.filter((row) => row.score <= row[key]).length);
    assert.deepEqual(counts(rows.slice(0, 10)), [8, 8, 8]);
    assert.deepEqual(counts(rows), shift ? [8, 13, 15] : [16, 16, 16]);
    assert.equal(rows.filter((r) => !Number.isFinite(r.q)).length, shift ? 5 : 0);
    const errors = rows.filter((r) => !r.hit).length;
    assert.equal(rows.at(-1).next, 20 + 2 * rows.length - 10 * errors);
  }
});
test("feedback remains bounded, even when scores keep increasing", () => {
  const run = replay(Array.from({ length: 1000 }, (_, i) => i));
  assert.ok(run.every((r) => r.next >= -10 && r.next <= 110));
  const errors = run.filter((r) => !r.hit).length;
  assert.equal(run.at(-1).next, 20 + run.length * 2 - errors * 10);
});

test("every frame has a readable decision and valid geometry in both locales", () => {
  for (const t of [(zh) => zh, (_, en) => en]) {
    for (const clientWidth of [240, 680]) {
      const stage = { clientWidth };
      for (const alt of [false, true]) {
        for (const target of [50, 75, 80, 90, 95]) {
          cards(alt, target).forEach(({ k, q, hit }, i) => {
            rankView(t, stage, { alt, target, frame: i + 1 });
            const html = stage.innerHTML;
            assert.equal((html.match(/class="cf-held"/g) || []).length, 1);
            assert.ok(html.includes(`class="cf-k"><span>${k}</span><b>${q === Infinity ? "∞" : q}</b>`));
            assert.ok(html.includes(hit ? t("区间内", "inside") : t("区间外", "outside")));
            assert.doesNotMatch(html, /NaN|undefined|Infinity/);
          });
        }
        replay(series(!alt)).forEach(({ k, q, next }, i) => {
          driftView(t, stage, { alt, frame: i + 1 });
          const html = stage.innerHTML;
          assert.ok(html.includes(`k = ${k} → q = ${q === Infinity ? "∞" : q}`));
          assert.ok(html.includes(t("明日", "Next") + " " + next + "%"));
          assert.doesNotMatch(html, /NaN|undefined|Infinity/);
        });
      }
    }
  }
});
