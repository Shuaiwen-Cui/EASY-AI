"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const labs = require("../docs/javascripts/classical.js");
const { frames } = require("../docs/javascripts/models.js");
const fmt = (n, places = 3) => n.toFixed(places);
const make = (zh) => labs({ tr: (a, b) => (zh ? a : b), fmt }).b16a;
const { experiment } = make(false);
const sum = (a) => a.reduce((s, n) => s + n, 0);
const close = (a, b, eps = 1e-10) => assert.ok(Math.abs(a - b) < eps, a + " vs " + b);
const distance = ([x, y], [u, v]) => (x - u) ** 2 + (y - v) ** 2;
const key = (labels) => ["ABCD", "ABCD"].map((text, j) =>
  [...text].filter((_, i) => labels[i] === j).join(""),
).sort().join("/");

// Independent of the drawn means. For a group of n points, SSE about its
// mean equals the sum over all unordered squared pair distances divided by n.
function pairCost(points) {
  return sum(points.map((p, i) => sum(points.slice(i + 1).map((q) => distance(p, q))))) / points.length;
}
function enumerate(data) {
  const costs = new Map();
  for (let mask = 1; mask < 15; mask++) {
    const side = data.map((_, i) => (mask >> i) & 1);
    const parts = [0, 1].map((j) => data.filter((_, i) => side[i] === j));
    const value = sum(parts.map(pairCost));
    if (costs.has(key(side))) close(costs.get(key(side)), value);
    costs.set(key(side), value);
  }
  return costs;
}
const rectangle = (t, mode) => {
  if (mode === 2) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const top = mode === 1 ? 2 : 2 * t;
  return [[0, 0], [0, top], [6, 0], [6, top]];
};

test("all 14 labeled partitions reduce to the seven rows with their exact two-axis costs", () => {
  for (const mode of [0, 1, 2]) for (let t = 1; t <= 5; t++) {
    const f = experiment(t, mode);
    assert.deepEqual(f.raw, rectangle(t, 0));
    assert.deepEqual(f.data, rectangle(t, mode));
    const exhaustive = enumerate(f.data);
    assert.equal(exhaustive.size, 7);
    assert.equal(new Set(f.rows.map((r) => key(r.side))).size, 7);
    const w2 = mode === 2 ? 4 : 36;
    const h2 = mode === 0 ? 4 * t * t : 4;
    close(f.w ** 2, w2);
    close(f.h ** 2, h2);
    for (const [i, row] of f.rows.entries()) {
      assert.equal(row.id, ["AB/CD", "AC/BD", "AD/BC", "A/BCD", "B/ACD", "C/ABD", "D/ABC"][i]);
      assert.equal(row.id.split("/").sort().join("/"), key(row.side));
      close(row.sse, exhaustive.get(key(row.side)));
      close(row.sse, [h2, w2, h2 + w2][i] ?? (2 / 3) * (h2 + w2));
      for (const [j, c] of row.centers.entries()) {
        const pts = f.data.filter((_, k) => row.side[k] === j);
        close(pairCost(pts), sum(pts.map((p) => distance(p, c))));
      }
      row.costs.forEach((v, k) => close(v, distance(f.data[k], row.centers[row.side[k]])));
    }
    close(f.lowest, Math.min(...exhaustive.values()));
    assert.deepEqual(f.winners.map((v) => v.id),
      h2 < w2 ? ["AB/CD"] : h2 > w2 ? ["AC/BD"] : ["AB/CD", "AC/BD"]);
  }
  close(experiment(1, 0).rows[3].sse, 80 / 3);
  close(experiment(4, 0).rows[3].sse, 200 / 3);
  close(experiment(5, 0).rows[3].sse, 272 / 3);
  close(experiment(4, 2).rows[3].sse, 16 / 3);
});

