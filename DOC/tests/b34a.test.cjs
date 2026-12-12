"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { readFileSync } = require("node:fs");
const systems = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");
const make = (zh) => systems({ tr: (cn, en) => zh ? cn : en, fmt: (n, k = 3) => n.toFixed(k) }).b34a;
const { experiment } = make(false);
const p8 = [0, 0, 0, 0, 1, 0, 1];
const p6 = [1, 1, 1, 1, 1, 0, 1];
const actual = [0, 1, 1, 1, 1, 0, 0];
const releases = [[12, 13, 14, 15, 16, 17, 18], [18, 12, 13, 14, 15, 16, 17]];
const hits = (predictions, results) => predictions.filter((p, i) => results[i] === p).length;
const sign = (n) => String(n).replace("-", "−").replace(/^([1-9])/, "+$1");
const sum = (values) => values.reduce((a, b) => a + b, 0);

// Keep the two rules paired while enumerating every binary completion.
// Unknown answers are not allowed to be chosen differently for each rule.
function complete(y) {
  const i = y.indexOf(null);
  if (i < 0) return [{ eight: hits(p8, y), six: hits(p6, y) }];
  return [0, 1].flatMap((bit) => complete(y.map((v, j) => j === i ? bit : v)));
}

test("both schedules retain the minute-8 predictions and never reveal a future outcome", () => {
  for (const [mode, times] of releases.entries()) {
    for (let minute = 11; minute <= 18; minute++) {
      const f = experiment(minute, mode);
      const received = actual.map((value, i) => times[i] <= minute ? value : null);
      assert.equal(f.n, minute - 11);
      assert.deepEqual(f.rows.map((row) => row.id).join(""), "ABCDEFG");
      assert.deepEqual(f.rows.map((row) => row.score), [6, 7, 6, 7, 9, 4, 8]);
      assert.deepEqual(f.rows.map((row) => row.arrival), times);
      assert.deepEqual(f.rows.map((row) => row.p6), p6);
      assert.deepEqual(f.rows.map((row) => row.p8), p8);
      assert.deepEqual(f.rows.map((row) => row.y), received);
      assert.equal(f.right8, hits(p8, received));
      assert.equal(f.right6, hits(p6, received));
      assert.equal(f.d, f.right6 - f.right8);
      assert.equal(f.d, sum(f.rows.map((row) => row.delta ?? 0)));
      for (const [i, row] of f.rows.entries()) {
        const differences = (row.y === null ? [0, 1] : [row.y]).map((v) =>
          Number(v === p6[i]) - Number(v === p8[i]),
        );
        const choices = [...new Set(differences)];
        assert.equal(row.delta, choices.length > 1 ? null : choices[0]);
      }
      const outcomes = complete(received);
      assert.equal(outcomes.length, 2 ** (7 - f.n));
      const gaps = [...new Set(outcomes.map((v) => v.six - v.eight))].sort((a, b) => a - b);
      assert.deepEqual(f.possible, gaps);
      assert.equal(gaps.length, f.r + 1);
      assert.equal(f.d > f.r, outcomes.every((v) => v.six > v.eight));
      assert.equal(f.d === f.r, Math.min(...gaps) === 0);
    }
  }
});

