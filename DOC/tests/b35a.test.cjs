const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const systemsLabs = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");
const guide = require("../guides/systems.json").b35a;
const fmt = (x, d = 3) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace("-", "−");
const lab = (zh) => systemsLabs({ tr: (cn, en) => (zh ? cn : en), fmt }).b35a;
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

// Rows are the two physical slots. Their positions are independent of
// the table listing requests in alphabetical order.
const plans = [
  {
    queue: "ABCDE",
    slots: ["AAAAAACE", "B×××××D·"],
    first: [1, 1, 7, 7, 8],
    end: [6, 1, 7, 7, 8],
    avg: [4.8, 5.8, 8],
  },
  {
    queue: "ABCDE",
    slots: ["AAAAAA··", "BCDE····"],
    first: [1, 1, 2, 3, 4],
    end: [6, 1, 2, 3, 4],
    avg: [2.2, 3.2, 6],
  },
  {
    queue: "BCDEA",
    slots: ["BDAAAAAA", "CE······"],
    first: [3, 1, 1, 2, 2],
    end: [8, 1, 1, 2, 2],
    avg: [1.8, 2.8, 8],
  },
  {
    queue: "BCADE",
    slots: ["BAAAAAA·", "CDE·····"],
    first: [2, 1, 1, 2, 3],
    end: [7, 1, 1, 2, 3],
    avg: [1.8, 2.8, 7],
  },
];
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const chars = (p, t) =>
  p.slots
    .map((s) => s.slice(0, t))
    .join("")
    .replace(/[×·]/g, "");
const unfinished = (p, j) => p.end.filter((n) => n >= j).length;
const area = (p, t) => sum(p.end.map((x) => Math.min(x, t)));
function readProgress(h) {
  return labels(h)
    .filter((l) => /^\d+\/\d+$/.test(l.text))
    .map((l) => l.text);
}

test("every slot, token, first and final timestamp can be reconstructed from the four schedules", () => {
  const options = lab(false).options;
  assert.deepEqual([options.min, options.max, options.initial, options.step], [0, 8, 0, 1]);
  assert.equal(options.choices.length, 4);
  assert.ok(options.seconds > 0);
  for (const zh of [true, false])
    for (const [m, p] of plans.entries()) {
      assert.equal(chars(p, 8).length, 10);
      assert.deepEqual([sum(p.first) / 5, sum(p.end) / 5, Math.max(...p.end)], p.avg);
      close(p.avg[1] - p.avg[0], 1);
      for (const t of [8, 1, 2, 3, 4, 5, 6, 7, 0, 3])
        for (const w of [242, 549, 550, 711]) {
          const h = render(t, m, w, zh),
            data = labels(h);
          assert.deepEqual(outputs(h), p.avg);
          const b = w >= 550 ? Math.floor(w / 2) - 9 : w;
          const dx = w >= 550 ? w - b : 0,
            dy = w >= 550 ? 23 : 268;
          const row = (y) => data.filter((d) => d.y === y && d.x < b).map((d) => d.text);
          assert.ok(h.includes(p.queue));
          assert.equal(row(76).slice(1).join(""), p.slots[0]);
          assert.equal(row(110).slice(1).join(""), p.slots[1]);
          const sent = chars(p, t);
          const complete = p.end.filter((x) => x <= t).length;
          assert.deepEqual(readProgress(h), [
            sent.length + "/10",
            new Set(sent).size + "/5",
            complete + "/5",
          ]);
          for (let i = 0; i < 5; i++) {
            const actual = data.filter((d) => d.y === dy + 47 + 32 * i && d.x >= dx).map((d) => d.text);
            assert.deepEqual(actual, ["ABCDE"[i], String(p.first[i]), String(p.end[i])]);
          }
          const bars = [...h.matchAll(/<rect [^>]*height="16" [^>]*opacity="([^"]+)"/g)];
          assert.equal(bars.length, 10);
          assert.equal(bars.filter((b) => +b[1] === 0.96).length, sent.length);
          if (t <= p.avg[2] && t > 0)
            for (const s of p.slots) {
              const name = s[t - 1];
              if (!/[A-E]/.test(name)) continue;
              const idx = [...sent].filter((x) => x === name).length;
              assert.ok(h.includes(name + idx));
            }
        }
    }
});

test("sum of elapsed latencies equals the area of unfinished requests at every boundary", () => {
  for (const [m, p] of plans.entries()) {
    let s = 0;
    for (let t = 0; t <= 8; t++) {
      if (t) s += unfinished(p, t);
      assert.equal(s, area(p, t));
      for (const w of [242, 550]) {
        const html = render(t, m, w);
        assert.ok(html.includes("ΣU = " + s));
        const bars = [...html.matchAll(/<rect [^>]*height="([^"]+)" [^>]*opacity="(0\.8|0\.12)"/g)];
        assert.deepEqual(
          bars.map((b) => +b[1] / 7),
          Array.from({ length: p.avg[2] }, (_, i) => unfinished(p, i + 1))
        );
        assert.equal(sum(bars.filter((b) => +b[2] === 0.8).map((b) => +b[1] / 7)), s);
      }
    }
    assert.equal(s, sum(p.end));
  }
  assert.deepEqual(readProgress(render(2, 3)), ["4/10", "4/5", "3/5"]);
});