test("the cost ordering flips although both axis-aligned assignments remain strict fixed points", () => {
  for (let t = 1; t <= 5; t++) {
    const f = experiment(t, 0);
    for (const row of f.rows.slice(0, 2)) {
      for (const [i, point] of f.data.entries()) {
        const own = row.side[i];
        assert.ok(distance(point, row.centers[own]) < distance(point, row.centers[1 - own]));
      }
    }
    const diagonal = f.rows[2];
    assert.deepEqual(diagonal.centers[0], diagonal.centers[1]);
  }
  const f = experiment(4, 0);
  assert.deepEqual(f.rows[0].centers, [[0, 4], [6, 4]]);
  assert.deepEqual(f.rows[0].costs, [16, 16, 16, 16]);
  assert.equal(distance(f.data[0], f.rows[0].centers[1]), 52);
  assert.equal(f.rows[0].sse, 64);
  assert.equal(f.lowest, 36);
  const source = rectangle(1, 0);
  const original = enumerate(source);
  const rescaled = enumerate(source.map(([x, y]) => [4 * x, 4 * y]));
  for (const [split, value] of rescaled) close(value, 16 * original.get(split));
  assert.equal(Math.min(...rescaled.values()), 64);
  for (const mode of [1, 2]) for (const t of [2, 3, 4, 5]) {
    const ref = experiment(1, mode), scaled = experiment(t, mode);
    assert.deepEqual(ref.rows, scaled.rows);
    assert.deepEqual(ref.data, scaled.data);
  }
});

