const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const docs = path.join(__dirname, "../docs");
const script = path.join(docs, "javascripts/descent2.js");
const read = (file) => fs.readFileSync(file, "utf8").replace(/\r/g, "");
const lib = require(script);
const scenes = require("../docs/javascripts/scenes.js");
const cases = require("./scene_cases.json");
const range = (n) => Array.from({ length: n }, (_, i) => i);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + " vs " + b);
const kinds = ["curve", "weights", "probes"];
const locales = [(cn) => cn, (_, en) => en];
const sum = (xs) => xs.reduce((s, v) => s + v, 0);
const sq = (n) => n ** 2;
const show = (n) => String(+n.toFixed(3)).replace("-", "−");
const dot = (a, b) => sum(a.map((v, j) => v * b[j]));
const rows = (h) => [[1,0,0,0,0], [0,1,0,0,0], [0,0,h,1,1]];

// Independent oracle. Follow a zero-initialized full-batch gradient descent
// trajectory without using the orthogonal-row formula in the lesson.
function gradient(p, h, delta) {
  const X = rows(h).map((row) => row.slice(0, p));
  const targets = [2, 1, delta];
  let w = Array(p).fill(0);
  for (let i = 0; i < 2200; i++) {
    const e = X.map((row, j) => dot(row, w) - targets[j]);
    const g = w.map((_, j) => sum(X.map((row, k) => row[j] * e[k])));
    w = w.map((weight, j) => weight - 0.25 * g[j]);
  }
  return w.concat(Array(5 - p).fill(0));
}

test("every fitted model matches independent gradient descent and both sets of targets", () => {
  for (const p of [1,2,3,4,5]) for (const h of [0.5,0.25,1]) for (const delta of [1,-1,0,0.5]) {
    const ref = gradient(p, h, delta);
    const fit = lib.fit(p, h, delta);
    assert.equal(fit.rank, [1,2,3,3,3][p - 1]);
    assert.equal(fit.w.length, 5);
    fit.w.forEach((w, j) => close(w, ref[j]));
    const yhat = rows(h).map((r) => dot(r, ref));
    close(fit.last, yhat[2]);
    close(fit.train, sum(yhat.map((y, j) => sq(y - [2,1,delta][j]))) / 3);
    close(fit.test, sum(ref.map((w, j) => sq(w - [2,1,0,0,0][j]))) / 5);
    if (p >= 3) {
      close(fit.train, 0);
      close(fit.power, h * h + p - 3);
      close(fit.test, delta * delta / (5 * fit.power));
    }
    if (p >= 2 && !delta) { close(fit.train, 0); close(fit.test, 0); }
  }
  const original = [1,2,3,4,5].map((p) => lib.fit(p));
  original.forEach((m, j) => {
    close(m.train, [2/3,1/3,0,0,0][j]);
    close(m.test, [1/5,0,4/5,4/25,4/45][j]);
  });
  close(lib.fit(3, 0.25).test, 3.2);
  close(lib.fit(3, 0.25).test / original[2].test, 4);
});

test("a weak direction and an absent direction give different least-squares limits", () => {
  for (const h of [1, 1/2, 1/4, 1/16]) {
    const result = lib.fit(3, h, 1);
    assert.equal(result.rank, 3);
    close(result.w[2], 1 / h);
    close(result.train, 0);
    close(result.test, 1 / (5 * h * h));
  }
  for (const delta of [0, 1]) {
    const result = lib.fit(3, 0, delta);
    assert.equal(result.rank, 2);
    assert.deepEqual(result.w, [2, 1, 0, 0, 0]);
    close(result.train, delta * delta / 3);
    close(result.test, 0);
    for (const p of [3, 4, 5]) {
      const fit = lib.fit(p, 0, delta);
      const viaSteps = gradient(p, 0, delta);
      fit.w.forEach((v, k) => close(v, viaSteps[k]));
      assert.equal(fit.rank, p === 3 ? 2 : 3);
    }
  }
});