test("minimum mean and minimum makespan diverge even allowing arbitrary idle slots", () => {
  // If A starts after 2 ms, its end is at least 9. Four one-token replies
  // cannot have a sum below 1+1+2+2, so total latency then exceeds 14.
  // For each earlier start, allocate short jobs to the earliest free slots.
  const totals = [];
  for (let start = 0; start <= 2; start++) {
    const vacancies = [];
    for (let t = 1; t <= 8; t++) {
      vacancies.push(t);
      if (t <= start || t > start + 6) vacancies.push(t);
    }
    const best = [6 + start, ...vacancies.slice(0, 4)];
    totals.push([sum(best), Math.max(...best)]);
  }
  assert.deepEqual(totals, [
    [16, 6],
    [14, 7],
    [14, 8],
  ]);
  for (const [i, m] of [1, 3, 2].entries()) {
    const [, mean, finish] = outputs(render(8, m));
    assert.deepEqual([mean * 5, finish], totals[i]);
  }
});

function geometry(h, w) {
  const svg = h.split("</svg>")[0];
  assert.doesNotMatch(h, /NaN|undefined|Infinity|width="-|height="-/);
  assert.match(svg, /role="img" aria-label="[^"]{80,}"/);
  assert.match(svg, /<g style="font-size:13px">/);
  const [, W, H] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  assert.deepEqual([W, H], [w, w < 550 ? 483 : 262]);
  const inside = (x, y) => assert.ok(x >= 0 && x <= w && y >= 0 && y <= H, "outside " + [x, y, w, H]);
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const boxes = [];
  for (const { x, y, anchor, text } of labels(svg)) {
    const width = Array.from(text).reduce(
      (n, c) =>
        n + (/[\u3400-\u9fff→，]/u.test(c) ? 14 : /[ .il·]/.test(c) ? 4.5 : /[mMwW]/.test(c) ? 12 : 8.5),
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
  assert.ok(boxes.length >= 60);
}
test("both languages keep labels and cells in bounds at narrow and split sizes", () => {
  for (const zh of [true, false])
    for (let m = 0; m < 4; m++)
      for (let t = 0; t <= 8; t++) {
        for (const w of [242, 250, 263, 280, 300, 320, 375, 420, 525, 549, 550, 551, 580, 640, 701, 960])
          geometry(render(t, m, w, zh), w);
      }
});

test("the two bookmarks contrast delivered tokens with finished requests and both lessons agree", () => {
  assert.deepEqual(
    guide.frames.map((f) => f.slice(0, 2)),
    [
      [3, 1],
      [3, 2],
    ]
  );
  const parts = ["zh", "en"].map((lang) => {
    const page = readFileSync(join(__dirname, "../docs/BASICS/35." + lang + ".md"), "utf8").replace(
      /\r/g,
      ""
    );
    const start = page.match(/^## .*?\{ #continuous-batching \}$/m);
    assert.ok(start);
    const chunk = page.slice(start.index).split("\n## ")[0];
    assert.equal((chunk.match(/data-ai-demo="b35a" data-autoplay="true"/g) || []).length, 1);
    assert.match(chunk, /osdi22-yu\.pdf/);
    assert.match(chunk, /presentation\/agrawal/);
    assert.match(chunk, /<output aria-live="polite"><\/output>/);
    assert.equal((chunk.match(/data-why=/g) || []).length, 3);
    assert.equal((chunk.match(/data-correct="true"/g) || []).length, 1);
    assert.doesNotMatch(chunk, /\x60{3}python/);
    const zh = lang === "zh";
    for (const [x, mode, , , cn, en] of guide.frames) {
      const link = new URL(frames.url("https://example.test/BASICS/35/", "b35a", x, mode));
      assert.deepEqual(frames.read(link.search, "b35a", lab(zh).options), { x, mode });
      const [tokens, , done] = readProgress(render(x, mode, 263, zh));
      assert.deepEqual((zh ? cn : en).match(/\d+/g), [tokens.split("/")[0], done.split("/")[0]]);
    }
    for (const { queue, avg } of plans) assert.ok(chunk.includes("| " + [queue, ...avg].join(" | ") + " |"));
    return [chunk.match(/^#{2,3} /gm), chunk.match(/\$\$?[^$]+\$\$?/g)];
  });
  assert.deepEqual(...parts);
});
