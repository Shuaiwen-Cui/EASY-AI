const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const systemsLabs = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");
const guide = require("../guides/systems.json").b33a;
const fmt = (x, d = 3) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace("-", "−");
const lab = (zh) => systemsLabs({ tr: (cn, en) => (zh ? cn : en), fmt }).b33a;
function render(k, mode, w = 242, zh = false) {
  const { draw, options } = lab(zh);
  return draw(k, options.choices[mode][1], w);
}
const num = (str) => Number(str.replace("−", "-"));
const labels = (html) =>
  [...html.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" [^>]*>([^<]+)<\/text>/g)].map(
    ([, x, y, anchor, text]) => ({ x: +x, y: +y, anchor, text })
  );
const outputs = (html) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => num(m[1]));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " != " + b);

// Enumerate the equally likely outcomes independently in hundredths of a point.
// The behavior ticket changes the sampled action. All old estimates remain 2.
const decks = ["LRLLLLLLLL", "LLLLLLLLLL", "LRLRLRLRLR"];
const expected = [
  [3.2, 3.88, 2.94],
  [4, 4.6, 3.3],
  [0, 1, 1.5],
];
const high = [4, 4.6, 3.3],
  low = [-4, -2.6, -0.3];
function mean(deck, k) {
  return [...deck.slice(0, k)].reduce((n, a) => n + (a === "L" ? 330 : -30), 0) / (100 * k);
}

test("each ticket recomputes the same transition. Moving from L to R changes only the SARSA update", () => {
  const opt = lab(false).options;
  assert.deepEqual([opt.min, opt.max, opt.initial, opt.step], [1, 10, 1, 1]);
  assert.deepEqual(
    Array.from(opt.choices, (c) => c[1]),
    [0.2, 0, 1]
  );
  assert.ok(opt.seconds > 0);
  for (const zh of [false, true])
    for (const [mode, deck] of decks.entries()) {
      for (const k of [2, 1, 2, 10, 7, 3, 5, 4, 8, 6, 9, 10]) {
        for (const w of [242, 539, 540, 960]) {
          const html = render(k, mode, w, zh);
          const lines = labels(html),
            block = w < 540 ? w : Math.floor(w / 2) - 8;
          const action = deck[k - 1],
            row = action === "L" ? high : low;
          assert.equal(
            lines
              .filter((p) => p.y === 65 && p.x < block)
              .map((p) => p.text)
              .join(""),
            deck
          );
          assert.equal((html.match(/<circle [^>]*r="3\.2"/g) || []).length, [2, 0, 10][mode]);
          assert.ok(html.includes("→ " + action));
          const data = [high, row, expected[mode]];
          assert.deepEqual(
            outputs(html),
            data.map((r) => r[2])
          );
          for (const [i, reference] of data.entries()) {
            const y = (w < 540 ? 120 : 0) + 47 + i * 60;
            const actual = lines
              .filter((p) => p.y === y && p.x >= (w < 540 ? 0 : w - block))
              .slice(1)
              .map((p) => num(p.text));
            assert.deepEqual(actual, reference);
            close(actual[1], 1 + 0.9 * actual[0]);
            close(actual[2], (2 + actual[1]) / 2);
          }
        }
      }
    }
});

test("prefix bars enumerate tickets. The full mean equals Expected SARSA, not ten sequential updates", () => {
  for (const [m, deck] of decks.entries()) {
    const full = mean(deck, 10);
    close(full, expected[m][2]);
    let repeated = 2;
    for (const a of deck) repeated = (repeated + (a === "L" ? 4.6 : -2.6)) / 2;
    assert.notEqual(repeated, full);
    for (let k = 1; k <= 10; k++) {
      const html = render(k, m);
      const bars = Array.from(
        html.matchAll(/<rect [^>]*height="([^"]+)" [^>]*fill="var\(--a-teal\)"/g),
        (p) => Number(p[1])
      );
      assert.equal(bars.length, k);
      bars.forEach((h, i) => close(h / 16, mean(deck, i + 1)));
      const summary = labels(html).find((t) => t.text.startsWith("First ")).text;
      close(num(summary.split(" ").pop()), Math.round(mean(deck, k) * 100) / 100);
      const dashed = html.match(/<path d="M6 ([\d.]+)L236 [\d.]+" [^>]*stroke-dasharray=/);
      close((449 - Number(dashed[1])) / 16, full);
    }
  }
  close(mean(decks[0], 2), 1.5);
  close(mean(decks[0], 10), 2.94);
  // Returns, not the partially updated Q estimates, decide between routes.
  const fork = (e) => (1 - e / 2) * 4.6 + (e / 2) * -2.6;
  close(fork(1 / 6), 4);
  close(fork(0.2), 3.88);
  assert.ok(fork(0) > 4 && fork(0.2) < 4);
});

