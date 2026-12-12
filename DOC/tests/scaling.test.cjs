const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const file = (dir, name) => resolve(__dirname, "../docs", dir, name);
const source = file("javascripts", "scaling.js");
const script = readFileSync(source, "utf8");
const { trace, tenths, fit, optimum, budget, needed, inference, initial, from, last, stride, valid, frame } = require(source);
const kinds = ["tokens", "budget", "inference"];
const close = (x, y, tol = 1e-9) => assert.ok(Math.abs(x - y) < tol, x + " differs from " + y);

test("an identical teacher-forced likelihood leaves free-running prefixes and greedy matches undetermined", () => {
  const words = ["BBA", "BAB", "ABA"];
  for (let i = 0; i < 3; i++) {
    const likelihood = {};
    for (let bits = 0; bits < 8; bits++) {
      let p = 1, s = "";
      for (let t = 0; t < 3; t++) {
        const a = tenths(s, i) / 10, takeB = (bits >> t) & 1;
        p *= takeB ? 1 - a : a;
        s += takeB ? "B" : "A";
      }
      likelihood[s] = p;
    }
    close(likelihood.ABA, 0.288);
    close(Object.values(likelihood).reduce((a, b) => a + b, 0), 1);
    for (let sampled = 0; sampled < 2; sampled++) {
      const expected = sampled ? "ABA" : words[i];
      for (let k = 1; k <= 3; k++) {
        const { out, product, mean, rows, matches } = trace(i, sampled, k);
        const probs = i < 2 ? [0.4, 0.9, 0.8] : [0.6, 0.6, 0.8];
        assert.equal(out, expected.slice(0, k));
        assert.equal(matches, [...out].filter((c, j) => "ABA"[j] === c).length);
        assert.deepEqual(rows.map((r) => r.p), probs.slice(0, k));
        assert.deepEqual(rows.map((r) => r.gold), ["", "A", "AB"].slice(0, k));
        assert.equal(rows.at(-1).prefix, out.slice(0, -1));
        close(product, probs.slice(0, k).reduce((a, b) => a * b));
        close(mean, -Math.log(product) / k);
        if (k === 3) close(mean, 0.415, 0.0005);
        const html = frame("tokens", [k, i, sampled], false).html;
        assert.deepEqual([...html.matchAll(/width:([\d.]+)%/g)].map((m) => +m[1]),
          [rows.at(-1).a * 10, rows.at(-1).live * 10]);
        const marker = html.match(/left:([\d.]+)%/);
        if (sampled) assert.equal(+marker[1], [25, 45, 35][k - 1]);
        else assert.equal(marker, null);
      }
    }
  }
  assert.equal(tenths("B", 0), 1);
  assert.equal(tenths("B", 1), 9);
  assert.equal(tenths("A", 0), tenths("A", 1));
});

// Independent loss function in raw counts. Minimize numerically without a closed form.
const coefficients = [
  [1.69, 406.4, 410.7, 0.34, 0.28],
  [1.6934, 406.4, 410.7, 0.3392, 0.2849],
  [1.8172, 482.01, 2085.43, 0.3478, 0.3658],
];
function loss(index, N, D) {
  const [e, a, b, x, y] = coefficients[index];
  return e + a * Math.exp(-x * Math.log(N)) + b * Math.exp(-y * Math.log(D));
}
function minimize(index, p) {
  const f = (n) => loss(index, n, p / n);
  let low = 1e6, high = 1e12;
  for (let k = 0; k < 100; k++) {
    const l = (2 * low + high) / 3, r = (low + 2 * high) / 3;
    if (f(l) > f(r)) low = l;
    else high = r;
  }
  return (low + high) / 2;
}

