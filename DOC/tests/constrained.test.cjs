const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const docs = path.join(__dirname, "../docs");
const script = path.join(docs, "javascripts/constrained.js");
const read = (file) => fs.readFileSync(file, "utf8").replace(/\r/g, "");
const lib = require(script);
const scenes = require("../docs/javascripts/scenes.js");
const cases = require("./scene_cases.json");
const range = (n) => Array.from({ length: n }, (_, i) => i);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + " vs " + b);
const kinds = ["prefix", "token", "mass"];
const cards = ["[CAT]", "[CAT]!", "[DOG]", "[DOG]!"];
const locales = [(cn) => cn, (_, en) => en];

test("complete, extendable and impossible prefixes are different cases", () => {
  assert.deepEqual(lib.cards, cards);
  const expected = new Map();
  for (const card of cards) for (const k of range(card.length + 1)) {
    const s = card.slice(0, k);
    if (!expected.has(s)) expected.set(s, { fits: [], next: new Set() });
    expected.get(s).fits.push(card);
    expected.get(s).next.add(card[k] || "EOS");
  }
  for (const [s, state] of expected) {
    const f = lib.inspect(s);
    assert.deepEqual(f.fits, state.fits);
    assert.deepEqual(new Set(f.next), state.next);
    assert.equal(f.stop, state.next.has("EOS"));
    for (const ch of "[CATDOG]!?") {
      assert.equal(lib.inspect(s + ch).fits.length > 0, state.next.has(ch));
    }
  }
  assert.deepEqual(lib.inspect("[C").next, ["A"]);
  assert.deepEqual(lib.inspect("[CAT]").next, ["EOS", "!"]);
  assert.deepEqual(lib.inspect("[CAT]!").next, ["EOS"]);
  assert.deepEqual(lib.inspect("[CAT]?").next, []);
});

// Independent oracle. Enumerate segmentations of each complete string by
// working backwards from its end, including every token boundary.
function split(s, vocabulary) {
  if (!s) return [[]];
  return vocabulary.flatMap((v) => !s.endsWith(v) ? [] :
    split(s.slice(0, -v.length), vocabulary).map((path) => [...path, v]));
}
test("whole-token checks preserve exactly the reachable paths in both vocabularies", () => {
  for (const remove of [0, 1]) {
    const words = ["[", "C", "D", "!", "AT", "OG", "AT]", "OG]", "AT]!", "OG]!", "AT]?", "OG]?"];
    if (!remove) words.push("]");
    const vocab = lib.vocabulary(remove);
    assert.deepEqual(vocab.slice().sort(), words.slice().sort());
    const viable = new Map();
    const counts = cards.map((s) => {
      const paths = split(s, words);
      for (const path of paths) {
        let prefix = "";
        for (const token of [...path, "EOS"]) {
          if (!viable.has(prefix)) viable.set(prefix, new Set());
          viable.get(prefix).add(token);
          prefix += token;
        }
      }
      return paths.length;
    });
    assert.deepEqual(counts, remove ? [1, 2, 1, 2] : [2, 3, 2, 3]);
    for (const [s, allowed] of viable) for (const tok of new Set([...vocab, "EOS", "]", "unknown"])) {
      const data = lib.trace(s, tok, vocab);
      assert.equal(data.accept, allowed.has(tok), JSON.stringify([s, tok, remove]));
      assert.equal(data.committed, data.accept && tok !== "EOS" ? s + tok : s);
      if (!data.accept) assert.equal(data.suffix, null);
      else if (tok !== "EOS") {
        assert.equal(data.suffix.at(-1), "EOS");
        assert.ok(data.suffix.slice(0, -1).every((v) => vocab.includes(v)));
        assert.ok(cards.includes(data.committed + data.suffix.slice(0, -1).join("")));
      }
    }
    for (const [i, start] of lib.starts.entries()) {
      const choices = lib.candidates(i);
      assert.equal(choices.length, 6);
      assert.deepEqual(choices.map((tok) => lib.trace(start, tok, vocab).accept),
        [true, false, !remove, true, false, false]);
    }
  }
  const failed = lib.trace("[C", "AT]?", lib.vocabulary(false));
  assert.deepEqual(failed.steps.map((v) => v.fits.length), [2, 2, 2, 0]);
  assert.deepEqual(failed.steps.map((v) => v.stop), [false, false, true, false]);
  assert.equal(failed.committed, "[C");
  assert.deepEqual(lib.trace("[C", "AT", lib.vocabulary(false)).suffix, ["]", "EOS"]);
  assert.equal(lib.finish("[CAT", lib.vocabulary(true)), null);
});

