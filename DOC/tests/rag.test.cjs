const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const {
  corpus,
  terms,
  ids,
  hits,
  gold,
  presets,
  retrieve,
  extract,
  verify,
} = require("../docs/javascripts/rag.js");
const languages = ["zh", "en"];
const readers = ["strict", "misplace", "first"];
const article = (lang) => readFileSync(resolve(__dirname, "../docs/TOPICS/rag." + lang + ".md"), "utf8");
const evaluate = (context, mode) => verify(context, extract(context, mode));
const scores = (result) => [result.correct, result.supported];
const byId = (s, lang = "en") => [...s].map((id) => corpus(lang).find((d) => d.id === id));

test("the bilingual passages and answer keys reproduce all five match vectors in the article", () => {
  const expected = ["10111", "11110", "11100", "11011", "11010"];
  for (const lang of languages) {
    const docs = corpus(lang);
    assert.equal(ids(docs), "ABCDE");
    assert.equal(terms[lang].length, 5);
    assert.deepEqual(
      docs.map((d) => d.bits.join("")),
      expected
    );
    assert.deepEqual(
      docs.map((d) => d.score),
      [4, 4, 3, 4, 3]
    );
    assert.equal(ids(docs.filter((d) => d.matches)), "BC");
    const text = article(lang);
    for (const d of docs) {
      assert.ok(text.includes("| " + d.id + " | " + d.passage + " |"), "Missing passage " + d.id);
      assert.ok(text.includes('"' + d.id + '": ("' + d.bits.join("") + '"'));
    }
    for (const [field, g] of Object.entries(gold)) {
      assert.deepEqual(
        docs.filter((d) => d.matches && d[field] !== null).map((d) => [d.id, d[field]]),
        [[g.id, g.value]]
      );
    }
  }
});

test("ranking, bonus, truncation and transfer presets agree at each decision boundary", () => {
  for (const lang of languages) {
    const short = retrieve(3, 2, true, lang);
    assert.equal(ids(short.ranked), "ABDCE");
    assert.equal(ids(short.candidates), "ABD");
    assert.equal(ids(short.sorted), "BAD");
    assert.equal(ids(short.context), "BA");
    assert.equal(ids(retrieve(3, 5, true, lang).context), "BAD");
    const kept = retrieve(4, 2, true, lang);
    assert.equal(ids(kept.candidates), "ABDC");
    assert.equal(ids(kept.sorted), "BCAD");
    assert.deepEqual(
      kept.sorted.map((d) => [d.score, d.bonus]),
      [
        [6, 2],
        [5, 2],
        [4, 0],
        [4, 0],
      ]
    );
    assert.equal(ids(kept.context), "BC");
    assert.deepEqual(
      presets.map((p) => ids(retrieve(...p, lang).context)),
      ["BC", "BA", "AB", "ABDC", "A"]
    );
  }
});

test("for every control combination reranking can move candidates but cannot create evidence", () => {
  for (const lang of languages) {
    for (let k = 1; k <= 5; k++) {
      for (let m = 1; m <= 5; m++) {
        for (const rerank of [false, true]) {
          const { candidates, sorted, context } = retrieve(k, m, rerank, lang);
          assert.equal(ids(candidates), "ABDCE".slice(0, k));
          assert.equal(ids(sorted).split("").sort().join(""), ids(candidates).split("").sort().join(""));
          assert.equal(ids(context), ids(sorted).slice(0, m));
          assert.equal(context.length, Math.min(k, m));
          assert.ok(hits(context) <= hits(candidates));
          for (const reader of readers) {
            const result = evaluate(context, reader);
            assert.ok(result.supported <= result.correct && result.correct <= result.stated);
            assert.ok(result.stated <= 2);
            for (const claim of result.checked) {
              if (!claim.stated) {
                assert.equal(claim.citation, null);
                assert.equal(claim.source, null);
                continue;
              }
              assert.ok(ids(context).includes(claim.citation));
              const source = context.find((d) => d.id === claim.source);
              assert.equal(source[claim.field], claim.value);
            }
          }
        }
      }
    }
  }
});

