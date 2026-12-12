"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const labs = require("../docs/javascripts/classical.js");
const { frames } = require("../docs/javascripts/models.js");
const fmt = (n, digits = 3) => n.toFixed(digits);
const make = (zh) => labs({ tr: (cn, en) => (zh ? cn : en), fmt }).b14a;
const { experiment } = make(false);
const sum = (v) => v.reduce((s, x) => s + x, 0);

// Reconstruct the four printed rows by counts, independently of JS piece IDs.
function table(m) {
  return ["00", "01", "10", "11"].flatMap((bits, i) => {
    const y = [0, 1, 1, 0][i],
      stars = [4 - m, m, m, 4 - m][i];
    return Array.from({ length: 4 }, (_, j) => ({ A: +bits[0], B: +bits[1], C: +(j < stars), y }));
  });
}
const key = (r) => "" + r.A + r.B + r.C + r.y;
const codes = (rows) => rows.map(key).sort();
function score(groups) {
  let gini = 0, wrong = 0;
  for (const rows of groups) {
    // Compute impurity directly as the probability of different labels
    // in two ordered, independent draws with replacement.
    const different = sum(rows.map((r) => rows.filter((s) => r.y !== s.y).length));
    gini += different / rows.length;
    wrong += Math.min(...[0, 1].map((guess) => rows.filter((r) => r.y !== guess).length));
  }
  return [gini / sum(groups.map((g) => g.length)), wrong];
}
function split(rows, feature) {
  return feature === "-" ? [rows] : [0, 1].map((bit) => rows.filter((r) => r[feature] === bit));
}
function enumerate(rows) {
  const results = { "---": score([rows]) };
  for (const root of "ABC") {
    const [left, right] = split(rows, root);
    for (const a of "-ABC") for (const b of "-ABC") {
      if (root !== a && root !== b)
        results[root + a + b] = score([...split(left, a), ...split(right, b)]);
    }
  }
  return results;
}

test("all 28 adaptive structures verify both objectives, including stops and asymmetric children", () => {
  for (let m = 0; m <= 4; m++) {
    const all = enumerate(table(m));
    assert.equal(Object.keys(all).length, 28);
    assert.deepEqual(all["---"], [0.5, 8]);
    for (const r of ["A--", "B--"]) assert.deepEqual(all[r], [0.5, 8]);
    for (const [plan, outcome] of Object.entries(all)) {
      if (plan.startsWith("C"))
        assert.deepEqual(outcome, [m * (4 - m) / 8, 4 * Math.min(m, 4 - m)]);
    }
    for (const i of [0, 1]) {
      const winners = Object.keys(all).filter((p) => all[p][i] === 0).sort();
      if (m >= 1 && m <= 3) assert.deepEqual(winners, ["ABB", "BAA"]);
      else assert.ok(winners.includes("C--"));
    }
    assert.deepEqual(all["C--"], enumerate(table(4 - m))["C--"]);
  }
  const all = enumerate(table(3));
  assert.deepEqual(all["C--"], [3 / 8, 4]);
  assert.deepEqual(all["CAA"], [3 / 8, 4]);
  assert.deepEqual(all["CAB"], [3 / 8, 4]); // A after 0, B after 1, both at depth 2.
  assert.deepEqual(all["ABB"], [0, 0]);
  for (const branch of split(table(3), "C")) {
    assert.deepEqual(score([branch]), [3 / 8, 2]);
    for (const feature of "AB") assert.deepEqual(score(split(branch, feature)), score([branch]));
  }
});

test("path bits, color counts, stable order, tie predictions, early stops and third question match the table", () => {
  for (let m = 0; m <= 4; m++) {
    const rows = table(m);
    for (let d = 0; d <= 3; d++) {
      const f = experiment(d, m);
      assert.deepEqual(codes(f.pieces), codes(rows));
      for (const tree of [f.sticker, f.dots]) {
        const stop = tree === f.dots ? 2 : m === 0 || m === 4 ? 1 : 3;
        assert.equal(tree.levels.length, stop + 1);
        assert.equal(tree.selected, Math.min(stop, d));
        assert.equal(tree.current, tree.levels[tree.selected]);
        for (const [level, { groups, gini, wrong }] of tree.levels.entries()) {
          assert.equal(groups.length, 2 ** level);
          assert.deepEqual(
            groups.flatMap((g) => g.rows.map((r) => r.id)),
            tree.levels[0].groups[0].rows.map((r) => r.id),
          );
          const routed = groups.map((g, i) => {
            assert.equal(g.bits, level ? i.toString(2).padStart(level, "0") : "");
            const records = rows.filter((r) =>
              [...g.bits].every((bit, k) => r[tree.order[k]] === Number(bit)),
            );
            assert.deepEqual(codes(g.rows), codes(records));
            assert.equal(g.zeros, records.filter((r) => r.y === 0).length);
            assert.equal(g.ones, records.length - g.zeros);
            assert.equal(g.guess, +(g.ones > g.zeros));
            assert.deepEqual([g.gini, g.wrong], score([records]));
            return records;
          });
          assert.deepEqual([gini, wrong], score(routed));
        }
      }
      const errors = (t) => t.current.wrong;
      assert.deepEqual([errors(f.sticker), errors(f.dots)], [
        [8, 4 * Math.min(m, 4 - m), 4 * Math.min(m, 4 - m), 0][d],
        [8, 8, 0, 0][d],
      ]);
    }
  }
  const c = experiment(2, 3).sticker.current;
  assert.deepEqual(c.groups.map((g) => [g.zeros, g.ones]), [[3, 1], [3, 1], [1, 3], [1, 3]]);
  assert.deepEqual(codes(experiment(3, 3).sticker.current.groups[1].rows), ["0101"]);
});

