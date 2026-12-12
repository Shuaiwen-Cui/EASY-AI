const test = require("node:test");
const assert = require("node:assert/strict");
const {
  route,
  combine,
  top,
  busy,
  even,
  balance,
  dispatch,
  mix,
  capacity,
  bias,
  cohort,
} = require("../docs/javascripts/moe.js");
const zh = (cn) => cn,
  en = (_, english) => english;
function close(a, b, tolerance = 1e-12) {
  assert.ok(Math.abs(a - b) < tolerance, a + " differs from " + b);
}
function total(row) {
  return row.reduce((a, b) => a + b, 0);
}

test("top-k selects by affinities, normalizes the winning set, then combines signed values", () => {
  const examples = [
    [[0], [1, 0, 0], 3],
    [[0, 1], [2 / 3, 1 / 3, 0], 1],
    [[0, 1, 2], [6 / 11, 3 / 11, 2 / 11], 23 / 11],
  ];
  for (const [idx, [ids, weights, y]] of examples.entries()) {
    const r = route(0, idx + 1);
    assert.deepEqual(r.selected, ids);
    assert.deepEqual(r.weights, weights);
    close(total(r.weights), 1);
    close(total(r.terms), y);
    close(r.y, y);
  }
  const full = mix(4, 0, 265, en);
  assert.match(full, /g = 2\/3/);
  assert.match(full, /g = 1\/3/);
  assert.match(full, /E = −3/);
  assert.doesNotMatch(full, /E = \+7/);
  assert.match(mix(4, 2, 265, en), /E = \+7/);
  assert.doesNotMatch(mix(0, 0, 265, en), /E = |g = [0-9]/);
  assert.doesNotMatch(mix(2, 0, 265, en), /E = /);
});

test("the exact tie goes to B, and only the altered gate drifts within a fixed pair", () => {
  assert.deepEqual(top([60, 25, 25], 2), [0, 1]);
  assert.deepEqual(route(5).rank, [60, 25, 25]);
  for (let d = 0; d <= 20; d++) {
    const plain = route(d),
      alternate = route(d, 2, true);
    assert.deepEqual(plain.selected, d <= 5 ? [0, 1] : [0, 2]);
    assert.deepEqual(plain.selected, alternate.selected);
    assert.deepEqual(plain.weights, d <= 5 ? [2 / 3, 1 / 3, 0] : [0.75, 0, 0.25]);
    close(plain.y, d <= 5 ? 1 : 4);
    close(alternate.y, d <= 5 ? (90 + 3 * d) / (90 - d) : (320 + 7 * d) / (80 + d));
    close(total(alternate.weights), 1);
    assert.equal(plain.y === alternate.y, d === 0);
  }
  close(combine([60, 25, 25], [0, 2]).y, 355 / 85);
  assert.deepEqual(route(6).rank, [60, 24, 26]);
});

test("offsets can balance a frozen batch or oscillate if two tokens cross the boundary", () => {
  for (let d = 0; d <= 20; d++) {
    const result = cohort(d);
    assert.deepEqual(result.choices, [d <= 5 ? [0, 1] : [0, 2], d <= 15 ? [0, 1] : [0, 2], [1, 2]]);
    assert.deepEqual(result.loads, d <= 5 ? [2, 3, 1] : d <= 15 ? [2, 2, 2] : [2, 1, 3]);
    assert.equal(total(result.loads), 6);
    for (const mode of [0, 1]) assert.ok(bias(d, mode, 265, en).includes("loads " + result.loads.join(", ")));
  }
  function offsets(step) {
    const history = [0];
    for (let i = 0; i < 4; i++) {
      const d = history.at(-1),
        [a, b, c] = cohort(d).loads;
      assert.equal(a, 2);
      assert.equal(Math.sign(b - 2) + Math.sign(c - 2), 0);
      history.push(d + Math.sign(2 - c) * step);
    }
    return history;
  }
  assert.deepEqual(offsets(6), [0, 6, 6, 6, 6]);
  assert.deepEqual(offsets(20), [0, 20, 0, 20, 0]);
});

