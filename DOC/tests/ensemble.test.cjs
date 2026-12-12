"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const labs = require("../docs/javascripts/classical.js");
const { frames } = require("../docs/javascripts/models.js");
const make = (zh) => labs({ tr: (cn, en) => (zh ? cn : en), fmt: String }).b15a;
const { experiment } = make(false);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + " vs " + b);
const asNumber = (s) => {
  const [p, q = 1] = String(s).replace("−", "-").split("/");
  return p / q;
};

// Generate predictions without using the diagram's bit masks or counts.
const independent = [3, 5].flatMap((a) =>
  [3, 5].flatMap((b) => [3, 5].flatMap((c) => [3, 5].map((d) => [a, b, c, d]))),
);
const shared = [
  [3, 3, 3, 3],
  [5, 5, 5, 5],
];
const balanced = ["3355", "3535", "3553", "5335", "5353", "5533"].map((x) => Array.from(x, Number));
const half = independent.concat(...Array(8).fill(shared));
const biased = independent.map((r) => r.map((v) => v + 1));
const decks = [independent, shared, balanced, half, biased];
const expected = [
  [1, 1 / 2, 1 / 3, 1 / 4],
  [1, 1, 1, 1],
  [1, 1 / 3, 1 / 9, 0],
  [1, 3 / 4, 2 / 3, 5 / 8],
  [2, 3 / 2, 4 / 3, 5 / 4],
];

test("enumerating complete cards and averaging guesses before squaring gives every prefix MSE", () => {
  for (const [mode, deck] of decks.entries()) {
    for (let n = 1; n <= 4; n++) {
      const f = experiment(n, mode);
      const predictions = deck.map((r) => mean(r.slice(0, n)));
      assert.equal(f.total, deck.length);
      assert.equal(f.bins.length, n + 1);
      const all = f.cards.flatMap((c) => Array(c.copies).fill(c.values.join("")));
      assert.deepEqual(all.sort(), deck.map((r) => r.join("")).sort());
      close(f.bias, mean(predictions) - 4);
      close(f.mse, mean(predictions.map((y) => (y - 4) ** 2)));
      close(f.mse, expected[mode][n - 1]);
      close(f.mse, f.numerator / f.denominator);
      for (const b of f.bins) {
        const same = predictions.filter((y) => Math.abs(y - b.votes / n) < 1e-10);
        assert.equal(same.length, b.count);
        close(b.loss / n ** 2, (b.votes / n - 4) ** 2);
        assert.equal(b.diff, b.votes - 4 * n);
      }
    }
  }
  assert.deepEqual(
    experiment(4, 0).bins.map((b) => b.count),
    [1, 4, 6, 4, 1],
  );
  assert.deepEqual(
    experiment(4, 1).bins.map((b) => b.count),
    [1, 0, 0, 0, 1],
  );
  assert.deepEqual(
    experiment(2, 2).bins.map((b) => b.count),
    [1, 4, 1],
  );
  assert.deepEqual(
    experiment(4, 3).bins.map((b) => b.count),
    [9, 4, 6, 4, 9],
  );
});

test("all six pairs have the claimed centered correlations, including the biased deck", () => {
  for (const [mode, deck] of decks.entries()) {
    for (let n = 1; n <= 4; n++) {
      const f = experiment(n, mode);
      close(f.rho, [0, 1, -1 / 3, 1 / 2, 0][mode]);
      close(f.bias, mode === 4 ? 1 : 0);
      for (let i = 0; i < 4; i++) {
        const e = deck.map((r) => r[i] - 4),
          b = mean(e);
        close(b, f.bias);
        close(mean(e.map((x) => (x - b) ** 2)), 1);
        for (let j = i + 1; j < 4; j++) {
          const other = deck.map((r) => r[j] - 4),
            m = mean(other);
          const cov = mean(e.map((x, k) => (x - b) * (other[k] - m)));
          close(cov, f.rho);
          close(mean(e.map((x, k) => x * other[k])), f.rho + f.bias ** 2);
        }
      }
      close(f.mse, f.bias ** 2 + f.rho + (1 - f.rho) / n);
    }
  }
  assert.ok(
    1 + 4 * experiment(4, 2).rho < 0,
    "a fifth identical correlation would violate nonnegative variance",
  );
});

test("the concrete counterexamples distinguish cancellation, single trials, weak trees and shared errors", () => {
  const mse = (deck) => mean(deck.map((row) => (mean(row) - 4) ** 2));
  close(mse([[3, 5]]), 0);
  close(mse([[3, 5, 5]]), 1 / 9);
  close(mse(independent.map((r) => r.map((v) => (v === 3 ? 2 : 6)))), 1);
  close(mse(independent.concat(...Array(24).fill(shared))), 13 / 16);
  for (const n of [1, 4, 100, 1024]) close(mse([Array(n).fill(3), Array(n).fill(5)]), 1);
  assert.ok(mse(half) < 1);
  assert.notEqual((1.5 + 2.5) / 2, 1.5 + 0.5 * 2.5);
});