function enumerate(rows, success) {
  const raw = {}, local = {};
  // Independent uniform draws select an animal and a continuation.
  // A fair coin then decides whether an exclamation mark is added.
  for (let i = 1; i <= 10; i++) for (let j = 1; j <= 10; j++) {
    const cat = i <= rows;
    const ok = j <= (cat ? success : 6);
    for (const mark of ["", "!"]) {
      const animal = cat ? "[CAT]" : "[DOG]";
      const s = animal + (ok ? "" : "?") + mark;
      raw[s] = (raw[s] || 0) + 1;
      // Both branches have a positive legal option, so masking forces it.
      local[animal + mark] = (local[animal + mark] || 0) + 1;
    }
  }
  const valid = cards.reduce((s, c) => s + raw[c], 0);
  return {
    valid,
    raw: cards.map((s) => raw[s] / 200),
    local: cards.map((s) => local[s] / 200),
    exact: cards.map((s) => raw[s] / valid),
  };
}
function kl(a, b) {
  return a.reduce((sum, p, i) => sum + p * Math.log(p / b[i]), 0);
}
test("each grid matches 200 paths, with fixed-shape formatting but varying distributions", () => {
  for (const rows of [4, 5, 6]) for (let n = 1; n <= 10; n++) {
    const p = lib.mass(n, rows);
    const { valid, raw, local, exact } = enumerate(rows, n);
    assert.equal(p.good, valid / 2);
    assert.equal(p.cat, Math.round(raw[0] * 200));
    assert.equal(p.dog, Math.round(raw[2] * 200));
    assert.equal(p.grid.length, 10);
    for (const [i, r] of p.grid.entries()) {
      assert.equal(r.cat, i < rows);
      assert.deepEqual(r.cells, range(10).map((j) => j < (i < rows ? n : 6)));
    }
    close(p.local, local[0] + local[1]);
    close(p.exact, exact[0] + exact[1]);
    assert.equal(Math.sign(p.exact - p.local), Math.sign(n - 6));
    close(kl(local, raw), kl(local, exact) - Math.log(valid / 200));
    close(kl(exact, raw), -Math.log(valid / 200));
  }
  const base = enumerate(6, 1);
  assert.deepEqual(base.raw, [0.03, 0.03, 0.12, 0.12]);
  assert.deepEqual(base.local, [0.30, 0.30, 0.20, 0.20]);
  assert.deepEqual(base.exact, [0.10, 0.10, 0.40, 0.40]);
  assert.equal(kl(base.exact, base.raw).toFixed(3), "1.204");
  close(0.06 / (0.06 + 0.4), 3 / 23);
  assert.ok(3 / 23 < 1 / 5);
  close(lib.mass(1, 5).exact, 1 / 7);
  close(lib.mass(4, 6).exact, 1 / 2);
  close(lib.mass(8, 6).exact, 2 / 3);
});