test("all iso-compute allocations agree with numerical minima and log-size finite differences", () => {
  for (let level = 0; level < 3; level++) for (let index = 0; index < 3; index++) {
    const p = 20 * 4 ** level, best = optimum(index, p);
    close(best.n, minimize(index, p * 1e18) / 1e9, 0.000002);
    close(best.n * best.d, p);
    close(best.save, best.pay);
    let previous;
    for (let i = 1; i <= 6; i++) {
      const r = budget(i, level, index);
      close(6 * r.n * r.d, 120 * 4 ** level);
      assert.ok(r.n > 0 && r.d > 0 && r.excess >= 0);
      if (previous) {
        assert.ok(r.n > previous.n);
        assert.ok(i <= 3 ? r.loss < previous.loss : r.loss > previous.loss);
      }
      previous = r;
      const shift = (z) => loss(index, r.n * Math.exp(z) * 1e9, r.d * Math.exp(-z) * 1e9);
      close(shift(0), r.loss);
      close(r.pay - r.save, (shift(1e-4) - shift(-1e-4)) / 2e-4);
      close(r.excess, r.loss - best.loss);
      close(fit(index, r.n, r.d).loss, r.loss);
      const { html } = frame("budget", [i, level, index], false);
      const widths = [...html.matchAll(/width:([\d.]+)%/g)].map((m) => +m[1]);
      assert.equal(widths.length, 2);
      widths.forEach((w, j) => close(w / 400, [r.save, r.pay][j], 2e-7));
    }
    const [, , , a, b] = coefficients[index];
    close(optimum(index, p * 4).n / best.n, 4 ** (b / (a + b)));
  }
});

test("printed, extra-digit and re-estimated coefficients lead to different minima on the same 120 units", () => {
  for (const [i, values] of [
    [0.7002, 28.563, 2.57473, 1.3095],
    [0.8413, 23.773, 2.52934, 1.5841],
    [0.9371, 21.343, 2.52986, 1.9072],
  ].entries()) {
    const b = optimum(i, 20);
    close(b.n, values[0], 0.00005);
    close(b.d, values[1], 0.0005);
    close(b.loss, values[2], 0.000005);
    close(optimum(i, 80).n, values[3], 0.00005);
  }
  close(budget(4, 0, 2).loss, 2.53005, 0.000005);
  close(budget(5, 0, 2).loss, 2.55619, 0.000005);
  const x = budget(2, 0, 2);
  close(x.save, 0.1581, 0.00005);
  close(x.pay, 0.1010, 0.00005);
  assert.ok(budget(4, 0, 2).excess < 0.0002);
});

test("the lifetime comparison matches a bisection on token count, has a true break-even point and can be infeasible", () => {
  const goal = loss(2, 1e9, 20e9);
  for (const [k, n] of [0.75, 0.5, 0.125].entries()) {
    let d = null;
    if (k < 2) {
      let l = 1e9, r = 100e9;
      for (let i = 0; i < 80; i++) {
        const m = (l + r) / 2;
        if (loss(2, n * 1e9, m) < goal) r = m;
        else l = m;
      }
      d = (l + r) / 2e9;
      close(d, [27.140, 47.947][k], 0.0005);
      close(needed(2, n, goal), d);
    } else {
      assert.ok(loss(2, n * 1e9, Infinity) > goal);
      assert.equal(needed(2, n, goal), null);
    }
    for (let h = 0; h < 2; h++) for (let m = 0; m <= 48; m += 4) {
      const r = inference(m, k, h), u = m * (h + 1);
      close(r.goal, goal);
      close(r.big.total, 120 + 2 * u);
      close(r.u, u);
      const { html } = frame("inference", [m, k, h], false);
      const parts = [...html.matchAll(/width:([\d.]+)%/g)].map((p) => +p[1] * 3.2);
      close(parts[0], 120);
      close(parts[1], 2 * u);
      if (d === null) {
        assert.equal(r.small, null);
        assert.equal(r.crossing, null);
        assert.equal(parts.length, 2);
        assert.match(html, /2\.55332 &gt; 2\.53005/);
      } else {
        close(r.d, d);
        close(r.small.total, 6 * n * d + 2 * n * u);
        close(parts[2], 6 * n * d, 0.0002);
        close(parts[3], 2 * n * u);
        close(r.count * (h + 1), r.crossing);
        close(r.crossing, [4.26, 23.84][k], 0.005);
        const b = inference(r.count, k, h);
        close(b.big.total, b.small.total);
        assert.equal(r.small.total < r.big.total, m > r.count);
      }
    }
  }
  close(inference(24, 0, 0).small.total, 158.13, 0.005);
  close(inference(24, 1, 0).small.total, 167.84, 0.005);
  close(inference(12, 1, 1).small.total, 167.84, 0.005);
});

