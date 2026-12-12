const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const systemsLabs = require("../docs/javascripts/systems.js");
const { frames } = require("../docs/javascripts/models.js");
const lesson = (zh) => systemsLabs({ tr: (cn, en) => (zh ? cn : en), fmt: String }).b31a;
const { options } = lesson(false);
const modes = options.choices.map(([, v]) => v);
const roads = { SA: 3, SB: 1, BA: 1, AG: 3 };

// Enumerate all paths rather than using another best-first search as the oracle.
function routes(u) {
  if (u === "G") return [["G", 0]];
  return Object.entries(roads)
    .filter(([edge]) => edge[0] === u)
    .flatMap(([edge, c]) => routes(edge[1]).map(([rest, cost]) => [u + rest, cost + c]));
}
const nodes = [..."SABG"];
const remaining = nodes.map((v) => Math.min(...routes(v).map(([, cost]) => cost)));
const cases = {
  closed: { h: [3, 0, 4, 0], pops: "SABG", path: "SAG", queues: ["S3", "A3 B5", "B5 G6", "G6", "", ""] },
  reopen: {
    h: [3, 0, 4, 0],
    pops: "SABAG",
    path: "SBAG",
    queues: ["S3", "A3 B5", "B5 G6", "A2 G6", "G5", ""],
  },
  fix: { h: [3, 3, 4, 0], pops: "SBAG", path: "SBAG", queues: ["S3", "B5 A6", "A5", "G5", "", ""] },
  over: { h: [3, 0, 6, 0], pops: "SAG", path: "SAG", queues: ["S3", "A3 B7", "G6 B7", "B7", "B7", "B7"] },
};

function inspect(html, w) {
  const svg = html.split("</svg>")[0];
  const labels = [
    ...svg.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" [^>]*>([^<]+)<\/text>/g),
  ].map(([, x, y, anchor, txt]) => ({ x: +x, y: +y, anchor, txt }));
  const top = w < 500 ? 210 : 0;
  const split = w < 500 ? w : Math.round(w / 2);
  const row = (y, ledger = false) =>
    labels.filter((l) => l.y === y && (top || l.x > split === ledger)).map((l) => l.txt);
  return {
    svg,
    labels,
    spoken: svg.match(/role="img" aria-label="([^"]+)"/)[1],
    pops: row(169).slice(1).join(""),
    queue: row(196)
      .slice(1)
      .map((s) => s.replace(" · ", ""))
      .join(" "),
    table: nodes.map((_, i) => row(top + 43 + i * 26, true)),
    sum: row(top + 165, true)[0],
    status: row(top + 189, true)[0],
    readings: [...html.matchAll(/<b>([^<]+)<\/b>/g)].map(([, value]) => value),
  };
}

test("the four-station graph isolates admissibility, consistency and queue policy", () => {
  assert.deepEqual(modes, Object.keys(cases));
  assert.deepEqual([options.min, options.initial, options.max, options.step], [0, 0, 5, 1]);
  assert.ok(options.seconds > 0);
  assert.deepEqual(routes("S"), [
    ["SAG", 6],
    ["SBAG", 5],
  ]);
  assert.deepEqual(remaining, [5, 3, 4, 0]);
  const { draw } = lesson(false);
  for (const [mode, s] of Object.entries(cases)) {
    const { table } = inspect(draw(0, mode, 265), 265);
    const h = table.map((r) => +r[2]);
    assert.deepEqual(h, s.h);
    assert.equal(
      h.every((n, i) => n <= remaining[i]),
      mode !== "over"
    );
    const bad = Object.entries(roads).filter(([[u, v], c]) => h[nodes.indexOf(u)] > c + h[nodes.indexOf(v)]);
    assert.deepEqual(bad, mode === "fix" ? [] : [["BA", 1]]);
    const end = inspect(draw(s.pops.length, mode, 265), 265);
    const cost = routes("S").find(([p]) => p === s.path)[1];
    assert.equal(end.sum.replace(/\s|→/g, ""), s.path + "·" + cost);
    assert.equal(end.table[3][1], String(cost));
  }
});

test("every pop and queue is seekable, including a waiting B after G wins too early", () => {
  for (const zh of [true, false]) {
    const { draw } = lesson(zh);
    for (const [mode, s] of Object.entries(cases)) {
      for (const k of [5, 2, 0, 4, 1, 3, 5]) {
        const state = inspect(draw(k, mode, 265), 265);
        const pops = s.pops.slice(0, k);
        assert.equal(state.pops, pops);
        assert.equal(state.queue, s.queues[k]);
        const better = (mode === "reopen" && k >= 3) || (mode === "fix" && k >= 2);
        const goal =
          mode === "fix" ? (k >= 3 ? "5" : "—") : mode === "reopen" && k >= 4 ? "5" : k >= 2 ? "6" : "—";
        const costs = ["0", k === 0 ? "—" : better ? "2" : "3", k === 0 ? "—" : "1", goal];
        const via = ["—", k === 0 ? "—" : better ? "B" : "S", k === 0 ? "—" : "S", goal === "—" ? "—" : "A"];
        for (const [i, v] of nodes.entries()) {
          const f = costs[i] === "—" ? "—" : String(+costs[i] + s.h[i]);
          assert.deepEqual(state.table[i], [v, costs[i], String(s.h[i]), f, via[i]]);
        }
        assert.deepEqual(state.readings, ["5", goal, pops === "SABA" || pops === "SABAG" ? "1" : "0"]);
        assert.equal(state.svg.includes("stroke-dasharray"), mode === "closed" && k === 3);
      }
    }
  }
});