test("the live leader reverses, the present gap may be impossible, and individual ranges can overlap", () => {
  const initial = experiment(11, 0), a = experiment(12, 0), b = experiment(14, 0), c = experiment(15, 0);
  assert.deepEqual(initial.possible, [-4, -2, 0, 2, 4]);
  assert.deepEqual([a.right8, a.right6, a.d, a.r], [1, 0, -1, 3]);
  assert.deepEqual([b.right8, b.right6, b.d, b.r], [1, 2, 1, 1]);
  assert.deepEqual(b.possible, [0, 2]);
  assert.ok(!b.possible.includes(b.d));
  const fakeFailures = b.rows.map((row) => row.y ?? 0);
  assert.equal(hits(p6, fakeFailures) - hits(p8, fakeFailures), 0);
  assert.deepEqual(c.possible, [2]);
  assert.deepEqual([c.right8, c.right6, c.n], [1, 3, 4]);
  const pairs = complete(c.rows.map((row) => row.y));
  assert.deepEqual([...new Set(pairs.map((v) => v.six))].sort(), [3, 4, 5, 6]);
  assert.deepEqual([...new Set(pairs.map((v) => v.eight))].sort(), [1, 2, 3, 4]);
  assert.ok(!pairs.some((v) => v.six === 3 && v.eight === 4));
  assert.deepEqual(experiment(14, 1).possible, [2, 4]);
  assert.deepEqual(experiment(14, 1).rows.map((row) => row.y), [null, 1, 1, 1, null, null, null]);
  for (const mode of [0, 1]) {
    const last = experiment(18, mode);
    assert.deepEqual([last.right8, last.right6, last.d, last.r], [3, 5, 2, 0]);
    assert.deepEqual(last.possible, [2]);
    assert.equal(last.rows[6].delta, 0);
  }
});

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8);
const apart = (a, b) => a.x1 >= b.x2 || b.x1 >= a.x2 || a.y1 >= b.y2 || b.y1 >= a.y2;
function geometry(html, width) {
  const [, w, h, alt, marks] = html.match(/<svg viewBox="0 0 (\d+) (\d+)" role="img" aria-label="([^"]+)">([\s\S]*?)<\/svg>/);
  assert.equal(+w, width);
  const font = +marks.match(/font-size:([\d.]+)px/)[1];
  assert.ok(font >= 12 && font <= 16);
  const bounds = (x, y, dx, dy) => {
    assert.ok(dx >= 0 && dy >= 0 && x >= 0 && y >= 0 && x + dx <= +w && y + dy <= +h,
      [w, h, x, y, dx, dy].join(" "));
    return { x1: x, y1: y, x2: x + dx, y2: y + dy };
  };
  const words = [];
  for (const [, xs, ys, content] of marks.matchAll(/<text x="([^"]+)" y="([^"]+)" [^>]+>([^<]+)<\/text>/g)) {
    const len = font * sum([...content].map((ch) => {
      if (/[\u4e00-\u9fff◇●　]/.test(ch)) return 1.05;
      if (/[A-Z±+−]/.test(ch)) return 0.83;
      if (ch === " ") return 0.32;
      return 0.65;
    }));
    const box = bounds(+xs - len / 2, +ys - font * 0.97, len, font * 1.27);
    for (const word of words)
      assert.ok(apart(box, word), content + " overlaps " + word.content + " at " + w);
    words.push({ ...box, content, x: +xs, y: +ys });
  }
  const clear = (box) => {
    for (const word of words) assert.ok(apart(box, word), word.content + " obscured at " + w);
  };
  for (const [, x, y, dx, dy] of marks.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g))
    bounds(+x, +y, +dx, +dy);
  for (const [, xs, ys, xe, ye, sw] of marks.matchAll(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)" stroke="[^"]+" stroke-width="([\d.]+)"/g)) {
    const [x, y, X, Y, stroke] = [xs, ys, xe, ye, sw].map(Number);
    clear(bounds(x - stroke / 2, y - stroke / 2, X - x + stroke, Y - y + stroke));
  }
  const dots = [], positions = [];
  for (const [, x, y, r] of marks.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    const box = bounds(+x - r, +y - r, 2 * r, 2 * r);
    clear(box);
    assert.ok(dots.every((other) => apart(other, box)));
    dots.push(box);
    positions.push((x - 19) * 8 / (width - 38) - 4);
    assert.equal(+y, 300);
  }
  const marker = +marks.match(/<path d="M([\d.]+) 270l7 7-7 7-7-7z"/)[1];
  const diamond = bounds(marker - 8.3, 268.7, 16.6, 16.6);
  clear(diamond);
  assert.ok(dots.every((other) => apart(other, diamond)));
  const row = (y) => words.filter((v) => v.y === y).sort((a, b) => a.x - b.x).map((v) => v.content);
  return { positions, marker: (marker - 19) * 8 / (width - 38) - 4, alt, row };
}