const numbers = (s, re) => [...s.matchAll(re)].map((m) => m.slice(1).map(Number));
const apart = (a, b) => a.x1 >= b.x2 || a.x2 <= b.x1 || a.y1 >= b.y2 || a.y2 <= b.y1;
function geometry(svg) {
  const font = +svg.match(/font-size:([\d.]+)px/)[1];
  assert.ok((font * (242 - 18)) / 300 >= 12, "minimum text size with flex padding");
  const bounds = (x, y, w, h) => {
    assert.ok(x >= 0 && y >= 0 && w >= 0 && h >= 0 && x + w <= 300 && y + h <= 272, [x, y, w, h].join());
    return { x1: x, y1: y, x2: x + w, y2: y + h };
  };
  const words = [], symbols = [];
  for (const [, xs, ys, anchor, s] of svg.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g)) {
    const w = font * sum([...s].map((c) => /[A-Zw]/.test(c) ? 0.86 : c === "/" ? 0.49 : 0.69));
    const left = +xs - w * (anchor === "end" ? 1 : 0.5);
    const rect = bounds(left, +ys - 0.95 * font, w, 1.25 * font);
    assert.ok(words.every((prev) => apart(prev, rect)), "text collision " + s);
    words.push({ ...rect, x: +xs, y: +ys, s });
  }
  const clear = (rect) => {
    for (const word of words) assert.ok(apart(rect, word), "drawing covers " + word.s);
  };
  const symbol = (rect) => {
    clear(rect);
    assert.ok(symbols.every((prev) => apart(prev, rect)), "point touches another point or center");
    symbols.push(rect);
  };
  for (const [x, y, w, h] of numbers(svg, /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)) {
    const rect = bounds(x, y, w, h);
    if (h === 11) symbol(rect);
    else if (h !== 29) clear(rect); // Only the tinted row background sits behind text.
  }
  for (const [x, y, r] of numbers(svg, /<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g))
    symbol(bounds(x - r - 0.75, y - r - 0.75, 2 * r + 1.5, 2 * r + 1.5));
  for (const [x, y, X, Y, w] of numbers(svg, /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="[^"]+" stroke-width="([^"]+)"/g))
    clear(bounds(Math.min(x, X) - w / 2, Math.min(y, Y) - w / 2, Math.abs(X - x) + w, Math.abs(Y - y) + w));
  return (x, y) => words.find((word) => word.x === x && word.y === y)?.s;
}
const numeric = (s) => {
  const [n, d = 1] = s.split("/").map(Number);
  return n / d;
};
test("every bilingual frame has readable unit rulers, exact lengths, centers and all minima at 242–960px", () => {
  for (const zh of [true, false]) {
    const lab = make(zh), o = lab.options;
    assert.deepEqual([o.min, o.initial, o.max, o.step], [1, 1, 5, 1]);
    assert.ok(o.seconds > 0);
    assert.deepEqual(o.choices.map(([, v]) => v), [0, 1, 2]);
    for (const [mode, [, value]] of o.choices.entries()) for (let t = 1; t <= 5; t++) {
      const f = experiment(t, value);
      const link = new URL(frames.url("https://example.org/BASICS/16/", "b16a", t, mode));
      assert.deepEqual(frames.read(link.search, "b16a", o), { x: t, mode });
      const html = lab.draw(t, value, 242);
      assert.doesNotMatch(html, /undefined|NaN|Infinity|#[a-f0-9]{6}/i);
      if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
      for (const width of [265, 320, 503, 516, 520, 540, 680, 960])
        assert.equal(lab.draw(t, value, width), html, "fixed viewBox geometry");
      const panels = [...html.matchAll(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 300 272">([\s\S]*?)<\/svg>/g)];
      assert.equal(panels.length, 2);
      const [, title, graph] = panels[0], [, alt, chart] = panels[1];
      const at = geometry(graph), bar = geometry(chart);
      const best = f.winners[0], unit = 120 / f.w;
      const X = (x) => 107 + unit * (x - f.data[0][0]);
      const Y = (y) => 116 - unit * (y - (f.data[0][1] + f.h / 2));
      assert.ok(title.includes(best.id));
      assert.equal(at(51, 122), "h=" + f.h);
      assert.equal(at(167, 263), "w=" + f.w);
      assert.equal((graph.match(/stroke-dasharray/g) || []).length, 1);
      assert.ok(graph.includes(best.id === "AB/CD" ? 'x1="167" y1="' + (116 - unit * f.h / 2 - 10) : 'x1="96" y1="116"'));
      for (const [i, [x, y]] of f.data.entries()) {
        const u = X(x), v = Y(y);
        assert.equal(at(u + (i < 2 ? -22 : 22), v + 5), "ABCD"[i]);
        const shape = best.side[i] === 0 ? '<circle cx="' + u + '" cy="' + v + '" r="6.5"' :
          '<rect x="' + (u - 5.5) + '" y="' + (v - 5.5) + '" width="11"';
        assert.ok(graph.includes(shape));
      }
      for (const [x, y] of best.centers)
        assert.ok(graph.includes('<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="8"'));
      const bars = [...chart.matchAll(/<rect x="84" y="([^"]+)" width="([^"]+)" height="14" fill="var\(--a-(tan|line)\)"/g)];
      assert.equal(bars.length, 7);
      assert.equal((chart.match(/height="29"/g) || []).length, f.winners.length);
      const limit = mode === 2 ? 8 : 136;
      assert.equal(bar(220, 263), String(limit));
      for (const [i, row] of f.rows.entries()) {
        const [, y, width, color] = bars[i];
        assert.equal(+y, 15 + i * 33);
        close((+width / 136) * limit, row.sse);
        assert.equal(color === "tan", f.winners.includes(row));
        assert.equal(bar(42, 27 + i * 33), row.id);
        const cost = bar(295, 27 + i * 33);
        close(numeric(cost), row.sse);
        assert.ok(alt.includes(row.id + " " + cost));
      }
      assert.deepEqual([...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => Number(m[1])), [2 * t, f.h, f.lowest]);
    }
  }
});

test("five bookmarks and both guide frames open the promised settings and costs in each language", () => {
  const { b16a: guide } = require("../guides/classical.json");
  assert.deepEqual(guide.frames.map(([x, m]) => [x, m]), [[1, 0], [4, 0]]);
  let previous;
  for (const lang of ["zh", "en"]) {
    const lab = make(lang === "zh");
    const page = readFileSync(path.join(__dirname, "../docs/BASICS/16." + lang + ".md"), "utf8");
    const section = page.split("{ #units }")[1].split(/\n## /)[0];
    assert.match(section, /data-ai-demo="b16a" data-autoplay="true"/);
    assert.equal((section.match(/data-correct="true"/g) || []).length, 1);
    assert.equal((section.match(/data-why="[^"]+"/g) || []).length, 3);
    assert.match(section, /<output aria-live="polite"><\/output>/);
    assert.doesNotMatch(section, /\x60\x60\x60python/);
    const links = [...section.matchAll(/\]\((\?lab=b16a[^)]+)\)/g)].map((match) => {
      const u = new URL(match[1], "https://example.org/BASICS/16/");
      assert.equal(u.hash, "#figure-b16a");
      const { x, mode } = frames.read(u.search, "b16a", lab.options);
      return [x, mode];
    });
    assert.deepEqual(links, [[1, 0], [3, 0], [4, 0], [4, 1], [4, 2]]);
    for (const [x, mode, cn, en, left, right] of guide.frames) {
      assert.ok(cn.length <= 14 && en.length <= 30 && left.length <= 14 && right.length <= 30);
      const html = lab.draw(x, lab.options.choices[mode][1], 263);
      const [a, b] = (lang === "zh" ? left : right).match(/\d+/g);
      assert.ok(html.includes("AB/CD " + a + ", AC/BD " + b + ","));
    }
    const math = section.match(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$/g);
    const headings = section.match(/^### /gm);
    if (previous) assert.deepEqual({ math, headings }, previous);
    previous = { math, headings };
  }
});