function* states(kind) {
  for (let a = 0; a < 3; a++) for (let b = 0; b < (kind === "budget" ? 3 : 2); b++)
    for (let x = from(kind); x <= last(kind); x += stride(kind)) yield [x, a, b];
}

test("chart axes, markers, curve samples and cost lines fit the viewBox on every frame", () => {
  for (const kind of ["budget", "inference"]) for (const values of states(kind)) {
    const [tick, a, b] = values;
    const { html } = frame(kind, values, true);
    const plot = html.match(/<svg [\s\S]*?<\/svg>/)[0];
    const labels = [...plot.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="(\w+)">([\d.]+)<\/text>/g)];
    assert.equal(labels.length, 8);
    const boxes = [];
    for (const [, x, y, anchor, text] of labels) {
      const w = text.length * 14 * 0.64, l = x - (anchor === "middle" ? w / 2 : w);
      assert.ok(l >= 0 && l + w <= 278 && +y >= 14 && +y + 4 <= 148);
      for (const [bl, br, by] of boxes) assert.ok(Math.abs(by - y) >= 16 || bl > l + w || br < l);
      boxes.push([l, l + w, +y]);
    }
    const marks = [...plot.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
    for (const [x, y] of marks) assert.ok(x >= 45 && x <= 256 && y >= 11 && y <= 112);
    if (kind === "budget") {
      const r = budget(tick, a, b);
      close(marks[0][0], 45 + 211 * Math.log2(r.n * 4 / r.scale) / 4, 0.0001);
      close(marks[0][1], 112 - 101 * r.excess / 0.14, 0.0001);
      const curve = plot.match(/class="scl-curve" d="([^"]+)"/)[1];
      const points = [...curve.matchAll(/[ML]([\d.]+) ([\d.]+)/g)];
      assert.equal(points.length, 97);
      for (const [, x, y] of points) {
        assert.ok(x >= 45 && x <= 256 && y >= 11 && y <= 112);
        const n = r.scale * 2 ** ((x - 45) * 4 / 211 - 2);
        close((112 - y) / 101 * 0.14, loss(b, n * 1e9, r.product / n * 1e9) - r.best.loss, 0.000001);
      }
    } else {
      const r = inference(tick, a, b);
      const plans = [r.big, r.small].filter(Boolean);
      assert.equal(marks.length, plans.length);
      plans.forEach((p, i) => {
        close(marks[i][0], 45 + 211 * tick / 48, 0.0001);
        close(marks[i][1], 112 - 101 * (p.total - 100) / 220, 0.0001);
      });
    }
  }
});

