const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const {
  project,
  read,
  trace,
  heads,
  pool,
  draw,
  initial,
  groups,
  lengths,
  batches,
} = require("../docs/javascripts/kvcache.js");

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-11, actual + " differs from " + expected);
const closeList = (numbers, answer) => {
  assert.equal(numbers.length, answer.length);
  numbers.forEach((n, i) => near(n, answer[i]));
};

test("the miniature decoder retains its first key and value but changes the query and probability", () => {
  const first = trace(0, 0),
    second = trace(2, 0),
    third = trace(4, 0);
  assert.deepEqual([first.result.q, second.result.q, third.result.q], [0, 1, 0]);
  assert.deepEqual(second.pairs, third.pairs.slice(0, 2));
  closeList(
    third.pairs.map((p) => p.k),
    [0, -Math.log(3), 0]
  );
  closeList(
    third.pairs.map((p) => p.v),
    [1, 0, 2]
  );
  closeList(first.result.p, [1]);
  closeList(second.result.p, [0.75, 0.25]);
  closeList(third.result.p, [1 / 3, 1 / 3, 1 / 3]);
  closeList(third.result.terms, [1 / 3, 0, 2 / 3]);
  closeList([first.result.c, second.result.c, third.result.c], [1, 0.75, 1]);
  // Even an identical next query has a different denominator after the append.
  closeList(read(1, third.pairs).p, [3 / 7, 1 / 7, 3 / 7]);
});

test("the edited subject corrupts a value with exactly the same scores and attention map", () => {
  const bug = trace(5, 1),
    frog = trace(5, 2),
    stale = trace(5, 3);
  near(bug.result.c, -1 / 3);
  assert.deepEqual(frog.ids, stale.ids);
  assert.deepEqual(stale.pairs[0], project(0));
  assert.deepEqual(frog.pairs[0], project(1));
  closeList(frog.result.scores, stale.result.scores);
  closeList(frog.result.p, stale.result.p);
  near(frog.result.c, 1 / 3);
  near(stale.reference.c, frog.result.c);
  near(stale.result.c, 1);
  near(stale.result.c - stale.reference.c, 2 / 3);
  for (let mode = 0; mode < 4; mode++)
    for (let frame = 0; frame < 6; frame++) {
      const d = trace(frame, mode),
        n = [1, 2, 2, 3, 3, 3][frame];
      assert.equal(d.n, n);
      assert.equal(d.show, frame !== 1 && frame !== 3);
      assert.equal(d.reused, n === 3 && mode === 2 ? 0 : n - 1);
      assert.equal(d.computed, n === 3 && mode === 2 ? 5 : n);
      assert.equal(d.baseline, [0, 1, 3, 6][n]);
      assert.equal(d.stale, mode === 3 && n === 3);
      near(
        d.result.p.reduce((a, b) => a + b),
        1
      );
      if (!d.stale) near(d.result.c, d.reference.c);
      const view = draw("trace", { ...initial(), mode, frame }, false);
      assert.equal(view.pairs[2][1], d.computed + " / " + d.baseline);
      assert.equal(view.svg.includes("Stale"), d.stale);
      if (d.show) near(+view.pairs[0][1].replace("−", "-"), +d.result.c.toFixed(4));
    }
});