test("right answer with a misplaced citation is distinct from supported evidence", () => {
  for (const lang of languages) {
    const page = byId("BC", lang);
    const wrong = evaluate(page, "misplace");
    assert.deepEqual(scores(wrong), [2, 1]);
    assert.deepEqual(
      wrong.checked.map((c) => [c.field, c.value, c.source, c.citation, c.reason]),
      [
        ["time", "10:00", "B", "B", "ok"],
        ["item", "A4", "C", "B", "missing"],
      ]
    );
    assert.deepEqual(scores(evaluate(page, "strict")), [2, 2]);
    // Even a factually correct claim cannot use a source outside the supplied context.
    const offPage = verify(byId("B", lang), extract(page, "strict"));
    assert.deepEqual(scores(offPage), [2, 1]);
    assert.equal(offPage.checked[1].reason, "absent");
  }
});

test("full coverage does not force correctness and abstention does not earn credit", () => {
  for (const lang of languages) {
    const full = byId("ABDC", lang);
    assert.equal(hits(full), 2);
    const wrong = evaluate(full, "first");
    assert.deepEqual(scores(wrong), [0, 0]);
    assert.deepEqual(
      wrong.checked.map((c) => c.value),
      ["09:00", "scissors"]
    );
    assert.ok(wrong.checked.every((c) => c.reason === "scope"));
    assert.deepEqual(scores(evaluate(full, "strict")), [2, 2]);
    const one = evaluate(byId("BA", lang), "strict");
    assert.equal(one.stated, 1);
    assert.deepEqual(scores(one), [1, 1]);
    assert.equal(one.checked[1].reason, "blank");
    const none = evaluate(byId("A", lang), "strict");
    assert.equal(none.stated, 0);
    assert.deepEqual(scores(none), [0, 0]);
  }
});

test("pure order intervention changes the first-value reader but leaves the scope check intact", () => {
  const ab = byId("AB"),
    ba = byId("BA");
  assert.equal(extract(ab, "first")[0].value, "09:00");
  assert.equal(extract(ba, "first")[0].value, "10:00");
  assert.deepEqual(extract(ab, "strict"), extract(ba, "strict"));
});

test("sequence and token marginalization agree for one target token, then diverge", () => {
  const sequence = (columns) =>
    (columns.reduce((p, x) => p * x[0], 1) + columns.reduce((p, x) => p * x[1], 1)) / 2;
  const token = (columns) => columns.reduce((p, [a, b]) => (p * (a + b)) / 2, 1);
  const a = [0.9, 0.1],
    b = [0.1, 0.9];
  assert.equal(sequence([a]), token([a]));
  assert.ok(Math.abs(sequence([a, b]) - 0.09) < 1e-12);
  assert.equal(token([a, b]), 0.25);
  for (const second of [a, b, [0.5, 0.5]]) {
    const gap = sequence([a, second]) - token([a, second]);
    const expected = ((a[0] - a[1]) * (second[0] - second[1])) / 4;
    assert.ok(Math.abs(gap - expected) < 1e-12);
  }
});

test("both lessons have the same stages, diagrams, quiz key, sources and executable experiment", () => {
  const snippets = languages.map((lang) => {
    const text = article(lang);
    assert.deepEqual(
      [...text.matchAll(/^## .+ \{ #([a-z]+) \}/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...text.matchAll(/data-rag="(\w+)"/g)].map((m) => m[1]),
      ["ranking", "evidence"]
    );
    const keys = text.match(/<div class="ai-quiz"[\s\S]+?<\/div>/g)
      .map(group => group.match(/<button[^>]*>/g).map(b => b.includes('data-correct="true"')));
    assert.deepEqual(keys, [[false, true], [false, true, false], [false, false, true]]);
    assert.match(text, /2005\.11401#page=3/);
    assert.match(text, /2023\.emnlp-main\.398\.pdf#page=4/);
    const py = text.match(/```python\r?\n([\s\S]+?)```/);
    assert.ok(py && py[1].includes('assert check("BC", "misplace") == (2, 1)'));
    return py[1];
  });
  assert.equal(snippets[0], snippets[1]);
});
