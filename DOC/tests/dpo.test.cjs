const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = join(__dirname, "../docs/javascripts/dpo.js");
const {
  score,
  trajectory,
  calibrate,
  optimum,
  weightsFor,
  initial,
  last,
  draw,
  refs,
  policies,
  rates,
  ratios,
  stepSize,
} = require(source);
function near(x, y, eps = 1e-11) {
  assert.ok(Math.abs(x - y) < eps, x + " differs from " + y);
}
function list(xs, ys, eps) {
  assert.equal(xs.length, ys.length);
  xs.forEach((v, i) => near(v, ys[i], eps));
}

test("DPO distinguishes generation, conditioning on the compared answers and predicting the preference", () => {
  const s = score([4, 1, 8]);
  list(s.p, [4 / 13, 1 / 13, 8 / 13]);
  list(s.r, [0.5, 0.25, 0.25]);
  list([s.ratio, s.base, s.change, s.q, s.loss], [4, 2, 2, 2 / 3, Math.log(1.5)]);
  near(s.p[0] / (s.p[0] + s.p[1]), 0.8);
  assert.ok(s.p[0] < s.r[0] && s.p[1] < s.r[1] && s.p[2] > s.r[2]);
  list(
    refs.map((r) => score([4, 1, 8], r).q),
    [2 / 3, 4 / 5, 1 / 2]
  );
  for (const r of refs)
    for (const p of policies)
      for (const beta of rates) {
        const x = score(p, r, beta);
        const odds = ((p[0] * r[1]) / (p[1] * r[0])) ** beta;
        near(x.q, odds / (1 + odds));
        near(x.loss, -Math.log(x.q));
        near(
          score(
            p.map((v) => v * 11),
            r.map((v) => v * 7),
            beta
          ).q,
          x.q
        );
        near(score([p[1], p[0], p[2]], [r[1], r[0], r[2]], beta).q, 1 - x.q);
      }
});

test("the KL identity recovers the same Bradley-Terry choice for different reference models", () => {
  const reward = [1.1, -0.2, 0.75];
  function kl(p, r) {
    return p.reduce((s, v, i) => s + v * Math.log(v / r[i]), 0);
  }
  for (const ref of refs)
    for (const beta of rates) {
      const r = ref.map((x) => x / ref.reduce((a, b) => a + b, 0));
      const weights = r.map((x, i) => x * Math.exp(reward[i] / beta));
      const Z = weights.reduce((a, b) => a + b, 0);
      const opt = weights.map((x) => x / Z);
      near(score(opt, r, beta).q, 1 / (1 + Math.exp(-1.3)));
      for (const p of [[0.3, 0.2, 0.5], opt]) {
        const value = p.reduce((s, v, i) => s + v * reward[i], 0) - beta * kl(p, r);
        near(value, beta * Math.log(Z) - beta * kl(p, opt));
      }
    }
});

test("all six updates agree with finite differences and share the loss even when A moves in opposite directions", () => {
  const first = [
    [4 / 7, 1 / 7, 2 / 7],
    [4 / 9, 1 / 9, 4 / 9],
    [4 / 13, 1 / 13, 8 / 13],
  ];
  const h = 1e-5;
  for (const beta of rates)
    for (const m of [0, 1, 2]) {
      const rows = trajectory(m, beta);
      assert.equal(rows.length, 7);
      near(rows[0].t, 0);
      near(rows[1].t, beta * Math.log(2));
      if (beta === 1) list(rows[1].p, first[m]);
      for (const [k, row] of rows.entries()) {
        const t = row.t;
        const L = (x) => Math.log(1 + Math.exp(-beta * x));
        const logA = (x) => Math.log(2 / (2 + Math.exp(-x) + Math.exp(m * x)));
        near(row.grad, (L(t + h) - L(t - h)) / (2 * h), 1e-8);
        near(row.p[1] - m * row.p[2], (logA(t + h) - logA(t - h)) / (2 * h), 1e-8);
        near(row.u - row.v, t);
        near(row.loss, trajectory(0, beta)[k].loss);
        near(row.p[0], Math.exp(logA(t)));
        near(row.delta, -stepSize * row.grad);
        if (k === 0) continue;
        near(t, rows[k - 1].t + rows[k - 1].delta);
        assert.ok(row.loss < rows[k - 1].loss);
        assert.equal(row.p[0] > rows[k - 1].p[0], m === 0);
      }
    }
});