test("all query assignments account for the same eight queries and per-layer score count", () => {
  assert.deepEqual(groups, [8, 4, 2, 1]);
  const reference = [
    [0, 1, 2, 3, 4, 5, 6, 7],
    [0, 0, 1, 1, 2, 2, 3, 3],
    [0, 0, 0, 0, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ];
  for (const [frame, g] of groups.entries()) {
    for (const n of lengths)
      for (const batch of batches)
        for (let query = 0; query < 8; query++) {
          const d = heads(frame, n, batch, query);
          assert.deepEqual(d.owners, reference[frame]);
          assert.equal(d.owner, reference[frame][query]);
          assert.equal(d.first, reference[frame].indexOf(d.owner) + 1);
          assert.equal(d.last, reference[frame].lastIndexOf(d.owner) + 1);
          assert.equal(d.perToken, 4096 * g);
          assert.equal(d.bytes, d.mib * 1048576);
          assert.equal(d.mib, ([32, 16, 8, 4][frame] * batch * n) / 1024);
          assert.equal(d.scores, 8 * n);
          const view = draw("heads", { frame, n, batch, query }, false);
          assert.deepEqual(
            view.pairs.map((pair) => pair[1]),
            ["Q" + (query + 1) + " → " + (d.owner + 1), d.mib + " MiB", d.scores]
          );
          const tracks = [...view.svg.matchAll(/<path d="M([\d.]+) 60C[^"]*? ([\d.]+) 109"/g)];
          assert.equal(tracks.length, 8);
          tracks.forEach(([, x, to], i) => {
            near(+x, 20 + 40 * i);
            near(+to, (320 * (reference[frame][i] + 0.5)) / g);
          });
        }
  }
  assert.deepEqual(heads(2, 4096, 4, 4).totals, [512, 256, 128, 64]);
});

test("pooling projection coefficients generally changes both outputs, with a lossless control case", () => {
  const expected = [
    [0.9, 0.5, 0.75, 0.25],
    [0.9, 0.5, 0.75, 0.75],
    [0.9, 0.1, 0.9, 0.1],
    [0.9, 1.5, 1.5, 0.5],
  ];
  for (let mode = 0; mode < 4; mode++) {
    const data = pool(mode);
    near(data.key, Math.log(mode === 2 ? 9 : 3));
    near(data.value, mode === 3 ? 2 : 1);
    closeList(
      [...data.before, ...data.after].map((row) => row.c),
      expected[mode]
    );
    for (const i of [0, 1]) {
      const p = 1 / (1 + Math.exp(-data.q[i] * data.key));
      near(data.after[i].p[0], p);
      near(data.after[i].c, p * data.value);
    }
  }
  const same = pool(1);
  near((same.before[0].c + same.before[1].c) / 2, 0.7);
  near(same.after[0].c, 0.75);
});

// The SVG units scale together. Check label spacing at the 15-unit type size,
// plus every rectangle, path endpoint and Bezier control point in the viewBox.
function geometry(svg) {
  assert.match(svg, /<svg role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined|null|width="-|height="-/);
  const h = +svg.match(/viewBox="0 0 320 (\d+)"/)[1];
  function inside(x, y) {
    assert.ok(x >= 0 && x <= 320 && y >= 0 && y <= h, "Outside viewBox: " + [x, y]);
  }
  for (const [, x, y, width, height] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +width, +y + +height);
  }
  for (const [, d] of svg.matchAll(/<path d="([^"]+)"/g)) {
    const parts = d.match(/[MLCHh]|-?\d+(?:\.\d+)?/g);
    let x = 0,
      y = 0;
    for (let i = 0; i < parts.length; ) {
      const command = parts[i++];
      if (command === "H" || command === "h") {
        x = (command === "h" ? x : 0) + Number(parts[i++]);
        inside(x, y);
      } else {
        assert.match(command, /^[MLC]$/);
        for (let j = 0; j < (command === "C" ? 3 : 1); j++) {
          x = +parts[i++];
          y = +parts[i++];
          inside(x, y);
        }
      }
    }
  }
  const lines = new Map();
  for (const [, cx, cy, txt] of svg.matchAll(/<text x="([^"]+)" y="([^"]+)" [^>]*>([^<]+)<\/text>/g)) {
    const width = Array.from(txt).reduce(
      (s, c) => s + (/[\u3400-\u9fff]/u.test(c) ? 15 : /[ .i,l]/.test(c) ? 5 : 10),
      0
    );
    const left = +cx - width / 2,
      right = +cx + width / 2;
    inside(left, +cy - 13);
    inside(right, +cy + 4);
    const line = lines.get(cy) || [];
    for (const [l, r] of line) assert.ok(left >= r || right <= l, "Label collision: " + txt);
    line.push([left, right]);
    lines.set(cy, line);
  }
}

test("bilingual diagrams keep text and geometry inside the scalable frame under every control combination", () => {
  let total = 0;
  function check(name, settings, zh) {
    const d = draw(name, settings, zh);
    geometry(d.svg);
    assert.ok(d.note && d.spoken);
    assert.ok(d.pairs.every(([k, v]) => d.spoken.includes(k + " " + v)));
    total++;
  }
  for (const zh of [true, false]) {
    for (let frame = 0; frame < 6; frame++)
      for (let mode = 0; mode < 4; mode++) {
        check("trace", { ...initial(), frame, mode }, zh);
        if (frame < 4) check("pool", { ...initial(), frame, mode }, zh);
      }
    for (let frame = 0; frame < 4; frame++)
      for (const n of lengths)
        for (const batch of batches)
          for (let query = 0; query < 8; query++) {
            check("heads", { frame, n, batch, query }, zh);
          }
  }
  assert.equal(total, 848);
});

test("both lesson editions keep the same scenes, formulas, paper comparison and executable example", () => {
  const texts = ["zh", "en"].map((lang) =>
    readFileSync(join(__dirname, "../docs/TOPICS/kvcache." + lang + ".md"), "utf8").replace(/\r\n/g, "\n")
  );
  for (const text of texts) {
    assert.deepEqual(
      [...text.matchAll(/^## .+ \{ #(\w+) \}$/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...text.matchAll(/data-kvcache="(\w+)"/g)].map((m) => m[1]),
      ["trace", "heads", "pool"]
    );
    assert.equal(text.match(/data-correct="true"/g).length, 2);
    assert.match(text, /aclanthology.org\/2023.emnlp-main.298.pdf#page=3/);
  }
  const python = (t) => t.match(/\x60{3}python\n([\s\S]*?)\x60{3}/)[1];
  assert.equal(python(texts[0]), python(texts[1]));
  for (const pat of [/^\$\$\n[\s\S]*?^\$\$$/gm, /^#{2,3} /gm, /^\| [MG][QH]A.*XXL.*$/gm]) {
    assert.deepEqual(texts[0].match(pat), texts[1].match(pat));
  }
});
