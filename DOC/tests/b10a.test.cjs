const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { readFileSync } = require("node:fs");
const introLabs = require("../docs/javascripts/intro.js");
const model = require("../docs/javascripts/models.js");
const make = (zh) => introLabs({ tr: (cn, en) => zh ? cn : en, fmt: (x, d = 3) => x.toFixed(d) }, model).b10a;
const { options, risk } = make(false);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " vs " + b);

test("one uniform draw, asymmetric costs and ties at 20%, 40%, 70%", () => {
  assert.deepEqual([options.min, options.initial, options.max, options.step], [0, 4, 10, 1]);
  assert.deepEqual(options.choices.map(([, v]) => v), [3, null, 6]);
  assert.ok(options.seconds > 0);
  for (const n of range(11)) for (const fee of [null, 3, 6]) {
    const { bills, costs, direct, best, saving } = risk(n, fee);
    assert.equal(bills.length, fee === null ? 2 : 3);
    for (const j of range(10)) {
      assert.equal(bills[0][j], j < n ? 15 : 0);
      assert.equal(bills[1][j], j >= n ? 10 : 0);
      if (fee !== null) assert.equal(bills[2][j], fee);
    }
    const directCosts = [1.5 * n, 10 - n];
    assert.deepEqual(costs, fee === null ? directCosts : [...directCosts, fee]);
    assert.equal(direct, n < 4 ? 1.5 * n : 10 - n);
    assert.equal(best, fee === 3 && n > 2 && n < 7 ? 3 : direct);
    assert.equal(saving, fee === 3 ? [0, 0, 0, 1.5, 3, 2, 1, 0, 0, 0, 0][n] : 0);
    const tied = costs.filter((c) => c === best).length;
    if (fee === 3) assert.equal(tied, [2, 7].includes(n) ? 2 : 1);
    else assert.equal(tied, n !== 4 ? 1 : fee === 6 ? 3 : 2);
  }
});

test("the single flip is more valuable at 40% than at 50% over all 1000 independent triples", () => {
  const costs = range(3).map((flip) => {
    // For each choice of a card to flip, try all direct choices for the others.
    const sums = range(8).map((bits) => {
      let total = 0;
      for (const a of range(10)) for (const b of range(10)) for (const c of range(10)) {
        const cats = [a < 4, b < 5, c < 6];
        for (const [i, cat] of cats.entries()) {
          const pick = !!(bits & (1 << i));
          total += i === flip ? 3 : pick === cat ? 0 : pick ? 10 : 15;
        }
      }
      return total;
    });
    return Math.min(...sums) / 1000;
  });
  assert.deepEqual(costs, [12, 13, 14]);
  const rows = [4, 5, 6].map((n) => risk(n, 3));
  const direct = rows.reduce((s, r) => s + r.direct, 0);
  assert.deepEqual(rows.map((r) => direct - r.saving), costs);
});