test("lessons agree on notation, figures, question order, executable example and references", () => {
  const pages = ["zh", "en"].map((lang) => readFileSync(file("TOPICS", "scaling." + lang + ".md"), "utf8"));
  for (const page of pages) {
    assert.deepEqual([...page.matchAll(/^## .*? \{ #(\w+) \}/gm)].map((m) => m[1]), ["intuition", "derive", "research"]);
    assert.deepEqual([...page.matchAll(/<div data-scaling="(\w+)">[^<]+<\/div>/g)].map((m) => m[1]), kinds);
    const quiz = page.match(/<div class="ai-quiz"[\s\S]*?<\/div>/g);
    assert.equal(quiz.length, 3);
    for (const q of quiz) {
      assert.equal((q.match(/data-correct="true"/g) || []).length, 1);
      assert.equal((q.match(/data-why="[^"]+"/g) || []).length, 3);
      assert.match(q, /<output aria-live="polite"><\/output>/);
    }
    assert.equal((page.match(/\x60{3}python/g) || []).length, 1);
    assert.match(page, /2203\.15556v1#page=25/);
    assert.match(page, /2404\.10102v2#page=2/);
    assert.match(page, /2401\.00448v3#page=3/);
  }
  for (const re of [/^#+ /gm, /\x60{3}python[\s\S]*?\x60{3}/g, /\${1,2}[^$]+\${1,2}/g,
    /\]\([^)]+\)/g, /data-correct="true" data-why|type="button" data-why/g]) {
    assert.deepEqual(pages[0].match(re), pages[1].match(re));
  }
  const css = readFileSync(file("stylesheets", "scaling.css"), "utf8");
  assert.match(css, /@container \(max-width: 16\.5rem\)/);
  assert.match(css, /prefers-reduced-motion: no-preference/);
  assert.match(css, /data-md-color-scheme="slate"/);
  assert.doesNotMatch(script, /\b(fetch|XMLHttpRequest|WebSocket|eval|localStorage|sessionStorage)\b/);
});

// Exercise the actual handlers using a local DOM stub and a controlled clock.
function player(kind, { paused = false, reduced = false, lang = "en" } = {}) {
  const element = () => ({
    dataset: {},
    attrs: {},
    events: {},
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    },
    addEventListener(k, f) {
      this.events[k] = f;
    },
    removeEventListener(k, f) {
      if (this.events[k] === f) delete this.events[k];
    },
  });
  const root = element(),
    document = element(),
    media = element();
  const children = new Map(),
    classes = new Set();
  const q = (key) => {
    if (!children.has(key)) children.set(key, element());
    return children.get(key);
  };
  root.dataset.scaling = kind;
  root.isConnected = true;
  root.classList = {
    toggle(k, yes) {
      if (yes) classes.add(k);
      else classes.delete(k);
    },
  };
  root.querySelector = q;
  document.documentElement = { lang };
  document.querySelectorAll = (key) => (key === "[data-scaling]" ? [root] : []);
  media.matches = reduced;
  let visibility = null,
    task = null;
  let adapter;
  vm.runInNewContext(script, {
    EasyScenes: {
      register(node, api) {
        assert.equal(node, root);
        assert.ok(!adapter);
        adapter = api;
      },
    },
    document,
    EasyMotion: { paused },
    matchMedia: () => media,
    IntersectionObserver: class {
      constructor(fn) {
        visibility = fn;
      }
      observe(node) {
        assert.equal(node, root);
      }
      disconnect() {
        visibility = null;
      }
    },
    setTimeout(fn, delay) {
      assert.ok(delay >= 2000);
      assert.equal(task, null, "two active timers");
      task = fn;
      return 1;
    },
    clearTimeout() {
      task = null;
    },
  });
  const btn = (key) => q('[data-scl="' + key + '"]');
  return {
    adapter,
    root,
    document,
    media,
    btn,
    q,
    click(key) {
      assert.ok(root.innerHTML.includes('data-scl="' + key + '"'));
      btn(key).onclick();
    },
    visible(on) {
      visibility([{ isIntersecting: on }]);
    },
    running() {
      assert.equal(Boolean(task), classes.has("scl-running"));
      return Boolean(task);
    },
    tick() {
      assert.ok(task);
      const f = task;
      task = null;
      f();
    },
    scrub(n) {
      q("input").value = n;
      q("input").oninput();
    },
    scene() {
      return q(".scl-scene").innerHTML;
    },
  };
}

test("EasyScenes round-trips all 150 states per language and rejects off-grid values without side effects", () => {
  for (const lang of ["en", "zh-CN"]) {
    let count = 0;
    for (const kind of kinds) {
      const p = player(kind, { lang });
      const read = () => Array.from(p.adapter.read());
      p.visible(true);
      assert.deepEqual(read(), initial(kind));
      const accepted = new Set([...states(kind)].map((s) => s.join(",")));
      for (let a = -1; a <= 3; a++) for (let b = -1; b <= 3; b++) for (let x = -1; x <= 50; x++) {
        const s = [x, a, b], ok = accepted.has(s.join(","));
        assert.equal(p.adapter.valid(s), ok);
        assert.equal(valid(kind, s), ok);
      }
      for (const bad of [[], [1], null, [0, 1, 0, 1], [4, 0, 0.5], [1, NaN, 0]]) assert.equal(p.adapter.valid(bad), false);
      assert.deepEqual(read(), initial(kind));
      for (const values of states(kind)) {
        count++;
        p.adapter.restore(values);
        assert.deepEqual(read(), values);
        assert.equal(p.running(), false);
        assert.equal(p.btn("play").dataset.playing, "false");
        assert.equal(+p.q("input").max, last(kind));
        assert.equal(+p.q("input").value, values[0]);
        assert.equal(p.btn("0-" + values[1]).attrs["aria-pressed"], "true");
        assert.equal(p.btn("1-" + values[2]).attrs["aria-pressed"], "true");
        const view = frame(kind, values, lang === "zh-CN");
        assert.equal(view.html, p.scene());
        assert.equal(/[\u4e00-\u9fff]/.test(view.status), lang === "zh-CN");
        assert.ok(p.q("[role=status]").textContent.endsWith(view.status));
        assert.doesNotMatch(view.html + view.status, /NaN|undefined|Infinity|null/);
        p.scrub(last(kind));
        assert.equal(read()[0], last(kind));
        p.click("play");
        assert.equal(read()[0], from(kind));
        assert.ok(p.running());
        p.tick();
        assert.equal(read()[0], from(kind) + stride(kind));
      }
    }
    assert.equal(count, 150);
  }
});

test("motion preferences, offscreen and tab pauses, reset and keyboard focus all work without real clocks", () => {
  for (const kind of kinds) {
    const p = player(kind);
    assert.equal((p.root.innerHTML.match(/data-scl="play"/g) || []).length, 1);
    assert.ok(p.root.innerHTML.includes('step="' + stride(kind) + '"'));
    assert.equal(p.btn("play").dataset.playing, "true");
    assert.ok(!p.running());
    p.visible(true);
    for (let i = from(kind); i <= last(kind); i += stride(kind)) {
      assert.equal(+p.q("input").value, i);
      p.tick();
    }
    assert.equal(+p.q("input").value, from(kind));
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
    assert.equal(p.btn("play").dataset.playing, "false");
    p.click("play");
    p.tick();
    p.root.events.focusin({ target: p.q("input") });
    assert.ok(!p.running());
    p.click("back");
    p.click("back");
    assert.equal(+p.q("input").value, from(kind));
    assert.equal(p.btn("back").attrs["aria-disabled"], "true");
    p.click("next");
    assert.equal(+p.q("input").value, from(kind) + stride(kind));
    p.click("play");
    p.q("input").onpointerdown();
    assert.ok(!p.running());
    p.click("reset");
    assert.deepEqual(Array.from(p.adapter.read()), initial(kind));
    assert.equal(p.btn("play").dataset.playing, "false");
    for (const opts of [{ paused: true }, { reduced: true }]) {
      const off = player(kind, opts);
      off.visible(true);
      assert.ok(!off.running());
      off.click("play");
      off.tick();
      assert.ok(off.running());
      off.click("play");
      assert.ok(!off.running());
    }
    p.click("play");
    p.root.isConnected = false;
    p.tick();
    assert.equal(p.document.events.visibilitychange, undefined);
    assert.equal(p.media.events.change, undefined);
  }
});

test("switch comparisons in place and replay all three worked examples", () => {
  const a = player("tokens"), b = player("budget"), c = player("inference");
  a.scrub(3);
  assert.match(a.scene(), /2 \/ 3/);
  a.click("0-1");
  assert.match(a.scene(), /0 \/ 3/);
  a.click("0-2");
  assert.match(a.scene(), /3 \/ 3/);
  a.click("0-0");
  a.click("1-1");
  assert.match(a.scene(), /3 \/ 3/);
  b.scrub(3);
  assert.match(b.scene(), /N 0\.9371 B/);
  b.click("1-0");
  assert.match(b.scene(), /N 0\.7002 B/);
  b.click("1-1");
  assert.match(b.scene(), /N 0\.8413 B/);
  b.click("0-1");
  assert.match(b.scene(), /N 1\.5841 B/);
  c.scrub(24);
  assert.match(c.scene(), /143\.84 \+ 24 = 167\.84/);
  c.click("1-1");
  assert.match(c.scene(), /Break-even at 11\.92 M/);
  c.click("0-2");
  assert.match(c.scene(), /Small model cannot reach target/);
  c.click("0-0");
  c.click("1-0");
  assert.match(c.scene(), /122\.13 \+ 36 = 158\.13/);
});
