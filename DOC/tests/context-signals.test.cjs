const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const model = require("../docs/javascripts/models.js");
const systems = require("../docs/javascripts/systems.js");
const intro = require("../docs/javascripts/intro.js");
const read = (file) => readFileSync(resolve(__dirname, "../docs", file), "utf8");
const fmt = (x, n = 3) => x.toFixed(n).replace("-", "−");
const languages = ["en", "zh"];

function scenes(lang) {
  const tr = (zh, en) => (lang === "zh" ? zh : en);
  const document = { documentElement: { lang } };
  const diagrams = vm.runInNewContext(read("javascripts/diagrams.js") + "\ndiagrams()", {
    document,
    EasyAI: model,
  });
  return { attention: diagrams.attention, heat: intro({ tr, fmt }, model).b29.draw, ...systems({ tr, fmt }) };
}

test("lesson 29 switches from nonnegative weights to signed terms on a shared zero axis", () => {
  for (const lang of languages) {
    const { attention } = scenes(lang);
    for (const mask of [0, 1]) {
      for (const value of [9, -9]) {
        const choice = [mask, value].join(",");
        const expected = model.attention(Boolean(mask), value);
        const weights = attention(2, choice);
        const last = attention(3, choice);
        const labels = [...weights.matchAll(/<b>([\d.]+%)<\/b>/g)].map((m) => m[1]);
        assert.deepEqual(
          labels,
          expected.weights.map((p) => (p * 100).toFixed(1) + "%")
        );
        const bars = [...last.matchAll(/margin-left:([\d.]+)%;width:([\d.]+)%/g)];
        assert.equal(bars.length, 4);
        assert.equal((last.match(/position:absolute;left:50%/g) || []).length, 4);
        bars.forEach(([, left, width], i) => {
          const x = Number(left),
            extent = Number(width),
            term = expected.parts[i];
          assert.ok(Math.abs((extent * (mask ? 1 : 7)) / 50 - Math.abs(term)) < 1e-12);
          assert.equal(term < 0 ? x + extent : x, 50);
          assert.ok(x >= 0 && x + extent <= 100);
          assert.ok(last.includes("<b>" + fmt(term) + "</b>"));
        });
        assert.ok(last.includes("= " + fmt(expected.output)));
      }
      assert.equal(attention(2, mask + ",9"), attention(2, mask + ",-9").replace(", -9]", ", 9]"));
    }
  }
});

test("lesson 29 keeps the tiny nonzero weight distinct from the mask at both widths", () => {
  for (const lang of languages) {
    const { heat } = scenes(lang);
    for (const w of [300, 680]) {
      for (const mask of [true, false]) {
        const html = heat(4, mask, w);
        assert.equal((html.match(/>×<\/text>/g) || []).length, mask ? 6 : 0);
        assert.match(html, />&lt;0\.01<\/text>/);
        assert.doesNotMatch(html, />0\.00<\/text>/);
        assert.match(html, /\[0\.013, 0\.001, 0\.055, 0\.931\]/);
      }
    }
  }
});

test("lesson 30 counterexample retains the wrong top choice as the runner-up loss falls", () => {
  const losses = [1, 0.5].map((t) => {
    const w = [2, 1.99, 0].map((s) => Math.exp(s / t));
    assert.ok(w[0] > w[1] && w[1] > w[2]);
    return -Math.log(w[1] / (w[0] + w[1] + w[2]));
  });
  assert.deepEqual(
    losses.map((x) => fmt(x)),
    ["0.764", "0.712"]
  );
  for (const lang of languages) {
    const text = read("BASICS/30." + lang + ".md");
    assert.ok(text.includes("2, 1.99, 0"));
    for (const x of losses) assert.ok(text.includes(fmt(x)));
  }
});

test("lesson 31 accessible search status follows each frontier and the heuristic", () => {
  for (const lang of languages) {
    const { b31 } = scenes(lang);
    const describe = (step, h) => b31.draw(step, h, 300).match(/aria-label="([^"]+)"/)[1];
    const active = describe(13, true);
    assert.match(
      active,
      lang === "zh"
        ? /BFS 已取出 13 格.*第 6 行第 1 列.*代价 5，尚未到达终点/
        : /BFS popped 13 cells.*Row 6, column 1, cost 5, still searching/
    );
    assert.match(
      active,
      lang === "zh"
        ? /A\* 已取出 13 格.*第 1 行第 8 列.*代价 11，已到达终点/
        : /A\* popped 13 cells.*Row 1, column 8, cost 11, goal reached/
    );
    const blind = describe(13, false);
    assert.equal((blind.match(/尚未到达终点|still searching/g) || []).length, 2);
    const final = describe(b31.options.max, true);
    assert.equal((final.match(/代价 11，已到达终点|cost 11, goal reached/g) || []).length, 2);
    assert.doesNotMatch(describe(0, true), /undefined|NaN/);
  }
});

test("lesson 33 distinguishes the conditional 50 percent from the overall 10 percent", () => {
  for (const lang of languages) {
    const text = read("BASICS/33." + lang + ".md");
    assert.match(text, /抽签前|Before any draw/);
    const correct = [...text.matchAll(/data-correct="true">(\d+)%<\/button>/g)];
    assert.deepEqual(
      correct.map((m) => Number(m[1])),
      [100 * 0.2 * 0.5]
    );
    assert.match(text, />50%<\/button>/);
    const { b33 } = scenes(lang);
    assert.match(b33.draw(4, 0.2, 300), /Q\(B\) = 0\.000 .*6/);
    assert.match(b33.draw(5, 0.2, 300), /Q\(B\) = 3\.000 .*6/);
  }
});

test("lesson 34 starts from the late score and draws the zero-delay dot above the diamond", () => {
  for (const lang of languages) {
    const { b34 } = scenes(lang);
    assert.equal(b34.options.initial, 2);
    assert.ok(b34.options.stops.includes(0));
    for (const w of [300, 680]) {
      for (const cut of [8, 10]) {
        const html = b34.draw(0, cut, w);
        assert.match(html, /同时发生|dot inside the diamond/);
        const shape = html.match(/<path d="M([\d.]+) 140l7 7[^>]*><circle cx="([\d.]+)" cy="147" r="2.5"/);
        assert.ok(shape);
        assert.equal(shape[1], shape[2]);
        const tie = b34.draw(cut - 7, cut, w);
        assert.match(tie, /已可见|in time/);
        assert.doesNotMatch(tie, /同时发生|dot inside the diamond/);
      }
    }
  }
});