test("Cal-DPO is evaluated at beta one and minimized only along the chosen ratio", () => {
  list(
    [2, 4, 8].map((w) => calibrate(4, w).cal),
    [0.543318, 0.883799, 1.837263],
    1e-6
  );
  for (const a of ratios) {
    const best = optimum(a),
      minimum = calibrate(a, best);
    near(minimum.u + minimum.v, 0);
    const d = Math.log(a / 2);
    near(minimum.penalty, 0.5 * (d - 1) ** 2);
    const grid = weightsFor(a);
    assert.ok(grid.includes(best));
    assert.equal(new Set(grid).size, grid.length);
    for (const w of grid) {
      const s = calibrate(a, w);
      near(s.loss, Math.log(1 + 2 / a));
      near(s.u, Math.log((2 * a) / (a + 1 + w)));
      near(s.v, Math.log(4 / (a + 1 + w)));
      near(s.cal - minimum.cal, (s.u + s.v) ** 2 / 2);
      assert.ok(s.cal >= minimum.cal - 1e-12);
    }
  }
  near(score([4, 1, 3, 5], [2, 1, 0.5, 0.5]).loss, calibrate(4, 8).loss);
});

function geometry(view) {
  const { svg, spoken, note, stats } = view;
  assert.ok(svg.includes('role="img" aria-label="' + spoken + '"'));
  assert.ok(note && stats.every(([label, value]) => spoken.includes(label + " " + value)));
  assert.doesNotMatch(svg, /NaN|undefined|null|Infinity|height="-|width="-/);
  const height = Number(svg.match(/viewBox="0 0 340 (\d+)"/)[1]);
  function inside(x, y) {
    assert.ok(x >= 0 && x <= 340 && y >= 0 && y <= height, "Outside frame " + [x, y, height]);
  }
  for (const [, x, y, dx, dy] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +dx, +y + +dy);
  }
  for (const [, x, y, r] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
  const labels = [];
  for (const [, x, y, anchor, label] of svg.matchAll(
    /<text x="([^"]+)" y="([^"]+)" text-anchor="(\w+)" [^>]*>([^<]*)<\/text>/g
  )) {
    const width = [...label].reduce(
      (s, c) => s + (/[\u3400-\u9fff%]/u.test(c) ? 15 : /[ .,li·]/.test(c) ? 5 : /[mwW]/.test(c) ? 13 : 9.8),
      0
    );
    const left = +x - width * { start: 0, end: 1, middle: 0.5 }[anchor],
      right = left + width;
    inside(left, y - 13);
    inside(right, +y + 4);
    for (const old of labels)
      if (Math.abs(old.y - y) < 17)
        assert.ok(left >= old.right || right <= old.left, "Label collision " + label + " " + old.label);
    labels.push({ left, right, y, label });
  }
  assert.ok(labels.length >= 10);
}

test("every frame and control combination fits the SVG and exposes numerical readings in both languages", () => {
  let count = 0;
  function check(kind, s, zh) {
    for (let frame = 0; frame <= last(kind, s); frame++) {
      const view = draw(kind, { ...s, frame }, zh);
      geometry(view);
      count++;
    }
  }
  for (const zh of [false, true]) {
    for (const ref of [0, 1, 2])
      for (const policy of [0, 1, 2]) check("odds", { ...initial("odds"), ref, policy }, zh);
    for (const m of [0, 1, 2])
      for (const beta of [0, 1, 2]) check("trajectory", { ...initial("trajectory"), m, beta }, zh);
    for (const ratio of [0, 1]) check("calibrate", { ...initial("calibrate"), ratio }, zh);
    const first = draw("odds", { ...initial("odds"), frame: 4 }, zh);
    assert.deepEqual(
      first.stats.map((p) => p[1]),
      ["30.77%", "66.67%", "0.4055"]
    );
    const next = draw("trajectory", { ...initial("trajectory"), frame: 1 }, zh);
    assert.ok(next.spoken.includes("A 30.77%"));
    assert.deepEqual(
      next.stats.map((p) => p[1]),
      ["0.6931", "66.67%", "0.4055"]
    );
  }
  assert.equal(count, 346);
});

