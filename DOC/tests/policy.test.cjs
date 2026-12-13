const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const {
  sigmoid,
  step,
  baseline,
  group,
  initial,
  bounds,
  draw,
  probabilities,
  bases,
  methods,
} = require("../docs/javascripts/policy.js");

function near(x, y, tolerance = 1e-11) {
  assert.ok(Math.abs(x - y) < tolerance, x + " differs from " + y);
}
function equalList(xs, ys) {
  assert.equal(xs.length, ys.length);
  xs.forEach((x, i) => near(x, ys[i]));
}

test("a zero on road B can lower its odds, and the sampled score matches a log-probability derivative", () => {
  const rewards = [2, 0, 6];
  for (const b of bases) {
    for (const [i, r] of rewards.entries()) {
      const d = step(i, b);
      const h = 1e-5;
      const logPi = (t) => Math.log(i === 0 ? 1 - sigmoid(t) : sigmoid(t));
      const z = (logPi(h) - logPi(-h)) / (2 * h);
      near(d.z, z, 1e-9);
      near(d.r, r);
      near(d.g, (r - b) * z, 1e-9);
      near(d.theta, 0.4 * d.g);
      near(Math.log(d.next / (1 - d.next)), d.theta);
      assert.ok(d.next > 0 && d.next < 1);
    }
  }
  assert.equal(step(1, 0).next, 0.5);
  equalList(
    [0, 1, 2].map((i) => step(i, 2.5).g),
    [0.25, -1.25, 1.75]
  );
  equalList(
    [0, 1, 2].map((i) => step(i, 2.5).next),
    [0.52497918747894, 0.37754066879815, 0.66818777216817]
  );
});

test("exact action probabilities reproduce the reward slope and the entire baseline parabola", () => {
  for (const p of [...probabilities, 0.03, 0.49, 0.99]) {
    const theta = Math.log(p / (1 - p)),
      h = 1e-5;
    const J = (t) => 2 * (1 - sigmoid(t)) + (6 * sigmoid(t)) / 2;
    const slope = (J(theta + h) - J(theta - h)) / (2 * h);
    for (let i = 0; i <= 32; i++) {
      const b = i / 4;
      const a = baseline(p, b);
      equalList(
        a.rows.map((d) => d.prob),
        [1 - p, p / 2, p / 2]
      );
      equalList(
        a.rows.map((d) => d.g),
        [(b - 2) * p, -b * (1 - p), (6 - b) * (1 - p)]
      );
      near(a.mean, slope, 1e-9);
      near(a.best, 3 - p);
      near(a.reward, J(theta));
      near(a.variance, 9 * p * (1 - p) ** 2 + p * (1 - p) * (b - (3 - p)) ** 2);
    }
    near(baseline(p, 3 - p).variance, 9 * p * (1 - p) ** 2);
  }
  equalList(
    [0, 2.5, 8].map((b) => baseline(0.5, b).variance),
    [2.6875, 1.125, 8.6875]
  );
  equalList(
    [2.75, 2.25].map((b) => baseline(0.75, b).variance),
    [0.46875, 0.421875]
  );
});

const meanGrid = [0, 0, -0.5, 1, 0, 0, -0.5, 1, -0.5, -0.5, 0, 0, 1, 1, 0, 0];
const fixedGrid = [0.25, 0.25, -0.5, 1, 0.25, 0.25, -0.5, 1, -0.5, -0.5, -1.25, 0.25, 1, 1, 0.25, 1.75];

test("all ordered pairs, exact moments, centered weights and the zero-spread convention", () => {
  const expected = {
    mean: [meanGrid, 0.125, 0.296875],
    loo: [meanGrid.map((x) => 2 * x), 0.25, 1.1875],
    fixed: [fixedGrid, 0.25, 0.5625],
    standard: [meanGrid.map((x) => 0.5 * Math.sign(x)), 0, 0.125],
  };
  for (const method of methods) {
    const [grid, m, v] = expected[method];
    const data = group(method, false);
    equalList(
      data.cells.map((c) => c.g),
      grid
    );
    equalList([data.mean, data.variance, data.bias], [m, v, m - 0.25]);
    for (const [idx, cell] of data.cells.entries()) {
      const i = idx >> 2,
        j = idx % 4;
      const r = [2, 2, 0, 6];
      equalList(
        [cell.i, cell.j, cell.prob, cell.avg, cell.sd],
        [i, j, 1 / 16, (r[i] + r[j]) / 2, Math.abs(r[i] - r[j]) / 2]
      );
      for (const [row, sample] of cell.rows.entries()) {
        const key = row === 0 ? i : j;
        const other = row === 0 ? j : i;
        const b = method === "fixed" ? 2.5 : method === "loo" ? r[other] : cell.avg;
        const w = method === "standard" ? Math.sign(r[key] - r[other]) : r[key] - b;
        const z = key < 2 ? -0.5 : 0.5;
        equalList(
          [sample.r, sample.k, sample.b, sample.w, sample.z, sample.g],
          [r[key], key, b, w, z, w * z]
        );
      }
    }
  }
});

test("a copied draw is a dependent sample, including for a leave-one-out baseline", () => {
  for (const method of methods) {
    const data = group(method, true);
    const enabled = data.cells.filter((c) => c.prob);
    assert.equal(enabled.length, 4);
    assert.ok(enabled.every((c) => c.i === c.j && c.prob === 0.25));
    if (method === "fixed") {
      equalList([data.mean, data.variance, data.bias], [0.25, 1.125, 0]);
    } else {
      assert.ok(enabled.every((c) => c.g === 0));
      equalList([data.mean, data.variance, data.bias], [0, 0, -0.25]);
    }
  }
});