test("all prefixes follow the same order, respect capacity and never reroute overflow", () => {
  const final = [
    { cap: 2, requests: [0, 0, 1, 0, 2, 0], skipped: [4, 6], idle: 2 },
    { cap: 3, requests: [0, 0, 1, 0, 2, 0], skipped: [6], idle: 4 },
    { cap: 4, requests: [0, 0, 1, 0, 2, 0], skipped: [], idle: 6 },
    { cap: 2, requests: [0, 0, 1, 1, 2, 2], skipped: [], idle: 0 },
  ];
  for (const [mode, { cap, requests, skipped, idle }] of final.entries()) {
    for (let t = 0; t <= 6; t++) {
      const s = dispatch(t, mode);
      assert.equal(s.cap, cap);
      assert.equal(s.events.length, t);
      assert.deepEqual(
        s.events.map((e) => e.expert),
        requests.slice(0, t)
      );
      assert.deepEqual(
        s.over.flat(),
        skipped.filter((id) => id <= t)
      );
      assert.deepEqual(
        [...s.bins.flat(), ...s.over.flat()].sort(),
        Array.from({ length: t }, (_, i) => i + 1)
      );
      for (const event of s.events) {
        const dest = event.rejected ? s.over : s.bins;
        assert.equal(dest[event.expert][event.slot], event.token);
        if (event.rejected) assert.equal(s.bins[event.expert].length, cap);
      }
      assert.ok(s.bins.every((row) => row.length <= cap));
      assert.equal(s.idle + s.served, 3 * cap);
      assert.equal(s.skipped + s.served, t);
      if (t === 6) assert.equal(s.idle, idle);
    }
  }
  assert.match(capacity(4, 0, 265, en), /t4 → A is full/);
  assert.match(capacity(6, 0, 265, en), /A wins 4\/6/);
  assert.match(capacity(6, 3, 265, zh), /A 获胜 2\/6/);
});

// Independent finite differences. Compute probabilities from perturbed logits
// and reevaluate the winning indices before counting the hard request shares.
function aux(rows, t, i, h) {
  const p = rows.map((row, r) => {
    const ex = row.map((value, j) => Math.exp(Math.log(value) + (t === r && i === j ? h : 0)));
    return ex.map((value) => value / total(ex));
  });
  const ids = p.map((row) => row.indexOf(Math.max(...row)));
  // Average the probabilities assigned by every row to every winning index.
  return (p[0].length * total(ids.map((id) => total(p.map((row) => row[id]))))) / p.length ** 2;
}

test("identical average probabilities and loss values can give different gradients", () => {
  for (const data of [busy, even]) {
    const stats = balance(data);
    assert.deepEqual(stats.demand, data === busy ? [4, 1, 1] : [2, 2, 2]);
    assert.deepEqual(stats.means, [1 / 3, 1 / 3, 1 / 3]);
    close(stats.loss, 1);
    close(stats.derivative[0][0], data === busy ? 0.06 : 0);
    const h = 1e-5;
    for (const [t, row] of data.entries()) {
      assert.equal(total(row), 100);
      close(total(stats.derivative[t]), 0);
      for (const i of row.keys()) {
        const diff = (aux(data, t, i, h) - aux(data, t, i, -h)) / (2 * h);
        close(stats.derivative[t][i], diff, 1e-9);
        if (data === even) close(diff, 0, 1e-9);
      }
    }
  }
  const lower = [
    [51, 49],
    [51, 49],
    [51, 49],
    [1, 99],
  ];
  assert.deepEqual(balance(lower).f, [0.75, 0.25]);
  close(balance(lower).loss, 0.885);
  close(aux(lower, 0, 0, 0), 0.885);
});