test("each point on the line fits, and every move off the perpendicular costs exactly its squared length", () => {
  for (const delta of [1, 0.5]) {
    const values = range(13).map((k) => lib.onLine(k, delta));
    const minimum = Math.min(...values.map((v) => v.norm2));
    assert.equal(values.findIndex((v) => v.norm2 === minimum), 8 * delta);
    for (const [k, v] of values.entries()) {
      close(v.d, k / 10);
      close(v.c / 2 + v.d, delta);
      close(v.best[0], 0.4 * delta);
      close(v.best[1], 0.8 * delta);
      close(v.norm2, 5 * sq(v.d - 0.8 * delta) + 0.8 * sq(delta));
      close(v.norm2, minimum + sq(v.c - v.best[0]) + sq(v.d - v.best[1]));
      close(v.test, lib.probes([2, 1, v.c, v.d, 0]).test);
    }
  }
  // A null direction can keep predictions identical while losing the second descent.
  for (const p of [4, 5]) {
    const shortest = lib.fit(p).w, other = [2,1,2,0,0];
    for (const r of rows(0.5)) close(dot(shortest, r), dot(other, r));
    close(lib.probes(other).test, 4/5);
    assert.ok(lib.probes(shortest).test < lib.probes(other).test);
  }
});

test("the direction of the final branch reverses without refitting any weights", () => {
  for (const u of [1,3]) for (const v of [1,2,3,4,5,6]) {
    const result = [3,4,5].map((p) => lib.probes(lib.fit(p).w, u, v));
    const expected = [[0,0,-2,0,0], [0,0,-2/5,-4*u/5,0], [0,0,-2/9,-4*u/9,-4*v/9]];
    for (const [i, row] of result.entries()) {
      row.errors.forEach((e, j) => close(e, expected[i][j]));
      row.parts.forEach((part, j) => close(part, sq(expected[i][j]) / 5));
      close(row.test, sum(expected[i].map(sq)) / 5);
    }
    assert.equal(result[2].test > result[1].test, v >= (u === 1 ? 2 : 5));
    if (u === 3 && v === 6) {
      close(result[1].test, 148/125);
      close(result[2].test, 724/405);
      assert.ok(result[0].test < result[1].test && result[1].test < result[2].test);
    }
    if (u === 3 && v === 4) close(result[2].test, 404/405);
    if (u === 3 && v === 5) close(result[2].test, 548/405);
  }
  const limit = (ratio) => 4 * (1 - 1 / ratio) + 1 / (ratio - 1);
  close(limit(2), 3);
  close(limit(3), 19/6);
});

function states(o) {
  return o.groups.reduce((old, [, labels]) => old.flatMap((s) => labels.map((_, i) => [...s, i])),
    range(o.max - o.min + 1).map((v) => [o.min + v]));
}
function points(art, tag, cls) {
  const tags = [...art.matchAll(new RegExp("<" + tag + " ([^>]+)>", "g"))].map((m) => m[1]);
  return tags.map((m) => Object.fromEntries([...m.matchAll(/([a-z]+)="([^"]*)"/g)].map((a) =>
    [a[1], Number.isFinite(+a[2]) ? +a[2] : a[2]]))).filter((s) => s.class === "ddn-" + cls);
}

