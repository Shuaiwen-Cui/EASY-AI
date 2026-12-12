const test = require("node:test");
const assert = require("node:assert/strict");
const {
  truth,
  forecast,
  cost,
  stats,
  softmax,
  teacherLogits,
  studentLogits,
  distill,
  surprise,
  ledger,
  direction,
  teacher,
} = require("../docs/javascripts/information.js");
const en = (_, s) => s,
  zh = (s) => s;
function close(a, b, tolerance = 2e-12) {
  assert.ok(Math.abs(a - b) < tolerance, a + " differs from " + b);
}

test("halvings add one bit each, including the endpoints and product rule", () => {
  for (let k = 0; k <= 6; k++) {
    const q = 2 ** -k;
    close(cost(q), k);
    close(cost(q, "nat"), k * Math.LN2);
    close(cost(0.3 * q), cost(0.3) + cost(q));
    const frame = surprise(k, "bit", 265, en);
    assert.equal((frame.match(/opacity="0.94"/g) || []).length, 64 * q);
    assert.ok(frame.includes(64 * q + " / 64"));
  }
  assert.equal(cost(0), Infinity);
  assert.equal(cost(Number.MIN_VALUE), 1074);
  const frame = surprise(7, "nat", 265, en);
  assert.match(frame, /0 \/ 64/);
  assert.doesNotMatch(frame, /opacity="0.94"/);
  assert.match(frame, /∞/);
});

test("the weighted areas reproduce the four-card game", () => {
  assert.deepEqual(truth, [0.5, 0.25, 0.25]);
  const q = forecast(0.75);
  assert.deepEqual(q, [0.75, 0.125, 0.125]);
  const s = stats(truth, q);
  close(s.entropy, 1.5);
  close(s.cross, (2 * cost(0.75) + 3 + 3) / 4);
  close(s.kl, 0.20751874963942188);
  close(stats(q, truth).kl, 0.18872187554086717);
  close(s.terms[0].gap, -0.29248125036057804);
  close(s.terms[1].gap, 0.25);
  close(s.terms[2].gap, 0.25);
  const html = ledger(75, "bit", 265, en);
  assert.match(html, /−0\.292/);
  assert.equal(html.match(/>\+0\.250<\/text>/g).length, 2);
  assert.match(html, /1\.708/);
  assert.match(html, /0\.208/);
});

test("for every finite slider setting CE = H + KL, in both units", () => {
  for (let n = 1; n < 100; n++) {
    const q = n / 100;
    const s = stats(truth, forecast(q)),
      nat = stats(truth, forecast(q), "nat");
    close(s.cross, 0.5 - 0.5 * Math.log2(q * (1 - q)));
    close(s.cross, stats(truth, forecast(1 - q)).cross);
    close(s.entropy + s.kl, s.cross);
    assert.equal(s.kl === 0, n === 50);
    assert.ok(s.kl >= 0);
    for (const name of ["entropy", "cross", "kl"]) close(nat[name], s[name] * Math.LN2);
    for (const row of s.terms) {
      close(row.cross, -row.p * Math.log2(row.q));
      close(row.gap, row.p * Math.log2(row.p / row.q));
    }
  }
});

test("skip empty support before arithmetic, keep real infinities in the other direction", () => {
  const allBall = [1, 0, 0];
  assert.equal(stats(allBall, allBall).kl, 0);
  assert.equal(stats(allBall, allBall).cross, 0);
  assert.equal(stats(allBall, truth).kl, 1);
  assert.equal(stats(allBall, truth).entropy, 0);
  assert.equal(stats(truth, allBall).kl, Infinity);
  assert.equal(stats(truth, forecast(0)).cross, Infinity);
  assert.equal(stats([0, 1, 0], [1, 0, 0]).kl, Infinity);
  assert.equal(stats([0, 1, 0], [0, 1, 0], "nat").kl, 0);
  assert.throws(() => stats(truth, [0.9, 0.1]), RangeError);
  assert.throws(() => stats(truth, [0.9, 0.2, -0.1]), RangeError);
  assert.throws(() => stats(truth, [0.8, 0.2, 0.2]), RangeError);
  assert.throws(() => stats(truth, [NaN, 0.2, 0.3]), RangeError);
  assert.match(ledger(100, "nat", 265, zh), /∞/);
});