const apart = (a, b) => a.x >= b.X || b.x >= a.X || a.y >= b.Y || b.y >= a.Y;
function verifyGraphic(html, w, n, fee, zh) {
  const [, alt, width, height, marks] = html.match(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 (\d+) (\d+)">([\s\S]+?)<\/svg>/);
  assert.equal(+width, w);
  assert.ok(alt.includes("p = " + n * 10 + "%"));
  const { costs, direct, best, saving } = risk(n, fee);
  const labels = zh ? ["判负", "判正", "复核"] : ["Neg", "Pos", "Review"];
  const winners = labels.filter((_, i) => costs[i] === best).join(" / ");
  assert.ok(alt.includes(winners));
  assert.ok(html.includes(" · " + winners + "</div>"));
  assert.deepEqual([...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => Number(m[1])), [direct, best, saving]);
  labels.forEach((s, i) => assert.ok(alt.includes(s + " " + (costs[i] ?? "—"))));
  const font = +marks.match(/font-size:(\d+)px/)[1];
  assert.ok(font >= 12);
  const words = [];
  function bounds(x, y, dx, dy) {
    const box = { x, y, X: x + dx, Y: y + dy };
    assert.ok(x >= 0 && y >= 0 && dx >= 0 && dy >= 0 && box.X <= w && box.Y <= +height,
      [width, height, x, y, dx, dy].join(" "));
    for (const word of words) assert.ok(apart(word, box), "overlap at " + w + " · " + word.content);
    return box;
  }
  for (const [, x, y, anchor, content] of marks.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)" [^>]+>([^<]+)<\/text>/g)) {
    const len = font * [...content].reduce((s, c) => s + (/[\u4e00-\u9fff—]/.test(c) ? 1.05 :
      /[%MW]/.test(c) ? 0.97 : /[A-Z=×]/.test(c) ? 0.81 : /[ .il]/.test(c) ? 0.34 : 0.66), 0);
    const shift = { start: 0, middle: 0.5, end: 1 }[anchor];
    const box = bounds(+x - len * shift, +y - font * 0.97, len, font * 1.27);
    words.push({ ...box, content });
  }
  assert.equal(words.length, 21);
  assert.deepEqual(words.slice(2, 8).filter((_, i) => i % 2).map((v) => v.content),
    [String(costs[0]), String(costs[1]), String(costs[2] ?? "—")]);
  const bars = [], cards = [];
  let highlighted = 0;
  for (const [, x, y, dx, dy, color, alpha] of marks.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="([^"]+)" rx="[^"]+" opacity="([^"]+)"/g)) {
    if (+x === 2) { highlighted++; continue; } // entire row, deliberately behind text
    const box = bounds(+x, +y, +dx, +dy);
    if (color === "currentColor") cards.push(box);
    else if (+alpha === 1) bars.push({ ...box, height: +dy });
  }
  assert.equal(highlighted, costs.filter((d) => d === best).length);
  const wide = w >= 620, top = wide ? 0 : 140;
  const X = (k) => {
    const left = (wide ? Math.floor(0.46 * w) + 18 : 0) + 32;
    return left + (w - 24 - left) * k / 10;
  };
  const Y = (v) => top + 184 - v * 10;
  assert.equal(cards.length, n);
  const markers = [];
  for (const [, x, y, r] of marks.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    const a = +r + 0.8;
    const box = bounds(x - a, y - a, 2 * a, 2 * a);
    if (+y === (wide ? 39 : 21)) cards.push(box);
    else markers.push({ ...box, cx: +x, cy: +y });
  }
  assert.equal(cards.length, 10);
  assert.equal(bars.length, fee === null ? 10 : 20);
  const h = wide ? 27 : 19;
  for (const [i, bar] of bars.entries()) {
    close((bar.x + bar.X) / 2, (cards[i % 10].x + cards[i % 10].X) / 2);
    close(bar.height, h * (i < n ? 15 : i < 10 ? 10 : fee) / 15);
  }
  const boxes = [...bars, ...cards, ...markers];
  boxes.forEach((box, i) => assert.ok(boxes.slice(i + 1).every((b) => apart(box, b))));
  assert.equal(markers.length, saving > 0 ? 2 : 1);
  markers.forEach((m) => close(m.cx, X(n)));
  close(markers.at(-1).cy, Y(best));
  if (saving > 0) close(markers[0].cy, Y(direct));
  const triangle = marks.match(/<polygon points="([^"]+)"/);
  if (fee === 3) {
    assert.ok(triangle);
    triangle[1].split(" ").forEach((xy, i) => {
      const [x, y] = xy.split(",").map(Number);
      close(x, X([2, 4, 7][i]));
      close(y, Y([3, 6, 3][i]));
    });
  } else assert.equal(triangle, null);
  const envelope = [];
  for (const row of marks.matchAll(/<line x1="([^"]+)" x2="([^"]+)" y1="([^"]+)" y2="([^"]+)" stroke="[^"]+" stroke-width="([^"]+)"/g)) {
    const [x, u, y, v, sw] = row.slice(1).map(Number);
    bounds(Math.min(x, u) - sw / 2, Math.min(y, v) - sw / 2, Math.abs(x - u) + sw, Math.abs(y - v) + sw);
    if (sw === 4) envelope.push([x, u, y, v]);
  }
  assert.equal(envelope.length, fee === 3 ? 3 : 2);
  for (const k of range(11)) {
    const x = X(k);
    const at = envelope.filter(([a, b]) => a <= x && x <= b);
    assert.ok(at.length);
    for (const [a, b, y, v] of at) close(y + (v - y) * (x - a) / (b - a), Y(risk(k, fee).best));
  }
}

test("all frames draw the ledger, probability curves and savings at mobile and desktop widths", () => {
  for (const zh of [true, false]) {
    const { draw, options: o } = make(zh);
    for (const [mode, [, fee]] of o.choices.entries()) for (const n of range(11)) {
      const url = new URL(model.frames.url("https://example.org/MACHINE_LEARNING/", "b10a", n, mode));
      assert.deepEqual(model.frames.read(url.search, "b10a", o), { x: n, mode });
      for (const w of [235, 242, 260, 263, 275, 276, 280, 320, 390, 619, 620, 680, 960]) {
        const html = draw(n, fee, w);
        assert.doesNotMatch(html, /NaN|Infinity|undefined|#[a-f0-9]{6}/i);
        if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
        verifyGraphic(html, w, n, fee, zh);
      }
    }
  }
});

test("both editions and the two-frame guide land on the intended fee and positive probability", () => {
  const { b10a: guide } = require("../guides/intro.json");
  assert.deepEqual(guide.frames.map((f) => f.slice(0, 2)), [[6, 1], [6, 0]]);
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/MACHINE_LEARNING/index." + lang + ".md"), "utf8");
    const part = md.split("{ #review-cost }")[1].split(/\n## /)[0];
    assert.match(part, /data-ai-demo="b10a" data-autoplay="true"/);
    assert.equal((part.match(/data-correct="true"/g) || []).length, 1);
    assert.equal((part.match(/data-why="[^"]+"/g) || []).length, 3);
    assert.match(part, /data-correct="true"[^>]+>40%<\/button>/);
    assert.match(part, /<output aria-live="polite"><\/output>/);
    const states = [...part.matchAll(/\]\((\?lab=b10a[^)]+)\)/g)].map((match) => {
      const u = new URL(match[1], "https://example.org/MACHINE_LEARNING/");
      assert.equal(u.hash, "#figure-b10a");
      const { x, mode } = model.frames.read(u.search, "b10a", options);
      return [x, mode];
    });
    assert.deepEqual(states, [[6, 1], [6, 0], [2, 0], [4, 0], [7, 0], [4, 2]]);
    for (const [x, mode, z, e, cn, en] of guide.frames) {
      assert.ok(z.length <= 14 && e.length <= 30 && cn.length <= 14 && en.length <= 30);
      const { best } = risk(x, options.choices[mode][1]);
      assert.deepEqual((lang === "zh" ? cn : en).match(/\d+/g), [String(best)]);
    }
    const math = part.match(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$/g);
    const headings = part.match(/^### /gm);
    if (previous) assert.deepEqual({ math, headings }, previous);
    previous = { math, headings };
  }
});
