"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const labs = require("../docs/javascripts/classical.js");
const { frames } = require("../docs/javascripts/models.js");
const fmt = (x, n = 3) => (Math.abs(x) < 0.5 * 10 ** -n ? 0 : x).toFixed(n).replace("-", "−");
const make = (zh) => labs({ tr: (a, b) => (zh ? a : b), fmt }).b17a;
const { experiment } = make(false);
const xs = [-1, 0, 1];
const sum = (values) => values.reduce((s, x) => s + x, 0);
const close = (x, y, eps = 1e-11) => assert.ok(Math.abs(x - y) < eps, x + " vs " + y);
const compare = (u, v) => {
  assert.equal(u.length, v.length);
  u.forEach((x, i) => close(x, v[i]));
};
const posterior = (x, [a, b], sigma) => 1 / (1 + Math.exp(((x - b) ** 2 - (x - a) ** 2) / (2 * sigma ** 2)));
const density = (x, mu, sigma) =>
  sum(mu.map((m) => Math.exp(-((x - m) ** 2) / (2 * sigma ** 2)))) / (2 * Math.sqrt(2 * Math.PI) * sigma);

// Independent check by marginalizing over all 2^3 hidden throws.
function exhaustive(mu, sigma) {
  const terms = Array.from({ length: 8 }, (_, mask) => {
    const d2 = sum(xs.map((x, i) => (x - mu[(mask >> i) & 1]) ** 2));
    return Math.exp(-d2 / (2 * sigma ** 2)) / 8 / (Math.sqrt(2 * Math.PI) * sigma) ** 3;
  });
  const total = sum(terms);
  const marginal = xs.map((_, i) => sum(terms.filter((p, mask) => (mask >> i) & 1)) / total);
  return { marginal, logL: Math.log(total) };
}
const weightedLoss = (mu, ws) =>
  sum(xs.map((x, i) => (1 - ws[i]) * (x - mu[0]) ** 2 + ws[i] * (x - mu[1]) ** 2));
const distortion = (mu) => sum(xs.map((x) => Math.min(...mu.map((m) => (x - m) ** 2))));

test("one E, one frozen-weight M and a fresh E reproduce the first three frames and scores", () => {
  const first = experiment(1, 0),
    m = experiment(2, 0),
    again = experiment(3, 0);
  compare(first.centers, [-1, 1]);
  compare(first.weights, [0.11920292202211755, 0.5, 0.8807970779778823]);
  close(first.logL, -4.389253938647963);
  close(m.centers[1], (2 * Math.tanh(1)) / 3);
  close(m.logL, -3.8960796731271157);
  compare(first.weights, m.weights);
  compare(again.centers, m.centers);
  close(again.weights[2], 0.734087, 1e-6);
  close(again.logL, m.logL);
  close(experiment(7, 0).next[1], 0.132592, 1e-6);
  for (const mode of [0, 1, 2, 3])
    for (let n = 1; n <= 7; n++) {
      const e = experiment(n, mode);
      const expected = exhaustive(e.before, e.sigma);
      const after = exhaustive(e.centers, e.sigma);
      compare(e.shares, expected.marginal);
      close(e.logL, after.logL);
      close(e.previous, expected.logL);
      if (!e.hard) compare(e.weights, expected.marginal);
      if (n % 2 === 0) {
        const prev = experiment(n - 1, mode),
          next = experiment(n + 1, mode);
        compare(prev.weights, e.weights);
        compare(next.before, e.centers);
        compare(next.shares, after.marginal);
        close(next.logL, e.logL);
        close(prev.logL, e.previous);
      }
    }
});