function paths(html) {
  return [...html.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
}
function pairs(d) {
  const values = d
    .split(/\s+/)
    .filter((x) => !/[A-Z]/.test(x))
    .map(Number);
  assert.equal(values.length % 2, 0);
  return Array.from({ length: values.length / 2 }, (_, i) => [values[2 * i], values[2 * i + 1]]);
}

test("bias plots separate left endpoints and right limits rather than drawing across the jump", () => {
  for (const w of [240, 265, 680, 760]) {
    for (const mode of [0, 1]) {
      const html = bias(5, mode, w, en);
      const traces = paths(html).map(pairs);
      assert.equal(traces.length, 4);
      const boundary = 30 + (w - 60) / 4;
      for (const i of [0, 2]) {
        const left = traces[i],
          right = traces[i + 1];
        close(left.at(-1)[0], boundary);
        close(right[0][0], boundary);
        close(left.at(-1)[1], 317 - 30 * (i === 0 ? 1 : 105 / 85));
        close(right[0][1], 317 - 30 * (i === 0 ? 4 : 355 / 85));
        assert.ok(left.every(([x]) => x <= boundary));
        assert.ok(right.every(([x]) => x >= boundary));
      }
      for (let n = 0; n <= 20; n++) {
        const chart = bias(n, mode, w, en);
        const points = [...chart.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)];
        const [, x, y] = points.at(-1);
        close(+x, 30 + (n / 20) * (w - 60));
        close(+y, 317 - 30 * route(n, 2, mode === 1).y);
      }
    }
  }
});

// Use conservative glyph widths as a dependency-free regression check.
function checkGeometry(html, w) {
  assert.doesNotMatch(html, /undefined|NaN|Infinity/);
  assert.match(html, /<svg [^>]*role="img" aria-label="[^"]+"/);
  assert.match(html, /class="moe-values"/);
  assert.match(html, /class="moe-caption"/);
  const [_, width, height] = html.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.equal(+width, w);
  const inside = (x, y) =>
    assert.ok(x >= -1e-8 && x <= w + 1e-8 && y >= 0 && y <= +height, String([x, y, width, height]));
  for (const [, x, y, a, b] of html.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    assert.ok(+a >= 0 && +b >= 0);
    inside(+x, +y);
    inside(Number(x) + Number(a), Number(y) + Number(b));
  }
  for (const [, x, y, r] of html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(Number(x) + Number(r), Number(y) + Number(r));
  }
  for (const [, a, b, x, y] of html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+a, +b);
    inside(+x, +y);
  }
  for (const d of paths(html)) {
    if (d.includes(" h ")) {
      const [, x, y, dy] = d.match(/^M ([\d.]+) ([\d.]+) h -5 V ([\d.]+) h 5$/);
      inside(x - 5, +y);
      inside(+x, +dy);
    } else for (const p of pairs(d)) inside(...p);
  }
  const labels = [];
  for (const [, x, y, anchor, value] of html.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)"[^>]*>([^<]+)<\/text>/g
  )) {
    const length = total(
      Array.from(value, (c) => (/\p{Script=Han}|\u3000/u.test(c) ? 12 : /[. ,]/.test(c) ? 4 : 7.4))
    );
    const l = x - length * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0);
    const r = l + length;
    inside(l, y - 11);
    inside(r, Number(y) + 3);
    for (const box of labels) {
      if (Math.abs(y - box.y) < 14)
        assert.ok(l >= box.r || r <= box.l, box.value + " overlaps " + value + " at " + w);
    }
    labels.push({ l, r, y, value });
  }
}

test("all 85 frames have readable text, valid coordinates and no overlapping labels", () => {
  for (const tr of [en, zh]) {
    for (const w of [240, 265, 320, 420, 680, 760]) {
      for (const [render, last, choices] of [
        [mix, 4, 3],
        [capacity, 6, 4],
        [bias, 20, 2],
      ]) {
        for (let mode = 0; mode < choices; mode++) {
          for (let n = 0; n <= last; n++) checkGeometry(render(n, mode, w, tr), w);
        }
      }
    }
  }
});
