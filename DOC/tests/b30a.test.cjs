const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const local = (name) => readFileSync(join(__dirname, name), "utf8").replace(/\r\n/g, "\n");
const docs = "../docs/";
const { frames } = require(join(__dirname, docs, "javascripts/models.js"));
const lessons = require("../docs/javascripts/systems.js");
const fmt = (x, d = 3) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace("-", "−");
const lab = (zh) => lessons({ tr: (cn, en) => (zh ? cn : en), fmt }).b30a;
function render(step, mode, width = 242, zh = false) {
  const scene = lab(zh);
  return scene.draw(step, scene.options.choices[mode][1], width);
}

const grid = /\<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" [^>]*>([^<]+)<\/text>/g;
const labels = (h) =>
  [...h.matchAll(grid)].map(([, x, y, anchor, text]) => ({ x: +x, y: +y, anchor, text }));
const picks = (h) => [...h.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);
const words = (zh) =>
  zh
    ? [
        ["追", "看", "拍"],
        ["球", "鱼", "光"],
      ]
    : [
        ["chase", "watch", "tap"],
        ["balls", "fish", "light"],
      ];
const phrase = (zh, i, j) => words(zh)[0][i] + (zh ? "" : " ") + words(zh)[1][j];
const log = (p) => fmt(Math.log(p), 3);

// Use integer thousandths and an independently enumerated grid. In
// particular, the prefixes have masses 400, 350, 250; dividing the
// finished cells by those masses recovers the conditional rows.
const joint = [
  [180, 120, 100],
  [28, 210, 112],
  [225, 15, 10],
];
const mass = joint.map((row) => row.reduce((s, n) => s + n, 0));
const rowValues = (h, y, w, left, origin = 0) =>
  labels(h)
    .filter((v) => v.y === y && v.x >= origin && (left ? v.x < w : v.x > w))
    .sort((l, r) => l.x - r.x)
    .map((v) => v.text);
const ranked = (limit) =>
  joint
    .slice(0, limit)
    .flatMap((row, i) => row.map((v, j) => ({ v, i, j })))
    .sort((a, b) => b.v - a.v);

test("a weaker prefix overtakes the greedy answer, and the third prefix beats width two", () => {
  const { options: o } = lab(false);
  assert.deepEqual([o.min, o.initial, o.step, o.max, o.choices.length], [0, 0, 1, 5, 3]);
  assert.ok(o.seconds > 0);
  assert.equal(
    mass.reduce((s, n) => s + n, 0),
    1000
  );
  assert.deepEqual(mass, [400, 350, 250]);
  assert.ok(joint[0][1] / mass[0] < joint[1][2] / mass[1]);
  assert.ok(joint[0][1] > joint[1][2]);
  for (const zh of [true, false])
    for (let m = 0; m < 3; m++) {
      const { v, i, j } = ranked(m + 1)[0];
      const name = phrase(zh, i, j);
      assert.equal(v, [180, 210, 225][m]);
      for (const k of [5, 4, 3, 1, 0, 2, 4, 5]) {
        const html = render(k, m, 265, zh);
        assert.deepEqual(picks(html), [
          String(k < 2 ? 0 : m + 1),
          String(k < 3 ? 0 : 3 * (m + 1)),
          k < 4 ? "—" : name,
        ]);
        const title = html.match(/aria-label="([^"]+)"/)[1];
        if (k === 4) {
          const first = fmt(mass[i] / 1000, 2),
            second = fmt(v / mass[i], 2);
          assert.ok(html.includes(first + " × " + second + " = " + fmt(v / 1000, 3)));
          assert.ok(html.includes("ln " + first + " + ln " + second));
          assert.ok(html.includes("≈ " + log(v / 1000)));
          assert.ok(title.includes(name) && title.includes(log(v / 1000)));
        }
        if (k < 5 && m < 2) assert.ok(!html.includes("0.225"), "Audit leaked into search");
        if (k === 5) {
          assert.ok(html.includes("0.225"));
          assert.equal((html.match(/stroke-dasharray="3 3"/g) || []).length, (2 - m) * 3);
        }
      }
    }
  assert.equal(0.25 * 0.84, 0.21);
  assert.ok(0.225 * 0.8 < 0.21 * 0.95);
});

test("the joint grid grows only from live prefixes and all pairs compete in a single ranking", () => {
  for (const zh of [true, false])
    for (let m = 0; m < 3; m++)
      for (const w of [242, 541, 960]) {
        const left = w < 540 ? w : Math.floor(w / 2),
          top = w < 540 ? 211 : 0;
        const origin = Math.min(58, left * 0.16) * 2 + 13;
        const rows = (h, y) => rowValues(h, y, left, true, origin);
        const scores = (h, y) => rowValues(h, top + y, w < 540 ? -1 : left, false);
        for (let k = 0; k <= 5; k++) {
          const html = render(k, m, w, zh);
          for (const [i, row] of joint.entries()) {
            const expected = row.map((v) =>
              k > 0 && i > m && k < 5
                ? "×"
                : k < 2
                  ? "…"
                  : k === 2
                    ? fmt(v / mass[i], 2)
                    : fmt(v / 1000, 3)
            );
            assert.deepEqual(rows(html, 71 + i * 47), expected);
          }
          if (k === 2) {
            for (let i = 0; i < 3; i++) {
              const v = Math.max(...joint[i]),
                j = joint[i].indexOf(v);
              const q = v / mass[i];
              assert.deepEqual(
                scores(html, 66 + 47 * i),
                i > m ? [] : [phrase(zh, i, j), fmt(q, 2), log(q)]
              );
            }
          }
          if (k === 3 || k === 5) {
            const ranking = ranked(k === 5 ? 3 : m + 1);
            for (let p = 0; p < 3; p++) {
              const { v, i, j } = ranking[p];
              const prefix = k === 3 ? "" : i > m ? "× " : p === 2 - m ? "✓ " : "";
              assert.deepEqual(scores(html, 66 + 47 * p), [
                prefix + phrase(zh, i, j),
                fmt(v / 1000, 3),
                log(v / 1000),
              ]);
            }
          }
        }
      }
});