test("removing Light leaves an exactly solvable reverse minimum at 2/3", () => {
  const cond = [2 / 3, 1 / 3, 0];
  let best = Infinity,
    index = -1;
  for (let n = 0; n <= 300; n++) {
    const q = forecast(n / 300, true);
    const r = stats(q, truth);
    assert.equal(stats(truth, q).kl, Infinity);
    close(r.kl, stats(q, cond).kl - Math.log2(0.75));
    if (r.kl < best) {
      best = r.kl;
      index = n;
    }
  }
  assert.equal(index, 200);
  close(best, -Math.log2(0.75));
  const html = direction(200, "bit", 265, en, true);
  assert.match(html, /0\.415 bit/);
  assert.match(html, /∞ bit/);
  assert.match(html, /Light 0%/);
  assert.match(direction(300, "bit", 265, zh, false), /1\.000 bit/);
});

test("distillation keeps hard-label loss fixed while exposing a preference for Fish", () => {
  const s = distill(1, false);
  close(s.P[0], 4 / 7);
  close(s.Q[0], 4 / 7);
  close(s.P[1], 2 / 7);
  close(s.Q[1], 1 / 7);
  close(s.kl, Math.log(2) / 7);
  close(s.gradient[1], -1 / 7);
  close(s.gradient[2], 1 / 7);
  for (const T of [1, 2, 8]) {
    const match = distill(T, true);
    assert.equal(match.kl, 0);
    close(match.cross, match.entropy);
    assert.ok(match.gradient.every((g) => g === 0));
  }
  assert.ok(distill(8, true).cross > distill(1, true).cross);
  close(distill(2, false).gradient[1] * 4, -0.1876726427121086, 1e-5);
  assert.match(teacher(2, "nat", 265, en, false), /−0\.1429/);
});

test("all logit gradients agree with numerical derivatives and the high-temperature limit", () => {
  const h = 1e-5;
  for (let n = 1; n <= 16; n++) {
    const T = n / 2;
    const { P, gradient } = distill(T, false);
    close(
      gradient.reduce((a, b) => a + b, 0),
      0
    );
    for (let k = 0; k < 3; k++) {
      const ce = (delta) => {
        const z = studentLogits.slice();
        z[k] += delta;
        const logZ = Math.log(z.reduce((a, b) => a + Math.exp(b / T), 0));
        return logZ - z.reduce((a, b, i) => a + (b * P[i]) / T, 0);
      };
      close(gradient[k], (ce(h) - ce(-h)) / (2 * h), 1e-9);
    }
    const shifted = softmax(
      teacherLogits.map((t) => t + 1000),
      T
    );
    P.forEach((p, i) => close(p, shifted[i]));
  }
  const T = 1e5;
  close(distill(T, false).gradient[1] * T * T, -Math.log(2) / 3, 1e-6);
  assert.ok(Math.abs(distill(1, false).gradient[1] + Math.log(2) / 3) > 0.08);
});

test("animated curves and point positions agree across resizes and unit changes", () => {
  for (const width of [265, 680, 265]) {
    for (const unit of ["bit", "nat"]) {
      const graph = direction(225, unit, width, en, false);
      const circles = [...graph.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)];
      const lines = [...graph.matchAll(/<polyline points="([^"]+)"/g)];
      const q = forecast(0.75);
      for (const [i, expected] of [stats(truth, q).kl, stats(q, truth).kl].entries()) {
        const x = 29 + 0.75 * (width - 48),
          y = 245 - 46 * expected;
        close(+circles[i][1], x);
        close(+circles[i][2], y);
        const curve = lines[i][1].split(" ");
        const [px, py] = curve[i === 0 ? 224 : 225].split(",").map(Number);
        close(x, px, 0.00051);
        close(y, py, 0.00051);
      }
    }
  }
});

test("every frame is accessible and finite on narrow and wide layouts", () => {
  function check(html, width) {
    assert.match(html, /<svg role="img" aria-label="[^"]+"/);
    assert.match(html, /class="if-caption"/);
    assert.match(html, /class="if-values"/);
    assert.doesNotMatch(html, /NaN|Infinity|undefined|(?:width|height)="-/);
    assert.ok(html.includes('viewBox="0 0 ' + width + " "));
  }
  for (const [tr, w] of [
    [zh, 265],
    [en, 265],
    [zh, 680],
    [en, 680],
  ]) {
    for (const unit of ["bit", "nat"]) {
      for (let i = 0; i <= 7; i++) check(surprise(i, unit, w, tr), w);
      for (let i = 0; i <= 100; i++) check(ledger(i, unit, w, tr), w);
      for (const drop of [true, false]) {
        for (let i = 0; i <= 300; i++) check(direction(i, unit, w, tr, drop), w);
      }
    }
    for (const match of [false, true]) {
      for (let i = 1; i <= 16; i++) check(teacher(i, "nat", w, tr, match), w);
    }
  }
});