test("the editions agree on headings, scene order, display equations, papers, feedback and Python", () => {
  const editions = ["en", "zh"].map((lang) =>
    readFileSync(join(__dirname, "../docs/TOPICS", "dpo." + lang + ".md"), "utf8").replace(
      /\r\n/g,
      "\n"
    )
  );
  for (const page of editions) {
    assert.deepEqual(
      [...page.matchAll(/^## .+ \{ #(\w+) \}$/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...page.matchAll(/<div data-dpo="(\w+)">[^<]+<\/div>/g)].map((m) => m[1]),
      ["odds", "trajectory", "calibrate"]
    );
    assert.equal(page.match(/data-correct="true"/g).length, 2);
    assert.equal(page.match(/data-why="/g).length, 6);
    assert.equal(page.match(/<output aria-live="polite"><\/output>/g).length, 2);
    assert.equal(page.match(/\x60\x60\x60python/g).length, 1);
  }
  for (const pat of [
    /^#{1,3} /gm,
    /^\$\$\n[\s\S]*?^\$\$$/gm,
    /https:\/\/arxiv.org\/pdf\/[^)]+/g,
    /\x60{3}python\n[\s\S]*?\x60{3}/g,
  ]) {
    assert.deepEqual(editions[0].match(pat), editions[1].match(pat));
  }
});

// Drive only the DOM operations used by the player. A controllable clock and
// visibility callback make these checks independent of device or browser timing.
function player(kind, { reduced = false, paused = false, lang = "en" } = {}) {
  const element = () => ({
    dataset: {},
    attrs: {},
    events: {},
    setAttribute(key, v) {
      this.attrs[key] = String(v);
    },
    addEventListener(key, fn) {
      this.events[key] = fn;
    },
    removeEventListener(key, fn) {
      if (this.events[key] === fn) delete this.events[key];
    },
  });
  const root = element(),
    document = element(),
    media = element();
  const nodes = new Map();
  const q = (selector) => {
    if (!nodes.has(selector)) nodes.set(selector, element());
    return nodes.get(selector);
  };
  root.isConnected = true;
  root.dataset.dpo = kind;
  root.querySelector = q;
  document.documentElement = { lang };
  document.querySelectorAll = (selector) => (selector === "[data-dpo]" ? [root] : []);
  document.readyState = "complete";
  media.matches = reduced;
  let callback, task;
  const ctx = {
    document,
    matchMedia: () => media,
    EasyMotion: { paused },
    IntersectionObserver: class {
      constructor(fn) {
        callback = fn;
      }
      observe(node) {
        assert.equal(node, root);
      }
      disconnect() {}
    },
    setTimeout(fn) {
      assert.ok(!task, "two simultaneous timers");
      task = fn;
      return 1;
    },
    clearTimeout() {
      task = null;
    },
  };
  vm.runInNewContext(readFileSync(source, "utf8"), ctx);
  const btn = (name) => q('[data-dop="' + name + '"]');
  const click = (name) => {
    assert.ok(root.innerHTML.includes('data-dop="' + name + '"'));
    btn(name).onclick();
  };
  return {
    root,
    document,
    media,
    q,
    btn,
    click,
    visible(value) {
      callback([{ isIntersecting: value }]);
    },
    running: () => Boolean(task),
    tick() {
      assert.ok(task);
      const f = task;
      task = null;
      f();
    },
  };
}

test("playback starts only when visible, obeys motion settings, pauses while hidden and allows manual replay", () => {
  for (const kind of ["odds", "trajectory", "calibrate"]) {
    const p = player(kind),
      button = p.btn("play"),
      slider = p.q("input");
    const start = Number(slider.value);
    assert.equal(button.dataset.playing, "true");
    assert.ok(!p.running());
    p.visible(true);
    p.tick();
    assert.equal(Number(slider.value), start + 1);
    p.visible(false);
    assert.ok(!p.running());
    p.visible(true);
    p.document.hidden = true;
    p.document.events.visibilitychange();
    assert.ok(!p.running());
    p.document.hidden = false;
    p.document.events.visibilitychange();
    assert.ok(p.running());
    p.media.matches = true;
    p.media.events.change();
    assert.equal(button.dataset.playing, "false");
    assert.ok(!p.running());
    p.click("play");
    p.tick();
    p.click("play");
    assert.equal(Number(slider.value), start + 2);
    p.click("back");
    p.click("next");
    assert.equal(Number(slider.value), start + 2);
    assert.ok(p.q(".dop-live").textContent);
    p.click("reset");
    assert.equal(Number(slider.value), start);
    assert.ok(!p.running());
    for (const options of [{ reduced: true }, { paused: true }]) {
      const stopped = player(kind, options);
      stopped.visible(true);
      assert.ok(!stopped.running());
      assert.equal(stopped.btn("play").dataset.playing, "false");
      stopped.click("next");
      assert.ok(stopped.q("input").attrs["aria-valuetext"]);
    }
  }
});

test("the controls reproduce the article’s reference swaps, first update and calibrated minima", () => {
  const pair = player("odds", { lang: "zh" });
  pair.click("ref1");
  assert.match(pair.q(".dop-stats").innerHTML, /30\.77%.*80%.*0\.2231/);
  pair.click("ref2");
  assert.match(pair.q(".dop-stats").innerHTML, /30\.77%.*50%.*0\.6931/);
  const path = player("trajectory");
  path.click("first");
  path.click("m0");
  assert.match(path.q(".dop-plot").innerHTML, /A 57\.14%/);
  path.click("m2");
  assert.match(path.q(".dop-plot").innerHTML, /A 30\.77%/);
  path.click("beta2");
  assert.match(path.q(".dop-stats").innerHTML, /1\.3863.*94\.12%.*0\.0606/);
  const cal = player("calibrate");
  cal.click("jump2");
  assert.match(cal.q(".dop-stats").innerHTML, /30\.77%.*0\.4055.*1\.8373/);
  cal.click("jump3");
  assert.match(cal.q(".dop-stats").innerHTML, /0\.4525/);
  cal.click("ratio1");
  assert.equal(cal.q("input").attrs["aria-valuetext"], "w = 1");
  assert.match(cal.q(".dop-stats").innerHTML, /1\.1931/);
});