test("reopening changes the predecessor of A one pop before the goal price", () => {
  const { draw } = lesson(false);
  const frame = (k, m) => inspect(draw(k, m, 550), 550);
  const denied = frame(3, "closed"),
    allowed = frame(3, "reopen");
  assert.equal(denied.sum, allowed.sum);
  assert.match(denied.status, /Blocked/);
  assert.match(allowed.status, /Reopen/);
  assert.deepEqual(denied.table[1], ["A", "3", "0", "3", "S"]);
  assert.deepEqual(allowed.table[1], ["A", "2", "0", "2", "B"]);
  assert.deepEqual(denied.table[3], allowed.table[3]);
  assert.match(frame(4, "reopen").status, /6 → 5/);
  assert.match(frame(4, "over").status, /Too high by 2/);
  assert.match(frame(5, "closed").status, /Best 5 · Returned 6/);
  assert.match(frame(5, "fix").status, /Best 5 · Returned 5/);
});

function geometry(state, w) {
  const { svg, spoken, labels, table, pops, sum, status } = state;
  const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  assert.equal(width, w);
  assert.equal(height, w < 500 ? 419 : 209);
  assert.doesNotMatch(svg, /Infinity|NaN|undefined|height="-|width="-/);
  for (const piece of [...table.map((r) => r.join(", ")), pops.split("").join(" "), sum, status]) {
    assert.ok(spoken.includes(piece), piece);
  }
  const inside = (x, y) =>
    assert.ok(x >= 0 && x <= w && y >= 0 && y <= height, "Outside SVG " + [x, y, w, height]);
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const rings = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="16"/g)];
  assert.equal(rings.length, 4);
  for (const [, x, y] of rings) {
    inside(+x - 18, +y - 18);
    inside(+x + 18, +y + 18);
  }
  const box = [];
  for (const { x, y, anchor, txt } of labels) {
    const size = [...txt].reduce(
      (n, c) =>
        n + (/[\u3400-\u9fff→—]/u.test(c) ? 14 : /[ ·i.l]/.test(c) ? 4.5 : /[mwMW]/.test(c) ? 12 : 8.5),
      0
    );
    const start = x - size * { start: 0, middle: 0.5, end: 1 }[anchor],
      end = start + size;
    inside(start, y - 12);
    inside(end, y + 4);
    for (const b of box)
      if (Math.abs(y - b.y) < 16)
        assert.ok(start >= b.end || end <= b.start, "Text collision " + [b.txt, txt, w]);
    box.push({ start, end, y, txt });
  }
  // Each visible fare sits beside its own arrow, clear of all four station rings.
  assert.deepEqual(
    labels.slice(0, 4).map((l) => +l.txt),
    Object.values(roads)
  );
  for (const { x, y } of labels.slice(0, 4)) {
    for (const [, cx, cy] of rings) assert.ok(Math.hypot(x - cx, y - 4 - cy) > 28);
  }
}

test("narrow, split and wide diagrams carry the same accessible, non-overlapping records in both languages", () => {
  for (const zh of [true, false]) {
    const { draw } = lesson(zh);
    for (const mode of modes)
      for (let k = 0; k <= 5; k++) {
        const baseline = inspect(draw(k, mode, 300), 300);
        for (const w of [235, 250, 265, 300, 320, 499, 500, 501, 680, 960]) {
          const frame = inspect(draw(k, mode, w), w);
          geometry(frame, w);
          assert.deepEqual(frame.table, baseline.table);
          assert.equal(frame.queue, baseline.queue);
          assert.equal(frame.pops, baseline.pops);
        }
      }
  }
});

test("the two lesson versions preserve the original maze and share the exercise, links and scripts", () => {
  const pages = ["en", "zh"].map((lang) =>
    readFileSync(join(__dirname, "../docs/BASICS/31." + lang + ".md"), "utf8").replace(/\r\n/g, "\n")
  );
  for (const page of pages) {
    assert.deepEqual(
      [...page.matchAll(/data-ai-demo="([^"]+)" data-autoplay="true"/g)].map((m) => m[1]),
      ["b31", "b31a"]
    );
    assert.match(page, /<div class="frame-picks" markdown>/);
    assert.equal(page.match(/<output aria-live="polite"><\/output>/g).length, 2);
    assert.equal(page.match(/data-correct="true"/g).length, 2);
    assert.match(page, /data-correct="true">6<\/button>/);
    assert.deepEqual(
      [...page.matchAll(/\((\?lab=b31a[^#]+)#figure-b31a\)/g)].map(([, q]) =>
        frames.read(q, "b31a", options)
      ),
      [
        [2, 0],
        [3, 0],
        [3, 1],
        [4, 1],
        [1, 2],
        [3, 3],
      ].map(([x, mode]) => ({ x, mode }))
    );
  }
  const examples = pages.map((p) => [...p.matchAll(/\x60{3}python\n([\s\S]*?)\x60{3}/g)].map((m) => m[1]));
  assert.equal(examples[0].length, 2);
  assert.deepEqual(examples[0], examples[1]);
  assert.match(examples[0][0], /def run\(use_h\)/);
  assert.match(examples[0][1], /def search\(ha, hb, reopen\)/);
  assert.deepEqual(pages[0].match(/^#{2,3} /gm), pages[1].match(/^#{2,3} /gm));
});
