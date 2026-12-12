const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const systemsLabs = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");

const lesson = (zh) => systemsLabs({ tr: (cn, en) => (zh ? cn : en), fmt: String }).b28a;
const { options } = lesson(false);
const modes = options.choices.map(([, v]) => v);
const readings = (html) => [...html.matchAll(/<b>(.*?)<\/b>/g)].map((m) => Number(m[1]));
const row = (html, y) =>
  [...html.matchAll(/<text x="([^"]+)" y="([^"]+)" [^>]*>([^<]*)<\/text>/g)]
    .filter((m) => Number(m[2]) === y)
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => m[3]);

// Independently enumerate the copies shown, so a stale count or missing
// multiplicity in a bar fails even when the displayed rule order is correct.
function recount(html) {
  const counts = new Map();
  let n = 0;
  const original = ["小猫", "小猫追", "猫追"];
  for (const [i, y] of [41, 72, 103].entries()) {
    const [label, ...parts] = row(html, y);
    const copies = Number(label.split(" × ")[1]);
    assert.equal(parts.join(""), original[i]);
    for (let copy = 0; copy < copies; copy++) {
      n += parts.length;
      for (let j = 0; j + 1 < parts.length; j++) {
        const key = parts[j] + " + " + parts[j + 1];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
  }
  assert.equal(readings(html)[0], n);
  for (const [i, [key, value]] of [...counts].entries()) {
    assert.deepEqual(row(html, 154 + 23 * i), [key, String(value)]);
    const bars = [...html.matchAll(/<rect x="81" y="([^"]+)" width="([^"]+)" height="12"/g)]
      .filter((m) => Number(m[1]) === 143 + i * 23)
      .map((m) => +m[2]);
    assert.equal(bars.length, 2);
    assert.equal(bars[1] / bars[0], value / 4);
  }
  if (counts.size === 1) assert.equal(row(html, 177).length, 0);
  return [...counts];
}

test("training counts copies, learns whole-token pairs and recomputes neighbors", () => {
  assert.deepEqual(modes, ["2,3", "2,2", "3,2"]);
  assert.deepEqual([options.min, options.max, options.step, options.initial], [1, 7, 1, 1]);
  assert.ok(options.seconds > 0);
  const { draw } = lesson(false);
  const first = draw(1, modes[0], 300),
    second = draw(2, modes[0], 300),
    done = draw(4, modes[0], 300);
  assert.deepEqual(recount(first), [
    ["小 + 猫", 3],
    ["猫 + 追", 4],
  ]);
  assert.deepEqual(recount(second), [
    ["小 + 猫", 2],
    ["小 + 猫追", 1],
  ]);
  assert.deepEqual(recount(done), [["小 + 猫追", 1]]);
  assert.deepEqual(row(second, 72), ["B × 1", "小", "猫追"]);
  assert.deepEqual(row(done, 209), ["1 · 猫 + 追", "→", "2 · 小 + 猫"]);
  assert.deepEqual([first, second, done].map(readings), [
    [13, 3, 5],
    [9, 4, 5],
    [7, 5, 5],
  ]);
});

test("a tie chooses the first pair encountered and different training data can learn the same vocabulary", () => {
  const { draw } = lesson(false);
  for (const m of [1, 2]) {
    const [a, c] = modes[m].split(",").map(Number);
    const first = draw(1, modes[m], 300),
      second = draw(2, modes[m], 300),
      done = draw(4, modes[m], 300);
    assert.deepEqual(recount(first), [
      ["小 + 猫", a + 1],
      ["猫 + 追", c + 1],
    ]);
    assert.deepEqual(recount(second), [
      ["小猫 + 追", 1],
      ["猫 + 追", 2],
    ]);
    assert.deepEqual(recount(done), [["小猫 + 追", 1]]);
    assert.deepEqual(row(done, 209), ["1 · 小 + 猫", "→", "2 · 猫 + 追"]);
    assert.deepEqual(row(done, 72), ["B × 1", "小猫", "追"]);
    assert.deepEqual(
      [first, second, done].map((h) => readings(h)[0]),
      m === 1 ? [11, 8, 6] : [13, 9, 7]
    );
  }
});

test("the learned first rule can start inside the text and beat both a fresh count and a longest prefix", () => {
  const { draw } = lesson(false);
  const seen = ["小", "猫", "追", "小", "猫"];
  const leftmost = ["小猫", "追", "小猫"];
  for (const [i, mode] of modes.entries()) {
    // Read frames out of sequence to check direct links, seeking and rewinding.
    const end = draw(7, mode, 265),
      start = draw(5, mode, 265),
      middle = draw(6, mode, 265);
    assert.deepEqual(row(start, 273), seen);
    assert.deepEqual(row(middle, 273), i === 0 ? ["小", "猫追", "小", "猫"] : leftmost);
    assert.deepEqual(row(end, 273), i === 0 ? ["小", "猫追", "小猫"] : leftmost);
    assert.deepEqual(row(end, 328), leftmost);
    assert.deepEqual(
      [start, middle, end].map((h) => readings(h)[2]),
      i === 0 ? [5, 4, 3] : [5, 3, 3]
    );
    assert.equal(draw(7, mode, 265), end);
    const markers = [...end.matchAll(/<circle cx="([^"]+)" cy="(286|341)"/g)].map((m) => +m[1]);
    const unit = (265 - 14) / 5;
    assert.deepEqual(markers, [7 + (i === 0 ? 1 : 2) * unit, 7 + 2 * unit]);
    for (const html of [start, middle, end]) {
      const pieces = row(html, 273);
      assert.equal(pieces.join(""), seen.join(""));
      assert.equal(readings(html)[2], pieces.length);
    }
    const links = (h) => [...h.matchAll(/<circle cx="[^"]+" cy="283"/g)].length / 2;
    assert.deepEqual([links(start), links(middle), links(end)], i === 0 ? [1, 1, 0] : [2, 0, 0]);
  }
});

// Estimate text with extra room for 13 px CJK glyphs and UI fonts. The
// geometry checks run on the actual SVG produced by the common player.
function checkGeometry(html, width) {
  const svg = html.split("</svg>")[0];
  assert.doesNotMatch(html, /Infinity|NaN|undefined|height="-|width="-/);
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  assert.equal(w, width);
  const spoken = svg.match(/role="img" aria-label="([^"]+)"/)[1];
  assert.ok(spoken.includes(row(html, 273).join(" / ")));
  for (const y of [41, 72, 103]) assert.ok(spoken.includes(row(html, y).slice(1).join(" / ")));
  function inside(x, y) {
    assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, "Outside SVG: " + [x, y, w, h]);
  }
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y, r] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(+x - r, +y - r);
    inside(+x + +r, +y + +r);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const boxes = [];
  for (const [, cx, cy, anchor, txt] of svg.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" [^>]*>([^<]*)<\/text>/g
  )) {
    const size = Array.from(txt).reduce(
      (n, c) =>
        n + (/[\u3400-\u9fff→…]/u.test(c) ? 14 : /[ ·i.l]/.test(c) ? 4.5 : /[mwMW]/.test(c) ? 12 : 8.5),
      0
    );
    const x = +cx - size * { start: 0, middle: 0.5, end: 1 }[anchor];
    const y = +cy;
    inside(x, y - 12);
    inside(x + size, y + 4);
    for (const b of boxes) {
      if (Math.abs(y - b.y) < 16)
        assert.ok(x >= b.end || x + size <= b.start, "Collision: " + b.txt + " and " + txt);
    }
    if (y === 154 || y === 177) assert.ok(x + size < 81 || x > w - 36, "Bar overlaps " + txt);
    boxes.push({ y, txt, start: x, end: x + size });
  }
  assert.ok(boxes.length >= 18);
}