test("soft M maximizes the frozen-weight fit and the likelihood gain equals fit gain plus posterior KL", () => {
  for (const mode of [0, 2, 3])
    for (const n of [2, 4, 6]) {
      const f = experiment(n, mode);
      const [l, r] = f.centers;
      const w = (2 * f.before[1]) / f.sigma ** 2;
      close(r, (2 * Math.tanh(w / 2)) / 3);
      close(l, -r);
      if (mode === 0) assert.ok(r < (2 * f.before[1]) / 3);
      if (mode === 2) assert.ok(r > 0.65);
      if (mode === 3) assert.equal(r, 0);
      const weights = f.weights;
      const mass = sum(weights);
      close(mass, 1.5);
      const loss = (mu) => weightedLoss(mu, weights);
      for (const c of [-2.5, -0.5, 0, 1, 2.1]) {
        close(loss([l, c]) - loss([l, r]), mass * (c - r) ** 2);
        close(loss([c, r]) - loss([l, r]), (3 - mass) * (c - l) ** 2);
      }
      const gain = (loss(f.before) - loss(f.centers)) / (2 * f.sigma ** 2);
      const kl = sum(
        xs.map((x, i) => {
          const p = weights[i],
            q = posterior(x, f.centers, f.sigma);
          return p * Math.log(p / q) + (1 - p) * Math.log((1 - p) / (1 - q));
        }),
      );
      assert.ok(gain >= -1e-12 && kl >= -1e-12);
      close(f.logL - f.previous, gain + kl);
      assert.ok(f.logL >= f.previous - 1e-12);
    }
});

test("hard votes lower the K-means cost but can hurt the same observed likelihood", () => {
  for (const n of [1, 2]) compare(experiment(n, 0).centers, experiment(n, 1).centers);
  const soft = experiment(3, 0),
    hard = experiment(3, 1),
    m = experiment(4, 1);
  compare(hard.shares, soft.weights);
  compare(hard.weights, [0, 0, 1]);
  close(soft.logL, hard.logL);
  compare(m.centers, [-0.5, 1]);
  close(distortion(hard.centers), 0.7424497952992589);
  close(distortion(m.centers), 0.5);
  close(m.logL, -4.139308683300098);
  assert.ok(m.logL < hard.logL);
  compare(experiment(7, 1).centers, m.centers);
  // After hard rounding, weights and true responsibilities remain distinct.
  const frozen = experiment(7, 1);
  assert.ok(frozen.shares[1] > 0 && frozen.shares[1] < 0.5);
  assert.equal(frozen.weights[1], 0);
});

test("a likelihood increase can hide local drops and coincident components can get stuck", () => {
  const separate = experiment(1, 2),
    next = experiment(2, 2);
  assert.ok(next.density(-1) < separate.density(-1));
  assert.ok(next.density(1) < separate.density(1));
  assert.ok(next.density(0) > separate.density(0));
  assert.ok(next.logL > separate.logL);
  for (let i = 1; i <= 7; i++) {
    const tied = experiment(i, 3);
    assert.equal(separate.sigma, tied.sigma);
    compare(tied.weights, [0.5, 0.5, 0.5]);
    compare(tied.centers, [0, 0]);
    close(tied.logL, -4.677374, 1e-6);
    assert.ok(tied.logL < separate.logL);
    if (i % 2 === 0) assert.match(make(false).draw(i, 3, 265), /same weights and get mean 0/);
  }
});