function states(o) {
  return o.groups.reduce((old, [, labels]) => old.flatMap((s) => labels.map((_, i) => [...s, i])),
    range(o.max - o.min + 1).map((v) => [o.min + v]));
}
test("every frame displays the actual choices, rolled-back prefix or exact cell counts", () => {
  for (const t of locales) for (const kind of kinds) {
    const o = lib.config(kind, t);
    const all = states(o);
    assert.equal(all.length, { prefix: 21, token: 24, mass: 30 }[kind]);
    const captions = new Set();
    for (const state of all) {
      const [x, mode, remove] = state;
      const f = o.draw(state);
      assert.doesNotMatch(Object.values(f).join(" "), /NaN|Infinity|undefined|<script/);
      if (t === locales[1]) assert.doesNotMatch(Object.values(f).join(" "), /[\u4e00-\u9fff]/);
      captions.add(f.summary);
      if (kind === "prefix") {
        const s = lib.trials[mode].slice(0, x);
        const { next, fits, stop } = lib.inspect(s);
        assert.equal((f.art.match(/cgd-mark">✓/g) || []).length, fits.length);
        assert.equal((f.art.match(/cgd-new/g) || []).length, fits.length);
        assert.equal((f.art.match(/cgd-seen/g) || []).length, fits.length * x);
        assert.ok(f.details.includes(next.join(" / ") || "—"));
        assert.ok(f.details.includes('EOS</span><strong>' + (stop ? "✓" : "×")));
      } else if (kind === "token") {
        const result = lib.trace(lib.starts[mode], lib.candidates(mode)[x - 1], lib.vocabulary(remove));
        assert.equal((f.art.match(/cgd-phase/g) || []).length, result.steps.length);
        assert.ok(f.details.includes(">" + result.committed + "<"));
        assert.equal(f.verdict, result.accept ? t("放行", "Allow") : t("屏蔽", "Block"));
        if (result.accept) assert.ok(f.details.includes(result.suffix.join(" → ")));
      } else {
        const p = lib.mass(x, [6, 5, 4][mode]);
        assert.equal((f.art.match(/cgd-live/g) || []).length, p.good);
        assert.equal((f.art.match(/cgd-x/g) || []).length, 100 - p.good);
        assert.ok(f.details.includes(p.cat + " / " + p.good));
        assert.deepEqual([...f.details.matchAll(/;width:([\d.]+)%/g)].map((m) => Number(m[1])),
          [100 * p.local, 100 * p.exact]);
        assert.ok(f.summary.includes(p.good + " / 100"));
      }
    }
    assert.ok(captions.size > o.max);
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
    isConnected: true, dataset: { constrained: kind },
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
  document.querySelectorAll = (s) => s === "[data-constrained]" ? [root] : [];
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
  const get = (name) => root.querySelector(".cgd-" + name);
  const many = (name) => root.querySelectorAll(".cgd-" + name);
  const check = (playing, moving) => {
    assert.equal(get("play").dataset.playing, String(playing));
    assert.equal(get("reader").attrs["aria-live"], playing ? "off" : "polite");
    assert.equal(root.classList.contains("cgd-running"), moving);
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
    const key = "constrained-" + kind, home = "https://example.org/manual/TOPICS/constrained/";
    const readback = () => Array.from(adapter.read());
    const initial = [o.start, ...o.groups.map(() => 0)];
    const play = get("play"), input = root.querySelector("input");
    assert.deepEqual(readback(), initial);
    assert.notDeepEqual(cases[key], initial);
    assert.equal((root.innerHTML.match(/class="cgd-play"/g) || []).length, 1);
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
    if (kind === "token") {
      many("candidate")[2].onclick();
      assert.deepEqual(readback(), [3, 1, 1]);
      assert.equal(get("verdict").textContent, t("屏蔽", "Block"));
      many("pick1")[0].onclick();
      assert.equal(get("verdict").textContent, t("放行", "Allow"));
    }
    get("reset").onclick(); check(false, false);
    assert.deepEqual(readback(), initial);
    play.onclick();
    const snapshot = get("art").innerHTML;
    for (const bad of [[], [...initial, 0], ...initial.flatMap((_, i) => [-1, 0.5, 11].map((v) => {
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

test("small cards and ledger keep room for EOS, trial labels and the ten probability cells", () => {
  const css = read(path.join(docs, "stylesheets/constrained.css"));
  assert.match(css, /data-md-color-scheme="slate"/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@container \(max-width: 25rem\)/);
  assert.match(css, /1rem repeat\(6,minmax\(0,1fr\)\) 2.1rem/);
  assert.match(css, /1.05rem repeat\(10,minmax\(0,1fr\)\)/);
  for (const rem of [18, 20]) for (const w of [242, 263, 280, 320, 376, 450, 500, 501, 630, 700]) {
    const inner = (w - 2) / rem;
    const narrow = inner <= 25;
    const room = narrow ? inner - 0.90 : (inner - 2 * 0.68 - 0.72) / 1.74;
    const card = Math.min(19, room) - 2 * 0.16;
    const glyph = (card - 1 - 2.1 - 7 * 0.12) / 6;
    assert.ok(glyph > 0.86);
    assert.ok(2.1 > 3 * 0.72 * 0.67);
    const trial = room - 2.15 * 2 - 2 - 3 * 0.14;
    assert.ok(trial > 6 * 0.83 * 0.67);
    const width = (Math.min(14, room) - 1.05 - 10 * 0.17) / 10;
    assert.ok(width * rem > 14);
    const deck = ((inner - 1.1 + 0.25) / (narrow ? 3 : 6)) - 0.25;
    assert.ok(deck > 4 * 0.78 * 0.67 + 0.2);
  }
  const icon = read(path.join(docs, "static/images/topics/constrained.svg"));
  assert.match(icon, /viewBox="0 0 160 120"/);
  assert.doesNotMatch(icon, /<script|href=/);
});

test("bilingual pages keep the same numerical experiment, routes, code and feedback", () => {
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = read(path.join(docs, "TOPICS/constrained." + lang + ".md"));
    const sections = [...md.matchAll(/^## .+ \{ #(\w+) \}/gm)].map((m) => m[1]);
    assert.deepEqual(sections, ["intuition", "derive", "research"]);
    const panels = [...md.matchAll(/<div data-constrained="(\w+)">([^<]+)<\/div>/g)];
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
    const table = [...md.matchAll(/^\| \x60(\[[CD][^\x60]+)\x60 \| (\d+)% \| (\d+)% \| (\d+)% \|/gm)];
    assert.equal(table.length, 4);
    const head = enumerate(6, 1);
    table.forEach(([, s, a, b, c], i) => {
      assert.equal(s, cards[i]);
      assert.deepEqual([a, b, c].map(Number), [head.raw[i], head.local[i], head.exact[i]].map((p) => p * 100));
    });
    const math = md.match(/\$\$[\s\S]*?\$\$|\$[^\n$]+\$/g);
    const headings = md.match(/^#+ /gm);
    const numbers = md.match(/\d+(?:\.\d+)?/g);
    const pair = { math, headings, answers, numbers, links, script };
    if (previous) assert.deepEqual(pair, previous);
    previous = pair;
  }
});