test("all minute and schedule combinations expose the paired table and only the attainable final gaps", () => {
  for (const zh of [true, false]) {
    const lab = make(zh), o = lab.options;
    assert.deepEqual([o.min, o.initial, o.max, o.step], [11, 11, 18, 1]);
    assert.ok(o.seconds > 0);
    assert.deepEqual(o.choices.map(([, v]) => v), [0, 1]);
    for (const [mode, [, choice]] of o.choices.entries()) for (let t = 11; t <= 18; t++) {
      const f = experiment(t, choice);
      const u = new URL(frames.url("https://example.org/BASICS/34/", "b34a", t, mode));
      assert.deepEqual(frames.read(u.search, "b34a", o), { x: t, mode });
      for (const w of [235, 242, 263, 280, 285, 300, 320, 371, 372, 376, 500, 680, 960]) {
        const html = lab.draw(t, choice, w);
        assert.doesNotMatch(html, /NaN|Infinity|undefined|#[a-f0-9]{6}/i);
        if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
        const { alt, row, marker, positions } = geometry(html, w);
        close(marker, f.d);
        assert.equal(positions.length, f.possible.length);
        positions.forEach((x, i) => close(x, f.possible[i]));
        assert.ok(alt.includes(f.possible.map(sign).join(", ")));
        assert.ok(html.split('class="step-note">')[1].startsWith(
          (zh ? "可能的最终差 " : "Possible final gaps ") + f.possible.map(sign).join(", ") + "<br>",
        ));
        assert.equal((html.match(/height="26"/g) || []).length, t === 11 ? 0 : 1);
        if (t > 11) {
          const y = 36 + 28 * f.rows.findIndex((item) => item.arrival === t);
          assert.ok(html.includes('<rect x="4" y="' + y + '" width="' + (w - 8) + '" height="26"'));
        }
        assert.equal((html.match(/height="22"/g) || []).length, 8);
        assert.deepEqual(row(325), ["−4", "−3", "−2", "−1", "0", "+1", "+2", "+3", "+4"]);
        f.rows.forEach(({ id, score, p8, p6, arrival, y, delta }, i) => {
          const values = [id, score, p8, p6, arrival, y ?? "?", delta === null ? "±1" : sign(delta)].map(String);
          assert.deepEqual(row(54 + 28 * i), values);
          assert.ok(alt.includes(values.join(" ")));
        });
        const readings = [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);
        const fraction = (v) => f.n ? v + "/" + f.n : "—";
        assert.deepEqual(readings, [fraction(f.right8), fraction(f.right6), sign(f.d), String(f.r)]);
      }
    }
  }
});

test("paired lesson links, quiz answers, formulas and the comparison guide reproduce the same states", () => {
  const { b34a: g } = require("../guides/systems.json");
  assert.deepEqual(g.frames.map((v) => v.slice(0, 2)), [[14, 0], [15, 0]]);
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/BASICS/34." + lang + ".md"), "utf8");
    const part = md.split("{ #late-labels }")[1].split(/\n## /)[0];
    assert.match(part, /data-ai-demo="b34a" data-autoplay="true"/);
    assert.doesNotMatch(part, /\x60\x60\x60python/);
    assert.equal((part.match(/data-correct="true"/g) || []).length, 1);
    assert.equal((part.match(/data-why="[^"]+"/g) || []).length, 3);
    assert.match(part, /data-correct="true"[^>]+>2<\/button>/);
    assert.match(part, /<output aria-live="polite"><\/output>/);
    const o = make(lang === "zh").options;
    const links = [...part.matchAll(/\]\((\?lab=b34a[^)]+)\)/g)].map((match) => {
      const u = new URL(match[1], "https://example.org/BASICS/34/");
      assert.equal(u.hash, "#figure-b34a");
      const { x, mode } = frames.read(u.search, "b34a", o);
      return [x, mode];
    });
    assert.deepEqual(links, [[11, 0], [12, 0], [14, 0], [15, 0], [18, 0], [14, 1], [18, 1]]);
    for (const [x, mode, cn, en, left, right] of g.frames) {
      assert.ok(cn.length <= 14 && en.length <= 30 && left.length <= 14 && right.length <= 30);
      const actual = (lang === "zh" ? left : right).match(/[+−]?\d+/g);
      assert.deepEqual(actual, experiment(x, o.choices[mode][1]).possible.map(sign));
    }
    const math = part.match(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$/g);
    const headings = part.match(/^### /gm);
    if (previous) assert.deepEqual({ math, headings }, previous);
    previous = { math, headings };
  }
});