function geometry(panel) {
  const font = +panel.match(/font-size:([\d.]+)px/)[1];
  assert.ok((font * 240) / 300 >= 12);
  const words = [];
  for (const [, x, y, anchor, s] of panel.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g,
  )) {
    const width =
      sum([...s].map((c) => (/[\u4e00-\u9fff]/.test(c) ? 1.02 : /[. ]/.test(c) ? 0.38 : 0.68))) * font;
    const start = +x - width * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0);
    const end = start + width;
    assert.ok(start >= 0 && end <= 300 && +y >= font * 0.95 && +y + font * 0.3 <= 218, s);
    for (const prev of words)
      assert.ok(
        Math.abs(+y - prev.y) > font * 1.1 || start >= prev.end || end <= prev.start,
        s + " overlaps " + prev.s,
      );
    words.push({ start, end, y: +y, s });
  }
  for (const [, x, y, w, h] of panel.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g,
  )) {
    assert.ok(+x >= 0 && +w >= 0 && +x + +w <= 300 && +y >= 0 && +h >= 0 && +y + +h <= 218);
    if (+h === 16)
      for (const prev of words)
        assert.ok(
          prev.y + font * 0.3 < +y ||
            prev.y - font * 0.95 > +y + +h ||
            prev.start >= +x + +w ||
            prev.end <= +x,
        );
  }
  for (const [, x, y, r] of panel.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    assert.ok(+x - r >= 0 && +x + +r <= 300 && +y - r >= 0 && +y + +r <= 218);
  }
}
test("each frame is legible at phone width and bars, curves, markers and readouts match the model", () => {
  for (const zh of [true, false]) {
    const lab = make(zh);
    for (const [mode, [, v]] of lab.options.choices.entries())
      for (let k = 1; k <= 7; k++) {
        const f = experiment(k, v);
        const shareLink = new URL(frames.url("https://example.org/BASICS/17/", "b17a", k, mode));
        assert.deepEqual(frames.read(shareLink.search, "b17a", lab.options), { x: k, mode });
        for (const width of [265, 320, 680]) {
          const html = lab.draw(k, v, width);
          assert.doesNotMatch(html, /NaN|undefined|Infinity/);
          if (!zh) assert.doesNotMatch(html, /[\u4e00-\u9fff]/);
          const charts = [
            ...html.matchAll(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 300 218">([\s\S]*?)<\/svg>/g),
          ];
          assert.equal(charts.length, 2);
          for (const [, , panel] of charts) geometry(panel);
          const [first, second] = charts.map((m) => m[2]);
          const segments = [...first.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="16"/g)];
          assert.equal(segments.length, 6);
          f.weights.forEach((weight, i) => {
            const [a, b] = segments.slice(2 * i, 2 * i + 2);
            close(+a[1], 35);
            close(+a[3] / 116, 1 - weight);
            close(+a[1] + +a[3], +b[1]);
            close(+b[3] / 116, weight);
            close(+b[1] + +b[3], 151);
            assert.ok(charts[0][1].includes(fmt(weight, 4)));
            assert.ok(first.includes(">" + fmt(weight * xs[i], 4) + "</text>"));
            assert.ok(charts[1][1].includes(fmt(f.density(xs[i]))));
          });
          const lines = [...second.matchAll(/<polyline points="([^"]+)"/g)];
          assert.equal(lines.length, f.update ? 2 : 1);
          lines.forEach(([, coords], i) => {
            const mu = f.update && i === 0 ? f.before : f.centers;
            const pts = coords.split(" ").map((p) => p.split(",").map(Number));
            assert.equal(pts.length, 121);
            pts.forEach(([x, y], j) => {
              assert.ok(x >= 39 && x <= 275 && y >= 24 && y <= 148);
              close((x - 157) / 59, (j - 60) / 30);
              close((148 - y) / 155, density((j - 60) / 30, mu, f.sigma));
            });
          });
          const dots = [...second.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="4.5"/g)];
          assert.equal(dots.length, 3);
          dots.forEach(([, x, y], i) => {
            close((x - 157) / 59, xs[i]);
            close((148 - y) / 155, density(xs[i], f.centers, f.sigma));
          });
          close((+second.match(/<circle cx="([^"]+)" cy="148" r="7"/)[1] - 157) / 59, f.centers[0]);
          close((+second.match(/<rect x="([^"]+)" y="143.2"/)[1] + 4.8 - 157) / 59, f.centers[1]);
          const readings = [...html.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
          assert.deepEqual(
            readings,
            [...f.centers, f.logL].map((z) => fmt(z, 4)),
          );
        }
      }
  }
});

test("both lesson pages link to the same reproducible teaching frames", () => {
  let other;
  for (const lang of ["zh", "en"]) {
    const md = readFileSync(path.join(__dirname, "../docs/BASICS/17." + lang + ".md"), "utf8");
    assert.match(md, /data-ai-demo="b17a" data-autoplay="true"/);
    const ids = [...md.matchAll(/\]\((\?lab=b17a[^)]+)\)/g)].map((m) => {
      const url = new URL(m[1], "https://example.org/BASICS/17/");
      assert.equal(url.hash, "#figure-b17a");
      return frames.read(url.search, "b17a", make(lang === "zh").options);
    });
    assert.deepEqual(
      ids.map((v) => [v.x, v.mode]),
      [
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [3, 1],
        [4, 1],
        [2, 2],
        [2, 3],
      ],
    );
    const python = md
      .split("\x60\x60\x60python")
      .slice(1)
      .map((p) => p.split("\x60\x60\x60")[0]);
    const math = [...md.matchAll(/\$\$([\s\S]+?)\$\$/g)].map((m) => m[1]);
    const quizzes = md.match(/data-correct="true"/g);
    assert.equal(quizzes.length, 2);
    assert.equal(python.length, 2);
    if (other) assert.deepEqual({ python, math }, other);
    other = { python, math };
  }
});