function geometry(html, w) {
  const svg = html.split("</svg>")[0];
  assert.doesNotMatch(html, /NaN|undefined|Infinity|width="-|height="-/);
  assert.match(svg, /role="img" aria-label="[^"]{80,}"/);
  assert.match(svg, /<g style="font-size:13px">/);
  const [, width, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  const wide = w >= 540,
    block = wide ? Math.floor(w / 2) - 8 : w;
  assert.deepEqual([width, h], [w, wide ? 238 : 478]);
  const inside = (x, y) => assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, "outside " + [x, y, w, h]);
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const circles = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((m) =>
    m.slice(1).map(Number)
  );
  for (const [i, [x, y, r]] of circles.entries()) {
    inside(x - r, y - r);
    inside(x + r, y + r);
    for (const [a, b, d] of circles.slice(0, i))
      assert.ok(Math.hypot(x - a, y - b) > r + d, "marker overlap");
  }
  const marks = circles.filter((c) => c[2] > 4),
    targets = circles.filter((c) => c[2] === 4);
  assert.equal(marks.length, 3);
  assert.equal(targets.length, 3);
  const axis = (v) => w - block + 15 + ((v + 3) / 8) * (block - 30);
  const q = outputs(html);
  for (let i = 0; i < 3; i++) {
    close(marks[i][0], axis(q[i]));
    close(marks[i][0], (axis(2) + targets[i][0]) / 2);
    assert.equal(marks[i][1], targets[i][1]);
  }
  const boxes = [];
  for (const { x, y, anchor, text } of labels(svg)) {
    const width = Array.from(text).reduce(
      (n, c) =>
        n + (/[\u3400-\u9fff→]/u.test(c) ? 14 : /[ .il·]/.test(c) ? 4.5 : /[mMwW′]/.test(c) ? 12 : 8.5),
      0
    );
    const start = x - width * { start: 0, middle: 0.5, end: 1 }[anchor],
      end = start + width;
    inside(start, y - 12);
    inside(end, y + 4);
    for (const b of boxes)
      if (Math.abs(y - b.y) < 16)
        assert.ok(end <= b.start || start >= b.end, "collision " + [w, text, b.text]);
    boxes.push({ start, end, y, text });
  }
  assert.ok(boxes.length >= 50);
}
test("both languages keep each label and marker inside its chart, with a half step on a common scale", () => {
  for (const zh of [true, false])
    for (let m = 0; m < 3; m++)
      for (let k = 1; k <= 10; k++) {
        for (const w of [242, 250, 263, 280, 300, 320, 375, 420, 525, 539, 540, 541, 580, 640, 701, 960])
          geometry(render(k, m, w, zh), w);
      }
});

test("both guide links freeze the intended exploration draw and both lessons pose the same problem", () => {
  assert.deepEqual(
    guide.frames.map((f) => f.slice(0, 2)),
    [
      [1, 0],
      [2, 0],
    ]
  );
  const parts = ["zh", "en"].map((lang) => {
    const page = readFileSync(join(__dirname, "../docs/BASICS/33." + lang + ".md"), "utf8").replace(
      /\r/g,
      ""
    );
    const start = page.match(/^## .*?\{ #next-action \}$/m);
    assert.ok(start);
    const chunk = page.slice(start.index).split("\n## ")[0];
    assert.equal((chunk.match(/data-ai-demo="b33a" data-autoplay="true"/g) || []).length, 1);
    assert.match(chunk, /vanseijenadprl09\.pdf/);
    assert.match(chunk, /<output aria-live="polite"><\/output>/);
    assert.equal((chunk.match(/data-why=/g) || []).length, 3);
    assert.equal((chunk.match(/data-correct="true"/g) || []).length, 1);
    assert.doesNotMatch(chunk, /\x60{3}python/);
    const zh = lang === "zh";
    for (const [x, mode, , , cn, en] of guide.frames) {
      const link = new URL(frames.url("https://example.test/BASICS/33/", "b33a", x, mode));
      assert.deepEqual(frames.read(link.search, "b33a", lab(zh).options), { x, mode });
      const summary = zh ? cn : en,
        actual = outputs(render(x, mode, 263, zh));
      assert.ok(summary.includes(String(actual[1]).replace("-", "−")));
    }
    return [chunk.match(/^#{2,3} /gm), chunk.match(/\$\$?[^$]+\$\$?/g)];
  });
  assert.deepEqual(...parts);
});