function geometry(panel) {
  const font = +panel.match(/font-size:([\d.]+)px/)[1];
  assert.ok((font * 235) / 300 >= 12);
  const words = [];
  for (const [, xs, ys, anchor, s] of panel.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g,
  )) {
    const x = +xs,
      y = +ys;
    const width =
      sum([...s].map((c) => (/[\u4e00-\u9fff]/.test(c) ? 1.05 : /[A-Z×]/.test(c) ? 0.84 : 0.66))) * font;
    const left = x - width * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0),
      right = left + width;
    assert.ok(left >= 0 && right <= 300 && y >= font * 0.92 && y + font * 0.3 <= 254, s);
    for (const w of words)
      assert.ok(Math.abs(y - w.y) > font * 1.08 || left >= w.right || right <= w.left, s + " overlaps " + w.s);
    words.push({ x, y, left, right, s });
  }
  for (const [, xs, ys, ws, hs] of panel.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g,
  )) {
    const x = +xs,
      y = +ys,
      w = +ws,
      h = +hs;
    assert.ok(x >= 0 && y >= 0 && w >= 0 && h >= 0 && x + w <= 300 && y + h <= 254);
    if (h === 16)
      for (const word of words)
        assert.ok(
          word.y + font * 0.3 < y || word.y - font * 0.92 > y + h || word.right <= x || word.left >= x + w,
        );
  }
  for (const [, x, y, X, Y] of panel.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    assert.ok(+x >= 0 && +X <= 300 && +y >= 0 && +Y <= 254);
  }
  return (x, y) => words.find((w) => w.x === x && w.y === y)?.s;
}

test("all 40 bilingual frames expose exact cards, active prefixes, histogram, individual losses and totals", () => {
  for (const zh of [false, true]) {
    const lab = make(zh);
    assert.deepEqual([lab.options.min, lab.options.max, lab.options.step, lab.options.initial], [1, 4, 1, 1]);
    assert.ok(lab.options.seconds > 0);
    assert.equal(lab.options.choices.length, 5);
    for (const [mode, [, v]] of lab.options.choices.entries()) {
      for (let n = 1; n <= 4; n++) {
        const f = experiment(n, v);
        const url = new URL(frames.url("https://example.org/BASICS/15/", "b15a", n, mode));
        assert.deepEqual(frames.read(url.search, "b15a", lab.options), { x: n, mode });
        for (const width of [265, 320, 680]) {
          const html = lab.draw(n, v, width);
          assert.doesNotMatch(html, /NaN|undefined|Infinity/);
          if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
          const charts = [
            ...html.matchAll(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 300 254">([\s\S]*?)<\/svg>/g),
          ];
          assert.equal(charts.length, 2);
          const at = geometry(charts[0][2]),
            right = geometry(charts[1][2]);
          assert.equal((charts[0][2].match(/height="21"/g) || []).length, n * 16);
          f.cards.forEach((c, i) => {
            const x = i < 8 ? 0 : 150,
              y = 43 + (i % 8) * 27;
            assert.equal(at(x + 126, y), "×" + c.copies);
            c.values.forEach((val, j) => assert.equal(at(x + 18 + j * 25, y), String(val)));
            if (c.copies) assert.ok(charts[0][1].includes(c.values.join(" ") + " ×" + c.copies));
          });
          const bars = [...charts[1][2].matchAll(/<rect x="33" y="([^"]+)" width="([^"]+)" height="16"/g)];
          assert.equal(bars.length, 2 * (n + 1));
          f.bins.forEach((b, k) => {
            const y = 48 + k * 30;
            close(+bars[2 * k + 1][1], y - 13);
            close(+bars[2 * k + 1][2] / 75, b.count / f.total);
            assert.equal(right(14, y), String(k));
            assert.equal(right(143, y), b.count + "/" + f.total);
            if (!b.count) {
              assert.equal(right(208, y), "—");
              assert.equal(right(270, y), "—");
            } else {
              close(asNumber(right(208, y)), b.votes / n);
              close(asNumber(right(270, y)), b.loss / (n * n));
            }
          });
          expected[mode].forEach((val, i) => close(asNumber(right(72 + 62 * i, 236)), val));
          const readings = [...html.matchAll(/<b>(.*?)<\/b>/g)].map((m) => asNumber(m[1]));
          assert.equal(readings.length, 3);
          [f.rho, f.bias, f.mse].forEach((val, i) => close(readings[i], val));
          const [, k, p, e2, vv] = html.match(/K = (\d+)<br>([0-9/]+) × ([0-9/]+) = ([0-9/]+)/);
          const bin = f.bins[+k];
          assert.equal(bin.count, Math.max(...f.bins.map((b) => b.count)));
          close(asNumber(p), bin.count / f.total);
          close(asNumber(e2), bin.loss / n ** 2);
          close(asNumber(vv), asNumber(p) * asNumber(e2));
        }
      }
    }
  }
});

test("bookmarked examples, quizzes, displayed math and both Python blocks match across languages", () => {
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/BASICS/15." + lang + ".md"), "utf8");
    assert.match(md, /data-ai-demo="b15a" data-autoplay="true"/);
    const lab = make(lang === "zh");
    const links = [...md.matchAll(/\]\((\?lab=b15a[^)]+)\)/g)].map((m) => {
      const url = new URL(m[1], "https://example.org/BASICS/15/");
      assert.equal(url.hash, "#figure-b15a");
      const { x, mode } = frames.read(url.search, "b15a", lab.options);
      return [x, mode];
    });
    assert.deepEqual(links, [
      [2, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [2, 2],
      [4, 3],
      [4, 4],
    ]);
    const python = md
      .split("\x60\x60\x60python")
      .slice(1)
      .map((p) => p.split("\x60\x60\x60")[0]);
    const math = [...md.matchAll(/\$\$([\s\S]+?)\$\$/g)].map((m) => m[1]);
    const headings = md
      .split("\x60\x60\x60")
      .filter((_, i) => i % 2 === 0)
      .flatMap((p) => [...p.matchAll(/^(#+) /gm)].map((m) => m[1]));
    assert.equal((md.match(/data-correct="true"/g) || []).length, 2);
    assert.equal((md.match(/<output aria-live="polite">/g) || []).length, 2);
    assert.equal(python.length, 2);
    if (previous) assert.deepEqual({ python, math, headings }, previous);
    previous = { python, math, headings };
  }
});
