const test = require("node:test");
const assert = require("node:assert/strict");
const {
  level,
  evidence,
  bridge,
  reverse,
  forwardBatch,
  reverseBatch,
  forward,
  posterior,
  paths,
  seeds,
  h,
} = require("../docs/javascripts/diffusion.js");

function close(actual, expected, tolerance = 1e-11) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + " differs from " + expected);
}

test("forward shrinkage controls total variance and approaches a standard Gaussian", () => {
  close(level(0).v, 0);
  for (let t = 1; t <= 8; t++) {
    const { a, v } = level(t);
    close(a, level(t - 1).a / Math.sqrt(2));
    close(v, (level(t - 1).v + 1) / 2);
    close(a * a + v, 1);
  }
  close(level(2).a, 0.5);
  close(level(2).v, 0.75);
  close(level(8).a, 1 / 16);
  for (const seed of seeds) {
    const paths = forwardBatch(seed);
    assert.equal(paths.length, 72);
    assert.equal(paths.filter((row) => row[0] === 1).length, 36);
    assert.ok(paths.every((row) => row.length === 9 && row.every((x) => Math.abs(x) < 5)));
  }
});

test("posterior weights normalize the actual component densities at every slider value", () => {
  for (const t of [1, 2, 8]) {
    for (let n = -24; n <= 24; n++) {
      const x = n * h;
      const { left, right, plus, mean } = evidence(t, x);
      close(plus, right / (left + right));
      close(plus, 1 - evidence(t, -x).plus);
      close(mean, 2 * plus - 1);
    }
  }
  close(evidence(2, 12 * h).plus, 0.75);
  close(evidence(2, 12 * h).mean, 0.5);
  close(evidence(2, 0).mean, 0);
  assert.ok(evidence(8, 12 * h).plus < evidence(2, 12 * h).plus);
});

test("the log density derivative, conditional noise and reverse mean agree", () => {
  const dx = 1e-5;
  for (let t = 1; t <= 8; t++) {
    const logq = (x) => {
      const { left, right } = evidence(t, x);
      return Math.log(left + right);
    };
    for (const x of [-2, -0.6, 0, 12 * h, 1.5]) {
      const { score, noise } = evidence(t, x);
      close(score, (logq(x + dx) - logq(x - dx)) / (2 * dx), 1e-9);
      close(score, -noise / level(t).sd);
      const r = reverse(t, x, 0.1, 1);
      close(r.mean, Math.sqrt(2) * (x - (0.5 * noise) / level(t).sd));
    }
  }
});

test("the two conditional bridges mix to the correct reverse moments", () => {
  close(bridge(2).variance, 1 / 3);
  close(bridge(2).A, Math.sqrt(2) / 3);
  close(reverse(2, 0, 0, 0).variance, 5 / 9);
  close(reverse(1, 0, 0, 0).variance, 1);
  // Numerically integrate the forward joint q(y)q(x|y) over y, without the bridge formula.
  for (const [t, x] of [
    [2, 0],
    [2, 12 * h],
    [3, -1.2],
    [8, 0.4],
  ]) {
    let mass = 0,
      first = 0,
      second = 0;
    for (let i = -900; i <= 900; i++) {
      const y = i / 100,
        { left, right } = evidence(t - 1, y);
      const w = (left + right) * Math.exp(-((x - y / Math.sqrt(2)) ** 2));
      mass += w;
      first += y * w;
      second += y * y * w;
    }
    const r = reverse(t, x, 0.1, 1);
    close(first / mass, r.mean);
    close(second / mass - (first / mass) ** 2, r.variance);
  }
});

test("the last reverse step samples the discrete posterior even with zero bridge variance", () => {
  close(bridge(1).variance, 0);
  for (const x of [-1.2, 0, 0.8]) {
    const { plus, mean } = evidence(1, x);
    const left = reverse(1, x, (1 + plus) / 2, 500),
      right = reverse(1, x, plus / 2, -500);
    close(left.mean, mean);
    close(right.mean, mean);
    assert.equal(left.draw, -1);
    assert.equal(right.draw, 1);
  }
});

test("paired runs share starts and separate at the endpoints", () => {
  for (const seed of seeds)
    for (const spread of [true, false]) {
      const runs = reverseBatch(seed, spread);
      assert.equal(runs.length, 24);
      for (const { sample, means, labels } of runs) {
        assert.equal(sample[0], means[0]);
        assert.equal(sample.length, 9);
        assert.equal(means.length, 9);
        assert.equal(labels.length, 8);
        assert.ok(sample.every((x) => Math.abs(x) < 4));
        assert.equal(Math.abs(sample[8]), 1);
        assert.equal(sample[8], labels[7]);
        assert.ok(Math.abs(means[8]) < 1);
        if (!spread) assert.ok(means.every((x) => x === 0));
      }
    }
  const first = reverseBatch(seeds[0], true);
  close(first.reduce((s, r) => s + Math.abs(r.means[8]), 0) / 24, 0.085, 0.0005);
  const bold = reverseBatch(seeds[0], false)[0];
  assert.deepEqual(bold.labels.slice(-2), [-1, 1]);
  close(bold.sample[7], -0.795, 0.0005);
  close(evidence(1, bold.sample[7]).plus, 0.095, 0.0005);
});

test("localized SVG and accessible readouts remain valid at narrow and wide sizes", () => {
  const seed = seeds[0];
  function validate(html, w) {
    assert.doesNotMatch(html, /NaN|Infinity|undefined|@CODE/);
    assert.match(html, /role="img" viewBox="[^"]+" aria-label="[^"]+"/);
    assert.ok(html.includes('viewBox="0 0 ' + w + " "));
    for (const [, value] of html.matchAll(/cx="([\d.-]+)"/g)) assert.ok(+value > 0 && +value < w);
  }
  for (const w of [270, 680])
    for (const tr of [(zh) => zh, (_, en) => en]) {
      for (let k = 0; k <= 8; k++) {
        validate(forward(k, seed, w, tr), w);
        for (const spread of [false, true]) validate(paths(k, spread, seed, w, tr), w);
      }
      for (const t of [1, 2, 8]) for (let n = -24; n <= 24; n++) validate(posterior(n, t, seed, w, tr), w);
    }
  const demo = posterior(12, 2, seed, 270, (zh) => zh);
  assert.match(demo, /75\.0%/);
  assert.match(demo, /0\.500/);
  assert.match(demo, /0\.663/);
  assert.match(demo, /−0\.765 ←/);
  assert.match(demo, /抽到 \+1<\/span><strong[^>]*>12<\/strong>/);
  assert.equal(
    demo,
    posterior(12, 2, seed, 270, (zh) => zh)
  );
});