const matches = (s, pattern) => [...s.matchAll(pattern)].map((m) => m.slice(1).map(Number));
function geometry(svg) {
  const font = Number(svg.match(/font-size:([\d.]+)px/)[1]);
  // Pair panels wrap at a 250px flex basis. Reserve 18px even for
  // the outer padding and border on the smallest supported stage.
  const minPanel = Math.min(250, 242 - 18);
  assert.ok(font * minPanel / 300 >= 12);
  const bounds = (x, y, w, h) => {
    assert.ok(x >= 0 && y >= 0 && w >= 0 && h >= 0 && x + w <= 300 && y + h <= 282);
    return { l: x, r: x + w, t: y, b: y + h };
  };
  const apart = (a, b) => a.r <= b.l || a.l >= b.r || a.t >= b.b || a.b <= b.t;
  const words = [], marks = [];
  for (const [, xs, ys, anchor, s] of svg.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g)) {
    const w = sum([...s].map((c) =>
      /[\u4e00-\u9fff]/.test(c) ? 1.04 : /[A-Z=]/.test(c) ? 0.85 : /[. ]/.test(c) ? 0.38 : 0.67,
    )) * font;
    const x = +xs - w * (anchor === "start" ? 0 : anchor === "end" ? 1 : 0.5);
    const rect = bounds(x, +ys - 0.95 * font, w, 1.24 * font);
    assert.ok(words.every((word) => apart(word, rect)), s);
    words.push({ ...rect, x: +xs, y: +ys, s });
  }
  const clear = (obj) => {
    for (const w of words) assert.ok(apart(obj, w), w.s + " touches a symbol or branch");
  };
  const mark = (x, y, r, color) => {
    const obj = bounds(x - r, y - r, 2 * r, 2 * r);
    clear(obj);
    assert.ok(marks.every((other) => apart(obj, other)));
    marks.push({ ...obj, x, y, color });
  };
  for (const [x, y, r] of matches(svg, /<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g))
    mark(x, y, r, 0);
  for (const [x, y, w, h] of matches(svg, /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)) {
    const obj = bounds(x, y, w, h);
    if (h === 45) continue; // tinted node behind text
    if (w === h) mark(x + w / 2, y + h / 2, w / 2, 1);
    else clear(obj);
  }
  const errors = [];
  for (const [x, y, X, Y, stroke] of matches(svg, /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="[^"]+" stroke-width="([^"]+)"/g)) {
    const obj = bounds(x - stroke / 2, y - stroke / 2, X - x + stroke, Y - y + stroke);
    clear(obj);
    assert.ok(marks.every((m) => apart(m, obj)));
    if (X - x === 9) errors.push([(X + x) / 2, y]);
  }
  for (const [, pts] of svg.matchAll(/<polyline points="([^"]+)"/g)) {
    const points = pts.split(" ").map((pair) => pair.split(",").map(Number));
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [X, Y] = points[i];
      const obj = bounds(Math.min(x, X) - 1, Math.min(y, Y) - 1, Math.abs(X - x) + 2, Math.abs(Y - y) + 2);
      clear(obj);
      assert.ok(marks.every((m) => apart(m, obj)));
    }
  }
  return { marks, errors, label: (x, y) => words.find((w) => w.x === x && w.y === y)?.s };
}