function checkLayout(h, w) {
  const svg = h.split("</svg>")[0];
  const [, W, H] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  assert.deepEqual([W, H], [w, w < 540 ? 422 : 211]);
  assert.match(svg, /role="img" aria-label="[^"]{30,}"/);
  assert.match(svg, /<g style="font-size:13px">/);
  assert.doesNotMatch(h, /NaN|Infinity|undefined|width="-|height="-/);
  const inside = (x, y) => assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, "Out of bounds " + [x, y, w]);
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const boxes = [];
  for (const { x, y, anchor, text } of labels(svg)) {
    // Conservative advances for 13px UI fonts and full-width CJK.
    const width = Array.from(text).reduce(
      (n, c) =>
        n + (/[\u3400-\u9fff→✓…]/u.test(c) ? 14 : /[i.l ·]/.test(c) ? 4.5 : /[mMwW]/.test(c) ? 12 : 8.5),
      0
    );
    const start = x - width * { start: 0, middle: 0.5, end: 1 }[anchor],
      end = start + width;
    inside(start, y - 12);
    inside(end, y + 4);
    for (const b of boxes) {
      if (Math.abs(y - b.y) < 16)
        assert.ok(b.end <= start || b.start >= end, "Collision " + [w, text, b.text]);
    }
    boxes.push({ start, end, y, text });
  }
  assert.ok(boxes.length >= 25);
}

test("both languages keep labels, bars and scores clear at narrow and split layouts", () => {
  for (const zh of [true, false])
    for (let m = 0; m < 3; m++)
      for (let k = 0; k <= 5; k++) {
        const expected = picks(render(k, m, 300, zh));
        for (const w of [
          242, 250, 265, 280, 300, 320, 360, 362, 363, 420, 500, 539, 540, 541, 560, 680, 725, 960,
        ]) {
          const h = render(k, m, w, zh);
          checkLayout(h, w);
          assert.deepEqual(picks(h), expected);
          if (k < 4 || k === 5) {
            const left = w < 540 ? 0 : Math.floor(w / 2) + 4;
            const bars = [
              ...h.matchAll(/<rect x="[^"]+" y="[^"]+" width="([^"]+)" height="7"[^>]*opacity="0.9"/g),
            ].map((m) => Number(m[1]));
            const values =
              k < 2
                ? mass.map((n) => n / 1000)
                : k === 2
                  ? joint.slice(0, m + 1).map((r, i) => Math.max(...r) / mass[i])
                  : ranked(k === 5 ? 3 : m + 1)
                      .slice(0, 3)
                      .map((r) => r.v / 1000);
            assert.equal(bars.length, values.length);
            bars.forEach((width, i) => assert.ok(Math.abs(width / (w - left - 20) - values[i]) < 1e-10));
          }
        }
      }
});

test("both lessons share a runnable example, quiz and two bookmarkable search results", () => {
  const guide = JSON.parse(local("../guides/systems.json")).b30a;
  assert.equal(guide.frames.length, 2);
  const pieces = ["zh", "en"].map((lang) => {
    const source = local(docs + "BASICS/30." + lang + ".md");
    const start = source.match(/^## .*?\{ #beam-search \}/m);
    assert.ok(start);
    const page = source.slice(start.index).split("\n## ")[0];
    assert.match(page, /data-ai-demo="b30a" data-autoplay="true"/);
    assert.equal(page.match(/data-why=/g).length, 3);
    assert.equal(page.match(/data-correct="true"/g).length, 1);
    assert.match(page, /<output aria-live="polite"><\/output>/);
    assert.match(page, /D19-1331\.pdf#page=2/);
    assert.match(page, /1409\.3215#page=4/);
    assert.equal(page.match(/\x60{3}python/g).length, 1);
    const zh = lang === "zh";
    for (const [i, [x, mode, , , cn, en]] of guide.frames.entries()) {
      const link = new URL(frames.url("https://example.test/BASICS/30/", "b30a", x, mode));
      assert.deepEqual(frames.read(link.search, "b30a", lab(zh).options), { x: 4, mode: i + 1 });
      const h = render(x, mode, 242, zh),
        value = i ? "0.225" : "0.210";
      assert.ok(h.includes(value));
      assert.ok((zh ? cn : en).includes(value) && (zh ? cn : en).includes(picks(h)[2]));
    }
    return [
      page.match(/^#{2,3} /gm),
      page.match(/\$\$?[^$]+\$\$?/g),
      page.match(/\x60{3}python\n[\s\S]+?\x60{3}/g),
    ];
  });
  assert.deepEqual(...pieces);
});