test("both languages preserve all readings, pair counts and geometry from mobile to desktop", () => {
  for (const zh of [true, false]) {
    const { draw } = lesson(zh);
    for (const mode of modes)
      for (let k = 1; k <= 7; k++) {
        for (const w of [235, 250, 265, 300, 320, 480, 680, 960]) {
          const html = draw(k, mode, w);
          recount(html);
          checkGeometry(html, w);
          assert.deepEqual(readings(html), readings(draw(k, mode, 300)));
        }
      }
  }
});

test("both lessons retain the original lab and exercise, with matching BPE code and valid paused links", () => {
  const pages = ["en", "zh"].map((lang) =>
    readFileSync(join(__dirname, "../docs/BASICS/28." + lang + ".md"), "utf8").replace(/\r\n/g, "\n")
  );
  for (const page of pages) {
    assert.deepEqual(
      [...page.matchAll(/data-ai-demo="([^"]+)" data-autoplay="true"/g)].map((m) => m[1]),
      ["b28", "b28a"]
    );
    assert.equal(page.match(/data-correct="true"/g).length, 2);
    const links = [...page.matchAll(/\((\?lab=b28a[^#]+)#figure-b28a\)/g)];
    assert.deepEqual(
      links.map(([, q]) => frames.read(q, "b28a", options)),
      [
        { x: 1, mode: 0 },
        { x: 2, mode: 0 },
        { x: 7, mode: 0 },
        { x: 7, mode: 2 },
        { x: 1, mode: 1 },
      ]
    );
  }
  const examples = pages.map((p) => [...p.matchAll(/\x60{3}python\n([\s\S]*?)\x60{3}/g)].map((m) => m[1]));
  assert.equal(examples[0].length, 2);
  assert.deepEqual(examples[0], examples[1]);
  assert.match(examples[0][0], /def encode\(ids,/);
  assert.match(examples[0][1], /def encode_bpe\(text, rules\)/);
  assert.deepEqual(pages[0].match(/^#{2,3} /gm), pages[1].match(/^#{2,3} /gm));
});