test("all 68 settings per language plot the fitted quantities and expose a spoken result", () => {
  for (const t of locales) for (const kind of kinds) {
    const o = lib.config(kind, t);
    assert.equal(states(o).length, { curve: 30, weights: 26, probes: 12 }[kind]);
    for (const state of states(o)) {
      const f = o.draw(state);
      const [x, mode, index] = state;
      assert.doesNotMatch(Object.values(f).join(" "), /NaN|Infinity|undefined|<script/);
      if (t === locales[1]) assert.doesNotMatch(Object.values(f).join(" "), /[\u4e00-\u9fff]/);
      assert.ok(f.summary.includes(f.why));
      if (kind === "curve") {
        const h = [0.5,0.25,1][index], delta = 1 - mode;
        const cap = delta && h === 0.25 ? 4 : 1;
        const circles = points(f.art, "circle", "test"), squares = points(f.art, "rect", "square");
        assert.equal(circles.length, 5);
        assert.equal(squares.length, 5);
        for (const j of range(5)) {
          const m = lib.fit(j + 1, h, delta);
          close(circles[j].cx, 46 + 44 * j);
          close(circles[j].cx, squares[j].x + squares[j].width / 2);
          assert.ok(Math.abs((142 - circles[j].cy) * cap / 124 - m.test) < 2e-6);
          assert.ok(Math.abs((142 - squares[j].y - 5.6) * cap / 124 - m.train) < 2e-6);
        }
        const fit = lib.fit(x, h, delta);
        assert.ok(f.verdict.endsWith(" " + show(fit.test)));
        assert.ok(f.details.includes(">" + show(fit.train) + "<"));
        const faders = [...f.art.matchAll(/;height:([\d.]+)%/g)].map((m) => +m[1]);
        assert.equal(faders.length, 5);
        assert.equal((f.art.match(/ddn-set/g) || []).length, x);
        faders.forEach((v, i) => assert.ok(Math.abs(v - 25 * fit.w[i]) < 0.000051));
        const labels = [...f.art.matchAll(/<\/i><b>([^<]+)<\/b>/g)].map((m) => m[1]);
        assert.equal(labels.length, 5);
        const displayed = labels.map((label, i) => {
          if (i >= x) { assert.equal(label, "–"); return 0; }
          assert.match(label, /^\d{1,2}(\/\d{1,2})?$/);
          assert.ok(f.summary.includes("ABCDE"[i] + " " + label));
          const [num, den = 1] = label.split("/").map(Number);
          return num / den;
        });
        displayed.forEach((w, i) => close(w, fit.w[i]));
        close(dot(rows(h)[2], displayed), fit.last);
      } else if (kind === "weights") {
        const m = lib.onLine(x, mode ? 0.5 : 1);
        const [point] = points(f.art, "circle", "cursor"), [best] = points(f.art, "circle", "best");
        close((point.cx - 112) / 54, m.c);
        close((106 - point.cy) / 54, m.d);
        close((best.cx - 112) / 54, m.best[0]);
        close((106 - best.cy) / 54, m.best[1]);
        assert.ok(f.details.includes(">" + show(m.test) + "<"));
        assert.ok(f.details.includes(">" + show(m.norm2) + "<"));
        assert.equal(f.verdict, "c = " + show(m.c) + " · d = " + show(m.d));
      } else {
        const u = mode ? 3 : 1;
        const saved = (56 / 81) * (4 + 16 * u * u) / 125;
        const extra = 16 * x * x / 405;
        const change = lib.probes(lib.fit(5).w, u, x).test - lib.probes(lib.fit(4).w, u, x).test;
        close(change, extra - saved);
        assert.ok(f.verdict.includes(extra > saved ? t("上升", "rises") : t("下降", "falls")));
        const displayed = [...f.details.matchAll(/<b>([\d.]+)<\/b>/g)].map((m) => m[1]);
        assert.deepEqual(displayed, [show(saved), show(extra)]);
        displayed.forEach((v) => assert.ok(f.summary.includes(v)));
        const segments = ["low", "mid", "high"].map((k) => points(f.art, "rect", k));
        for (const [j, p] of [3,4,5].entries()) {
          const expected = lib.probes(lib.fit(p).w, u, x);
          let base = 161;
          for (const k of range(3)) {
            const piece = segments[k].find((r) => r.x + r.width / 2 === 64 + 70 * j);
            if (!piece) { close(expected.parts[k + 2], 0); continue; }
            assert.ok(Math.abs(piece.height - 66 * expected.parts[k + 2]) < 0.000051);
            assert.ok(Math.abs(piece.y + piece.height - base) < 0.00016);
            base = piece.y;
          }
          assert.ok(f.art.includes(">" + show(expected.test) + "</text>"));
          assert.ok(f.summary.includes("p = " + p + ", " + show(expected.test)));
        }
      }
    }
  }
});