test("every bilingual frame preserves all 16 pieces per row, minority dashes and weighted bars at 242–960px", () => {
  for (const zh of [false, true]) {
    const lab = make(zh), o = lab.options;
    assert.deepEqual([o.min, o.initial, o.max, o.step], [0, 1, 3, 1]);
    assert.ok(o.seconds > 0);
    assert.deepEqual(o.choices.map(([, v]) => v), [3, 2, 1, 4]);
    for (const [mode, [, m]] of o.choices.entries()) for (let d = 0; d <= 3; d++) {
      const link = new URL(frames.url("https://example.org/BASICS/14/", "b14a", d, mode));
      assert.deepEqual(frames.read(link.search, "b14a", o), { x: d, mode });
      const html = lab.draw(d, m, 242);
      assert.doesNotMatch(html, /NaN|Infinity|undefined/);
      if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
      for (const width of [265, 320, 500, 512, 518, 520, 550, 680, 960])
        assert.equal(lab.draw(d, m, width), html, "viewBox must preserve label and branch positions");
      const f = experiment(d, m);
      const charts = [...html.matchAll(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 300 282">([\s\S]*?)<\/svg>/g)];
      assert.equal(charts.length, 2);
      const trees = [f.sticker, f.dots];
      const readings = [...html.matchAll(/<b>(.*?)<\/b>/g)].map((match) => match[1]);
      assert.deepEqual(readings, trees.map((tree) => tree.current.wrong + " / 16"));
      for (const [index, tree] of trees.entries()) {
        const [, alt, svg] = charts[index];
        const { marks, errors, label } = geometry(svg);
        assert.equal(marks.length, 16 * tree.levels.length);
        assert.equal(errors.length, tree.current.wrong);
        assert.equal(label(6, 272), "G = " + fmt(tree.current.gini));
        assert.ok(alt.includes("G = " + fmt(tree.current.gini)));
        assert.ok(svg.includes('x="115" y="259" width="' + 284 * tree.current.gini + '" height="13" fill="var(--a-tan)"'));
        assert.ok(svg.includes('x1="3" y1="' + (3 + 64 * tree.selected) + '"'));
        let counted = 0;
        for (const [level, { groups }] of tree.levels.entries()) {
          const span = 300 / groups.length, y = 36 + 64 * level;
          for (const [i, g] of groups.entries()) {
            if (level > 0) assert.equal(label(span * (i + 0.5), y - 13), (level === 3 ? "" : tree.order.slice(0, level) + "=") + g.bits);
            if (level === tree.selected)
              assert.ok(alt.includes(g.bits + " (" + g.zeros + ", " + g.ones + ")"));
            const row = marks.filter((p) => p.y === y && p.l > i * span && p.r < (i + 1) * span).sort((a, b) => a.x - b.x);
            assert.deepEqual(row.map((p) => p.color), g.rows.map((r) => r.y));
            for (const p of row) {
              assert.equal(errors.some(([u, v]) => u === p.x && v === p.y + 10), level === tree.selected && p.color !== g.guess);
              counted++;
            }
          }
        }
        assert.equal(counted, marks.length);
      }
    }
  }
});

test("the original diameter cuts return equal error counts but unequal weighted impurity", () => {
  const rows = [0, 0, 0, 1, 0, 1, 1, 1].map((y) => ({ y }));
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/BASICS/14." + lang + ".md"), "utf8");
    const first = labs({ tr: (cn, en) => lang === "zh" ? cn : en, fmt }).b14;
    const links = [...md.split("#lookahead }")[1].matchAll(/\]\((\?lab=b14&[^)]+)\)/g)];
    assert.equal(links.length, 2);
    for (const [index, link] of links.entries()) {
      const u = new URL(link[1], "https://example.org/BASICS/14/");
      assert.equal(u.hash, "#figure-b14");
      const n = [2, 4][index];
      assert.deepEqual(frames.read(u.search, "b14", first.options), { x: n, mode: 0 });
      const [g, e] = score([rows.slice(0, n), rows.slice(n)]);
      assert.deepEqual([g, e], [[1 / 3, 3 / 8][index], 2]);
      const html = first.draw(n, first.options.choices[0][1], 242);
      const readings = [...html.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
      assert.deepEqual(readings, [0.5, g, 0.5 - g].map((x) => fmt(x)));
    }
  }
});

test("the lesson pairs every bookmark with the right setting, identical math, feedback and Python", () => {
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/BASICS/14." + lang + ".md"), "utf8");
    assert.match(md, /## .+ \{ #lookahead \}/);
    assert.match(md, /data-ai-demo="b14a" data-autoplay="true"/);
    const links = [...md.matchAll(/\]\((\?lab=b14a[^)]+)\)/g)].map((match) => {
      const u = new URL(match[1], "https://example.org/BASICS/14/");
      assert.equal(u.hash, "#figure-b14a");
      const { x, mode } = frames.read(u.search, "b14a", make(lang === "zh").options);
      return [x, mode];
    });
    assert.deepEqual(links, [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [1, 2], [1, 3]]);
    const python = md.split("\x60\x60\x60python").slice(1).map((s) => s.split("\x60\x60\x60")[0]);
    const math = [...md.matchAll(/\$\$([\s\S]+?)\$\$/g)].map((match) => match[1]);
    const headings = md.split("\x60\x60\x60").filter((_, i) => i % 2 === 0)
      .flatMap((text) => [...text.matchAll(/^(#+) /gm)].map((match) => match[1]));
    assert.equal(python.length, 2);
    assert.equal((md.match(/data-correct="true"/g) || []).length, 2);
    assert.equal((md.match(/data-why="[^"]+"/g) || []).length, 5);
    assert.equal((md.match(/<output aria-live="polite">/g) || []).length, 2);
    if (previous) assert.deepEqual({ python, math, headings }, previous);
    previous = { python, math, headings };
  }
});
