"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const systemsLabs = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");
const diagrams = [(cn) => cn, (_cn, en) => en].map((tr) => systemsLabs({ tr, fmt: String }).b36a);
function labels(html) {
  return [...html.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)"[^>]*>([^<]+)<\/text>/g)].map(
    ([, x, y, anchor, text]) => ({ x: +x, y: +y, anchor, text })
  );
}
const at = (labels, y) => labels.filter((l) => l.y === y).map((l) => l.text);
function rects(html) {
  return [...html.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(
    ([, x, y, w, h]) => ({ x: +x, y: +y, w: +w, h: +h })
  );
}

const cases = [
  {
    mode: "pairs",
    size: 2,
    scores: "000000111111",
    counts: [1, 0, 9, 0, 9, 0, 1],
    gap: 6,
    tail: "2/20",
    p: "10%",
  },
  {
    mode: "solo",
    size: 1,
    scores: "000000111111",
    counts: [1, 36, 225, 400, 225, 36, 1],
    gap: 6,
    tail: "2/924",
    p: "≈0.216%",
  },
  {
    mode: "mixed",
    size: 2,
    scores: "000001011111",
    counts: [0, 2, 4, 8, 4, 2, 0],
    gap: 4,
    tail: "4/20",
    p: "20%",
  },
];

test("b36a restores every assignment preview including the impossible bins", () => {
  for (const { draw, options: o } of diagrams) {
    assert.deepEqual([o.min, o.max, o.step, o.initial], [0, 6, 1, 6]);
    assert.ok(o.seconds > 0);
    assert.deepEqual(
      o.choices.map((c) => c[1]),
      cases.map((c) => c.mode)
    );
    for (const [mode, c] of cases.entries())
      for (let x = 0; x <= 6; x++) {
        const url = new URL(frames.url("https://example.org/BASICS/36/", "b36a", x, mode));
        assert.equal(url.hash, "#figure-b36a");
        const saved = frames.read(url.search, "b36a", o);
        assert.deepEqual(saved, { x, mode });
        const preview = draw(saved.x, o.choices[saved.mode][1], 265);
        draw(6, "mixed", 265);
        assert.equal(draw(x, c.mode, 265), preview);
      }
  }
});

// Independent check by growing groups one pupil at a time. In dp[n][s],
// n counts pupils and s counts hits, irrespective of the number of records.
function histogram(scores, size) {
  const seats = 6 / size;
  const dp = Array.from({ length: seats + 1 }, () => Array(7).fill(0));
  dp[0][0] = 1;
  for (let i = 0; i < scores.length; i += size) {
    const hits = scores
      .slice(i, i + size)
      .split("")
      .reduce((s, n) => s + Number(n), 0);
    for (let n = seats; n >= 1; n--) for (let s = hits; s <= 6; s++) dp[n][s] += dp[n - 1][s - hits];
  }
  return dp[seats];
}
test("whole-pupil counts and both inclusive tails agree with an independent recurrence", () => {
  for (const c of cases) {
    const counts = histogram(c.scores, c.size);
    assert.deepEqual(counts, c.counts);
    const total = counts.reduce((a, b) => a + b, 0);
    const tail = counts.reduce((s, n, i) => s + (Math.abs(i - (6 - i)) >= c.gap ? n : 0), 0);
    assert.equal(tail + "/" + total, c.tail);
    assert.ok(Math.abs(parseFloat(c.p.replace("≈", "")) - (100 * tail) / total) < 0.0005);
    for (const { draw } of diagrams)
      for (let k = 0; k <= 6; k++) {
        const html = draw(k, c.mode, 600);
        assert.deepEqual(
          [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]),
          [String(6 / c.size), String(c.gap), c.tail, c.p]
        );
        assert.ok(html.includes(c.counts.join(", ")));
        const chart = labels(html).filter(({ x, y }) => x > 300 && y >= 46 && y <= 136);
        assert.deepEqual(
          chart.map((l) => Number(l.text)),
          c.counts
        );
        const positive = rects(html).filter((r) => r.x > 300 && Math.abs(r.y + r.h - 146) < 1e-8);
        assert.equal(positive.length, counts.filter(Boolean).length);
        const dots = [...html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="3.5"/g)].map((m) => +m[1]);
        for (const [i, n] of counts.entries()) {
          const label = chart[i],
            bar = positive.find((a) => Math.abs(a.x + a.w / 2 - label.x) < 1e-7);
          assert.equal(Boolean(bar), n > 0);
          if (bar) assert.ok(Math.abs(bar.h / 90 - n / Math.max(...counts)) < 1e-8);
          assert.equal(dots.includes(label.x), n > 0 && Math.abs(2 * i - 6) >= c.gap);
        }
      }
  }
});
test("a demonstration splits a card exactly when the chosen hit count is impossible", () => {
  for (const { draw } of diagrams)
    for (const c of cases)
      for (let k = 0; k <= 6; k++) {
        const html = draw(k, c.mode, 242),
          labs = labels(html);
        const scores = [...at(labs, 68), ...at(labs, 147)].join("");
        const assigned = [...at(labs, 90), ...at(labs, 169)];
        assert.equal(scores, c.scores);
        assert.equal(assigned.length, 12);
        assert.equal(assigned.filter((a) => a === "A").length, 6);
        assert.equal(assigned.filter((a) => a === "B").length, 6);
        assert.equal(
          assigned.reduce((n, a, i) => n + (a === "B" ? +scores[i] : 0), 0),
          k
        );
        let broken = 0;
        for (let j = 0; j < 12; j += c.size) if (new Set(assigned.slice(j, j + c.size)).size > 1) broken++;
        assert.equal(broken, c.counts[k] === 0 ? 2 : 0);
        assert.equal((html.match(/stroke-dasharray="4 2"/g) || []).length, broken);
        assert.equal(rects(html).filter((r) => r.h === 51).length, 12 / c.size);
        assert.equal(at(labs, 205).at(-1), "A " + (6 - k) + "/6 · B " + k + "/6");
        if (
          k ===
          Number(
            c.scores
              .slice(6)
              .split("")
              .reduce((s, n) => s + Number(n), 0)
          )
        )
          assert.equal(assigned.join(""), "AAAAAABBBBBB");
      }
});
test("extra identical answers leave the two-sided probability unchanged", () => {
  const assignmentCount = (m) => {
    const ways = Array(3 * m + 1).fill(0);
    for (let mask = 0; mask < 64; mask++) {
      const selected = [0, 1, 2, 3, 4, 5].filter((i) => mask & (1 << i));
      if (selected.length === 3) ways[m * selected.filter((i) => i >= 3).length]++;
    }
    return ways;
  };
  for (const m of [1, 2, 3, 10]) {
    const a = assignmentCount(m);
    assert.deepEqual(a.filter(Boolean), [1, 9, 9, 1]);
    assert.equal((a[0] + a.at(-1)) / a.reduce((a, b) => a + b), 0.1);
  }
});
// Conservative bounds for 12 px SVG labels, including CJK and minus signs.
function measure(text) {
  return Array.from(text, (c) =>
    /\p{Script=Han}/u.test(c)
      ? 13
      : /[ .]/.test(c)
        ? 4.3
        : /[il/]/.test(c)
          ? 5
          : /[GABSTw=−+÷↓]/.test(c)
            ? 10
            : 8
  ).reduce((s, n) => s + n, 0);
}
function geometry(html, width) {
  assert.match(html, /role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|(?:width|height)="-/);
  const [, W, H] = html.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  assert.equal(+W, Math.max(236, width));
  const inside = (x, y) => assert.ok(x >= 0 && x <= +W && y >= 0 && y <= +H, [x, y, W, H].join(", "));
  const cards = rects(html);
  for (const { x, y, w, h } of cards) {
    assert.ok(w > 0 && h > 0);
    inside(x, y);
    inside(x + w, y + h);
  }
  for (const [, x, y, X, Y] of html.matchAll(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)) {
    inside(+x, +y);
    inside(+X, +Y);
  }
  for (const [, x, y, r] of html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  const boxes = [];
  for (const { x, y, anchor, text } of labels(html)) {
    const length = measure(text);
    const l = x - (anchor === "middle" ? length / 2 : anchor === "end" ? length : 0),
      r = l + length;
    inside(l, y - 12);
    inside(r, y + 3);
    for (const prev of boxes) {
      if (Math.abs(prev.y - y) < 15)
        assert.ok(l > prev.r || r < prev.l, text + " overlaps " + prev.text + " at " + width);
    }
    const card = cards.find((a) => a.x < x && x < a.x + a.w && a.y < y && y < a.y + a.h);
    if (card) assert.ok(l > card.x && r < card.x + card.w, text + " exceeds its card at " + width);
    boxes.push({ l, r, y, text });
  }
}
test("all localized frame labels, rectangles and markers fit from phone to enlarged view", () => {
  for (const { draw } of diagrams)
    for (const { mode } of cases)
      for (let k = 0; k <= 6; k++) {
        for (const width of [220, 236, 242, 250, 265, 280, 320, 360, 410, 480, 529, 530, 531, 736, 960])
          geometry(draw(k, mode, width), width);
      }
});