// Minimal controls for testing autoplay, keyboard input, visibility and bookmarks.
function element(extra = {}) {
  const events = new Map();
  const classes = new Set();
  return {
    dataset: {}, attrs: {}, textContent: "", innerHTML: "",
    classList: {
      toggle(c, v) { if (v) classes.add(c); else classes.delete(c); },
      contains(c) { return classes.has(c); },
    },
    addEventListener(k, f) { assert.ok(!events.has(k)); events.set(k, f); },
    removeEventListener(k, f) { assert.equal(events.get(k), f); events.delete(k); },
    emit(k, v) { events.get(k)?.(v); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    ...extra,
  };
}
function fixture(kind, t, reduced, paused) {
  const nodes = new Map(), groups = new Map(), timers = new Map();
  const root = element({
    isConnected: true, dataset: { descent2: kind },
    querySelector(k) {
      if (!nodes.has(k)) nodes.set(k, element());
      return nodes.get(k);
    },
    querySelectorAll(k) {
      if (!groups.has(k)) {
        const n = root.innerHTML.split('class="' + k.slice(1) + '"').length - 1;
        groups.set(k, range(n).map(() => element()));
      }
      return groups.get(k);
    },
  });
  const document = element({ hidden: false, documentElement: { lang: t === locales[1] ? "en" : "zh" } });
  document.querySelectorAll = (s) => s === "[data-descent2]" ? [root] : [];
  const window = element(), media = element({ matches: reduced });
  let move, clock = 0, adapter, dispose, disconnected = false;
  const vmSource = read(script);
  vm.runInNewContext(vmSource, {
    document, window,
    document$: { subscribe(f) { f(); dispose = () => { document.querySelectorAll = () => []; f(); }; } },
    EasyMotion: { paused },
    EasyScenes: { register(el, api) { assert.equal(el, root); assert.equal(adapter, undefined); adapter = api; } },
    matchMedia: () => media,
    IntersectionObserver: class {
      constructor(fn) { move = (visible) => fn([{ isIntersecting: visible }]); }
      observe(el) { assert.equal(el, root); }
      disconnect() { disconnected = true; }
    },
    setTimeout(fn, delay) {
      assert.ok(delay >= 1500);
      timers.set(++clock, fn);
      return clock;
    },
    clearTimeout(id) { timers.delete(id); },
  });
  assert.ok(adapter);
  const tick = () => {
    for (const [i, fn] of [...timers]) { timers.delete(i); fn(); }
  };
  const get = (name) => root.querySelector(".ddn-" + name);
  const many = (name) => root.querySelectorAll(".ddn-" + name);
  const check = (playing, moving) => {
    assert.equal(get("play").dataset.playing, String(playing));
    assert.equal(get("reader").attrs["aria-live"], playing ? "off" : "polite");
    assert.equal(root.classList.contains("ddn-running"), moving);
    assert.equal(timers.size, moving ? 1 : 0);
  };
  return { root, document, window, media, adapter, tick, get, many, check, move,
    dispose: () => { dispose(); assert.equal(disconnected, true); assert.equal(timers.size, 0); } };
}

test("each player pauses on input and resumes from a valid restored state only on request", () => {
  for (const t of locales) for (const kind of kinds) for (const [reduced, paused] of [[false, false], [true, false], [false, true]]) {
    const o = lib.config(kind, t);
    const { root, document, window, media, adapter, tick, get, many, check, move, dispose } =
      fixture(kind, t, reduced, paused);
    const key = "descent2-" + kind, home = "https://example.org/manual/TOPICS/descent2/";
    const readback = () => Array.from(adapter.read());
    const initial = [o.start, ...o.groups.map(() => 0)];
    const play = get("play"), input = root.querySelector("input");
    assert.deepEqual(readback(), initial);
    assert.notDeepEqual(cases[key], initial);
    assert.equal((root.innerHTML.match(/class="ddn-play"/g) || []).length, 1);
    check(!reduced && !paused, false);
    move(true);
    move(true);
    const autoplay = !reduced && !paused;
    check(autoplay, autoplay);
    if (!autoplay) play.onclick();
    for (let j = o.min; j <= o.max; j++) {
      const before = readback()[0];
      tick();
      assert.equal(readback()[0], before === o.max ? o.min : before + 1);
    }
    move(false);
    check(true, false);
    tick();
    assert.deepEqual(readback(), initial);
    move(true);
    document.hidden = true; document.emit("visibilitychange"); check(true, false);
    document.hidden = false; document.emit("visibilitychange"); check(true, true);
    window.emit("pagehide"); check(true, false);
    window.emit("pageshow"); check(true, true);
    media.emit("change"); check(false, false);
    play.onclick();
    root.emit("focusin", { target: input }); check(false, false);
    play.onclick();
    input.onpointerdown(); check(false, false);
    input.value = o.min; input.oninput();
    get("prev").onclick();
    assert.equal(readback()[0], o.min);
    get("next").onclick();
    assert.equal(readback()[0], o.min + 1);
    for (const [i, [, opts]] of o.groups.entries()) {
      assert.equal(many("pick" + i).length, opts.length);
      play.onclick(); many("pick" + i)[1].onclick(); check(false, false);
      assert.equal(readback()[i + 1], 1);
    }
    get("reset").onclick(); check(false, false);
    assert.deepEqual(readback(), initial);
    play.onclick();
    const snapshot = get("art").innerHTML;
    for (const bad of [[], [...initial, 0], ...initial.flatMap((_, i) => [-1, 0.5, 99].map((v) => {
      const next = initial.slice(); next[i] = v; return next;
    }))]) {
      assert.equal(adapter.valid(Object.freeze(bad)), false);
    }
    assert.equal(get("art").innerHTML, snapshot);
    assert.deepEqual(readback(), initial);
    check(true, true);
    for (const values of [cases[key], ...states(o)]) {
      const u = home + "?scene=" + key + "." + values.join(".") + "#figure-" + key;
      assert.deepEqual(scenes.decode(u, key, adapter), values);
      adapter.restore(Object.freeze(values));
      check(false, false);
      assert.equal(scenes.encode(home, key, adapter), u);
      assert.deepEqual(readback(), values);
      assert.equal(+input.value, values[0]);
      assert.equal(input.attrs["aria-valuetext"], o.describe(values[0]));
      o.groups.forEach(([, choices], i) => {
        choices.forEach((_, j) => assert.equal(many("pick" + i)[j].attrs["aria-pressed"], String(values[i + 1] === j)));
      });
      const f = o.draw(values);
      assert.equal(get("art").innerHTML, f.art);
      assert.equal(get("data").innerHTML, f.details);
      assert.equal(get("note").textContent, f.why);
      assert.ok(get("reader").textContent.includes(f.summary));
    }
    play.onclick(); check(true, true); tick();
    assert.equal(readback()[0], o.min);
    dispose();
  }
});

test("chart labels fit from 242 to 960px and bar labels have adequate room on both themes", () => {
  const css = read(path.join(docs, "stylesheets/descent2.css"));
  assert.match(css, /data-md-color-scheme="slate"/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@container \(max-width: 25rem\)/);
  assert.match(css, /repeat\(5,minmax\(0,1fr\)\)/);
  for (const rem of [18, 20]) for (const total of [242,263,282,320,376,450,453,500,505,600,722,960]) {
    const inner = Math.min(total, 35 * rem) - 2;
    const room = inner <= 25 * rem ? inner - 0.90 * rem : (inner - (2 * 0.68 + 0.72) * rem) / 1.74;
    const plot = Math.min(room, 17 * rem);
    assert.ok(14 * plot / 246 >= 12.5);
    // The longest fader label is 16/33. Allow four tabular digits plus a slash.
    assert.ok((plot - 4 * 0.18 * rem) / 5 >= 0.7 * rem * (4 * 0.64 + 0.38));
  }
  for (const t of locales) for (const kind of kinds) {
    const o = lib.config(kind, t);
    for (const state of states(o)) {
      const { art } = o.draw(state);
      const [, W, H] = /viewBox="0 0 (\d+) (\d+)"/.exec(art).map(Number);
      const labels = [];
      for (const m of art.matchAll(/<text class="([^"]*)" x="([\d.]+)" y="([\d.]+)" [^>]*>([^<]+)<\/text>/g)) {
        const [, cls, x, y, value] = m;
        const width = 14 * sum([...value].map((c) => c === "." ? 0.35 : /\d/.test(c) ? 0.65 : 0.79));
        const box = { x: +x, y: +y, w: width / 2, h: 7.8, cls, value };
        assert.ok(box.x - box.w >= 0 && box.x + box.w <= W && box.y - box.h >= 0 && box.y + box.h <= H);
        for (const before of labels) assert.ok(Math.abs(box.x - before.x) > box.w + before.w ||
          Math.abs(box.y - before.y) > box.h + before.h, JSON.stringify([before, box]));
        labels.push(box);
      }
      assert.ok(labels.length >= 9);
      for (const cls of ["best", "test", "cursor", "origin"]) {
        for (const c of points(art, "circle", cls)) for (const b of labels) {
          assert.ok(Math.abs(c.cx - b.x) > c.r + b.w || Math.abs(c.cy - b.y) > c.r + b.h);
        }
      }
      const bars = ["low","mid","high"].flatMap((cls) => points(art, "rect", cls));
      for (const b of labels) {
        const overlap = bars.filter((v) =>
          Math.abs(v.x + v.width / 2 - b.x) <= b.w + v.width / 2 &&
          Math.abs(v.y + v.height / 2 - b.y) <= b.h + v.height / 2);
        if (b.cls === "ddn-inside") {
          assert.equal(overlap.length, 1);
          const [bar] = overlap;
          assert.ok(bar.height >= 20 && bar.y < b.y - b.h && bar.y + bar.height > b.y + b.h);
          if (bar.class === "ddn-high") {
            const startHeight = bar.height * sq((state[0] - 1) / state[0]);
            assert.ok(bar.y + bar.height - startHeight < b.y - b.h);
          }
        } else assert.equal(overlap.length, 0);
      }
    }
  }
  const icon = read(path.join(docs, "static/images/topics/descent2.svg"));
  assert.match(icon, /viewBox="0 0 160 120"/);
  assert.doesNotMatch(icon, /<script|href=/);
});