test("the self-inclusion factor holds for larger groups and standardizing two draws loses reward margins", () => {
  for (const high of [6, 10]) {
    const rewards = [2, 2, 0, high];
    for (const n of [2, 3, 4]) {
      let loo = 0,
        center = 0,
        standard = 0;
      const groups = 4 ** n;
      for (let index = 0; index < groups; index++) {
        const tickets = Array.from({ length: n }, (_, i) => Math.floor(index / 4 ** i) % 4);
        const total = tickets.reduce((a, k) => a + rewards[k], 0);
        const avg = total / n;
        const sd = Math.sqrt(tickets.reduce((a, k) => a + (rewards[k] - avg) ** 2, 0) / n);
        for (const t of tickets) {
          const z = t < 2 ? -0.5 : 0.5;
          const other = (total - rewards[t]) / (n - 1);
          const term = (rewards[t] - other) * z;
          const centered = (rewards[t] - avg) * z;
          near(centered, (term * (n - 1)) / n);
          loo += term / (n * groups);
          center += centered / (n * groups);
          if (sd) standard += centered / (sd * n * groups);
        }
      }
      near(loo, (high / 2 - 2) / 4);
      near(center, (loo * (n - 1)) / n);
      if (n === 2) near(standard, 0);
    }
  }
});

function geometry(svg) {
  assert.match(svg, /<svg role="img" aria-label="[^"]+"/);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined|null|width="-|height="-/);
  const h = +svg.match(/viewBox="0 0 336 (\d+)"/)[1];
  function inside(x, y) {
    assert.ok(x >= 0 && x <= 336 && y >= 0 && y <= h, "Outside viewBox: " + [x, y]);
  }
  for (const [, x, y, w, height] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +w, +y + +height);
  }
  for (const [, x, y, r] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(+x - r, +y - r);
    inside(+x + +r, +y + +r);
  }
  for (const [, d] of svg.matchAll(/<path d="([^"]+)"/g)) {
    const parts = d.match(/[MLHVv]|-?\d+(?:\.\d+)?(?:e-?\d+)?/g);
    let x = 0,
      y = 0;
    for (let i = 0; i < parts.length; ) {
      const command = parts[i++];
      if (command === "H") x = +parts[i++];
      else if (command === "V" || command === "v") y = (command === "v" ? y : 0) + Number(parts[i++]);
      else {
        assert.match(command, /^[ML]$/);
        x = +parts[i++];
        y = +parts[i++];
      }
      inside(x, y);
    }
  }
  // Conservative estimates in viewBox units, independent of the client font.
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

test("both languages expose exact readings and bounded geometry for every reachable frame", () => {
  let frames = 0;
  function check(kind, state, zh) {
    const [min, max] = bounds(kind, state);
    for (let frame = min; frame <= max; frame++) {
      const view = draw(kind, { ...state, frame }, zh);
      if (kind === "group") {
        assert.equal(view.selected, frame * (state.copy ? 5 : 1));
        assert.ok(view.all.cells[view.selected].prob > 0);
        assert.ok(view.spoken.includes(view.avg));
        assert.equal(view.detail.length, 2);
      } else {
        geometry(view.svg);
        assert.ok(view.svg.includes(view.spoken));
      }
      assert.ok(view.parts.every(([k, v]) => view.spoken.includes(k + " " + v)));
      assert.ok(view.note);
      assert.doesNotMatch(view.spoken + view.note, /NaN|undefined|Infinity/);
      frames++;
    }
  }
  for (const zh of [true, false]) {
    for (const which of [0, 1, 2])
      for (const base of [0, 1, 2]) check("step", { ...initial("step"), which, base }, zh);
    for (const policy of [0, 1, 2])
      for (const zoom of [false, true]) check("baseline", { ...initial("baseline"), policy, zoom }, zh);
    for (const method of [0, 1, 2, 3])
      for (const copy of [false, true]) check("group", { ...initial("group"), method, copy }, zh);
  }
  assert.equal(frames, 478);
});

test("both policy lessons carry the same math, sections, experiments and sources", () => {
  const texts = ["zh", "en"].map((lang) =>
    readFileSync(join(__dirname, "../docs/BASICS/policy." + lang + ".md"), "utf8").replace(/\r\n/g, "\n")
  );
  for (const text of texts) {
    assert.deepEqual(
      [...text.matchAll(/^## .+ \{ #(\w+) \}$/gm)].map((m) => m[1]),
      ["intuition", "derive", "research", "ppo"]
    );
    assert.deepEqual(
      [...text.matchAll(/data-policy="(\w+)"/g)].map((m) => m[1]),
      ["step", "baseline", "group"]
    );
    assert.equal(text.match(/data-correct="true"/g).length, 3);
    assert.match(text, /arxiv.org\/pdf\/2402\.14740#page=6/);
    assert.match(text, /arxiv.org\/pdf\/2402\.03300#page=13/);
  }
  const python = (t) => t.match(/\x60{3}python\n([\s\S]*?)\x60{3}/)[1];
  assert.equal(python(texts[0]), python(texts[1]));
  for (const pat of [/^\$\$\n[\s\S]*?^\$\$$/gm, /^#{2,3} /gm, /https:\/\/[^)]+/g]) {
    assert.deepEqual(texts[0].match(pat), texts[1].match(pat));
  }
});