test("bilingual pages keep the same numerical experiment, routes, code and feedback", () => {
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = read(path.join(docs, "TOPICS/descent2." + lang + ".md"));
    const sections = [...md.matchAll(/^## .+ \{ #(\w+) \}/gm)].map((m) => m[1]);
    assert.deepEqual(sections, ["intuition", "derive", "research"]);
    const panels = [...md.matchAll(/<div data-descent2="(\w+)">([^<]+)<\/div>/g)];
    assert.deepEqual(panels.map((m) => m[1]), kinds);
    assert.ok(panels.every((m) => m[2].length > 28));
    const quizzes = [...md.matchAll(/<div class="ai-quiz"[^>]+>([\s\S]+?)<\/div>/g)];
    assert.equal(quizzes.length, 3);
    const answers = quizzes.map(([, body]) => {
      const buttons = body.match(/<button type="button" [^>]+>/g);
      assert.ok(buttons.length === 3 && buttons.every((b) => /data-why="[^"]+"/.test(b)));
      assert.match(body, /<output aria-live="polite"><\/output>/);
      const right = buttons.filter((b) => b.includes('data-correct="true"'));
      assert.equal(right.length, 1);
      return buttons.indexOf(right[0]);
    });
    assert.deepEqual(answers, [1, 2, 1]);
    const links = [...md.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    for (const ref of links.filter((u) => !u.startsWith("https://"))) {
      const [relative, anchor] = ref.split("#");
      const file = path.resolve(docs, "TOPICS", relative.replace(/\.md$/, "." + lang + ".md"));
      assert.ok(fs.existsSync(file), ref);
      if (anchor) assert.ok(read(file).includes("{ #" + anchor + " }"));
    }
    const script = [...md.matchAll(/^\x60{3}python\n([\s\S]*?)^\x60{3}/gm)].map((m) => m[1]);
    assert.equal(script.length, 1);
    assert.doesNotMatch(script[0], /\b(open|eval|exec|requests|torch|numpy)\b/);
    assert.doesNotMatch(md, /^\?\?\?/m);
    const prose = md.replace(script[0], "").replace(/https:\/\/[^\s)]+/g, "");
    assert.doesNotMatch(prose, /[;:；：]/);
    assert.ok(script[0].includes("F(724, 405)"));
    const math = md.match(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$/g);
    const headings = md.match(/^#+ /gm);
    const numbers = md.match(/\d+(?:\.\d+)?/g);
    const pair = { math, headings, answers, numbers, links, script };
    if (previous) assert.deepEqual(pair, previous);
    previous = pair;
  }
});
