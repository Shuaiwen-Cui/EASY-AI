const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const source = "../docs/javascripts/ctc.js";
const ctc = require(source);
const js = readFileSync(join(__dirname, source), "utf8");
const near = (x, y, tol = 1e-10) => assert.ok(Math.abs(x - y) < tol, String(x) + " vs " + String(y));
const targets = ["", "A", "B", "AA", "AB", "BA", "BB", "ABA", "BAB"];

// Independent oracle. Enumerate base-three codes, collapse identical runs
// with a regular expression and multiply the selected frame probabilities.
function enumerate(a, mid = [0.2, 0.3, 0.5]) {
  const end = [a, 0.1, 0.9 - a];
  const rows = [end, mid, end];
  return Array.from({ length: 27 }, (_, code) => {
    const ids = code.toString(3).padStart(3, "0").split("").map(Number);
    const raw = ids.map((i) => "AB·"[i]).join("");
    const y = raw.replace(/(.)\1+/gu, "$1").replaceAll("·", "");
    const prob = ids.reduce((p, k, i) => p * rows[i][k], 1);
    return { raw, y, prob, ids };
  });
}
const total = (rows) => rows.reduce((s, r) => s + r.prob, 0);

test("blank preserves a repetition boundary, and short inputs cannot emit arbitrary words", () => {
  for (const [raw, target] of [
    ["A·A", "AA"],
    ["AA·A", "AA"],
    ["A·AA", "AA"],
    ["AAA", "A"],
    ["···", ""],
    ["ABBB", "AB"],
    ["·AA··AB", "AAB"],
  ])
    assert.equal(ctc.collapse(raw), target);
  assert.equal(ctc.forward("AAA").total, 0);
  assert.equal(ctc.forward("ABB").total, 0);
  assert.equal(ctc.forward("").total, 45);
  assert.deepEqual(ctc.forward("A").mass, [
    [1000, 0, 0],
    [300, 600, 0],
    [150, 180, 300],
    [45, 198, 144],
  ]);
  assert.equal(ctc.forward("AA").mass[2][3], 0);
  assert.deepEqual(ctc.forward("AA").sources[3], [3, 2]);
  assert.deepEqual(ctc.forward("AB").sources[3], [3, 2, 1]);
  assert.deepEqual(ctc.forward("AA").mass[3], [45, 198, 144, 180, 0]);
  assert.deepEqual(ctc.forward("AB").mass[3], [45, 198, 144, 66, 54]);
});

test("the forward sums and the middle-frame posterior match exhaustive alignment enumeration", () => {
  for (const a of [4, 6, 8]) {
    const rows = enumerate(a / 10);
    near(total(rows), 1);
    assert.deepEqual(new Set(rows.map((r) => r.y)), new Set(targets));
    const all = ctc.paths(a);
    assert.equal(new Set(all.map((p) => p.raw)).size, 27);
    let prior = 1001;
    for (const p of all) {
      const r = rows.find((r) => r.raw === p.raw);
      assert.equal(p.y, r.y);
      near(p.mass, r.prob * 1000);
      assert.ok(prior >= p.mass);
      prior = p.mass;
    }
    for (const y of targets) {
      const ok = rows.filter((r) => r.y === y);
      const f = ctc.forward(y, a);
      near(f.total, total(ok) * 1000);
      assert.equal(f.total, ctc.count(a, 26).totals[y]);
      for (let i = 0; i < 3; i++) {
        const joint = total(ok.filter((r) => r.ids[1] === i));
        near(f.joint["AB·"[i]], joint * 1000);
        near(f.posterior[i], joint / total(ok));
      }
      near(
        f.posterior.reduce((x, y) => x + y),
        1
      );
      near(
        f.gradient.reduce((x, y) => x + y),
        0
      );
    }
  }
  assert.deepEqual(ctc.forward("A").joint, { A: 162, B: 0, "·": 180 });
  assert.deepEqual(ctc.forward("AA").posterior, [0, 0, 1]);
  assert.deepEqual(ctc.forward("AB").joint, { A: 18, B: 72, "·": 30 });
});

test("differentiate the enumerated loss independently and verify the update and the counterexample", () => {
  const z = [0.2, 0.3, 0.5].map(Math.log);
  const loss = (scores, y) => {
    const raw = scores.map(Math.exp);
    const norm = raw.reduce((x, y) => x + y);
    return -Math.log(
      total(
        enumerate(
          0.6,
          raw.map((x) => x / norm)
        ).filter((r) => r.y === y)
      )
    );
  };
  for (const y of targets) {
    const f = ctc.forward(y);
    const h = 1e-5;
    const next = z.map((x, i) => {
      const up = z.slice(),
        down = z.slice();
      up[i] += h;
      down[i] -= h;
      near((loss(up, y) - loss(down, y)) / (2 * h), f.gradient[i], 1e-8);
      return x - f.gradient[i];
    });
    const trained = ctc.trainOne(f);
    near(trained.newLoss, loss(next, y));
    near(trained.updated, Math.exp(-loss(next, y)));
    if (y === "A") {
      near(loss(z, y), 1.07294, 5e-6);
      near(loss(next, y), 0.92035, 5e-6);
    }
  }
  for (const [a, greedy, best] of [
    [0.4, "", "A"],
    [0.6, "AA", "A"],
    [0.74, "AA", "A"],
    [0.75, "AA", "AA"],
    [0.8, "AA", "AA"],
  ]) {
    const rows = enumerate(a);
    const values = Object.fromEntries(targets.map((y) => [y, total(rows.filter((r) => r.y === y))]));
    near(values.A, 0.162 + a * (0.9 - a));
    near(values.AA, 0.5 * a * a);
    assert.equal(rows.slice().sort((l, r) => r.prob - l.prob)[0].y, greedy);
    assert.equal(Object.entries(values).sort((l, r) => r[1] - l[1])[0][0], best);
  }
});

function labels(svg) {
  return [...svg.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)" [^>]*>([^<]*)<\/text>/g)].map(
    ([, x, y, anchor, text]) => ({ x: Number(x), y: Number(y), anchor, text })
  );
}
const row = (svg, y) =>
  labels(svg)
    .filter((l) => l.y === y)
    .sort((l, r) => l.x - r.x)
    .map((l) => l.text);
test("visible numbers agree across all cell, summary and contributor frames", () => {
  for (const zh of [true, false]) {
    for (const [choice, raw] of ctc.choices.collapse.entries()) {
      const end = ctc.draw("collapse", { choice, frame: 5 }, zh);
      const r = enumerate(0.6).find((r) => r.raw === raw);
      assert.equal(row(end.svg, 230).slice(1).join(""), r.y || "∅");
      assert.equal(end.stats[1][1], Math.round(r.prob * 1000) / 10 + "%");
      assert.equal(end.stats[2][1], r.y || "∅");
      assert.equal(row(end.svg, 263).slice(1).join(""), choice === 0 ? "A" : r.y || "∅");
    }
    for (const [choice, target] of ctc.choices.forward.entries()) {
      const f = ctc.forward(target);
      const n = f.slots.length,
        end = ctc.last("forward", { choice });
      assert.equal(end, 3 * n + 3);
      for (let frame = 0; frame <= end; frame++) {
        const view = ctc.draw("forward", { choice, frame }, zh);
        for (const [j, slot] of f.slots.entries()) {
          const visible = f.mass
            .filter((_, i) => i === 0 || (i - 1) * n + j + 1 <= frame)
            .map((r) => String(r[j]));
          assert.deepEqual(
            row(view.svg, 63 + j * 36).filter((v) => v !== "×"),
            ["s" + j, slot, ...visible]
          );
        }
        if (frame === end - 2) assert.equal(view.stats[2][1], f.total / 10 + "%");
        if (frame === end) {
          const update = ctc.trainOne(f);
          assert.equal(view.stats[2][1], String(Number(update.newLoss.toFixed(5))));
          assert.ok(update.newLoss < update.loss);
        }
        if (frame === end - 1) {
          assert.equal(view.stats[1][1], String(Number(f.posterior[0].toFixed(4))));
          assert.equal(view.stats[2][1], String(Number(f.gradient[0].toFixed(4))));
          assert.ok(view.svg.includes(Object.values(f.joint).join(" + ") + " = " + f.total));
        }
      }
      const highlight = ctc.draw("forward", { choice, frame: ctc.jump("forward", choice, 0) }, zh);
      assert.equal(highlight.svg.includes("stroke-dasharray"), target === "AA");
      assert.equal(highlight.stats[1][1], "s" + (n - 2));
    }
  }
});

test("the path ledger adds each mass once, shows ties and ends at exactly 1000", () => {
  assert.deepEqual(ctc.count(6, 3).leaders, ["A", "AA"]);
  assert.equal(ctc.count(6, 4).totals.A, 252);
  assert.equal(ctc.count(6, 4).totals.AA, 180);
  for (const [choice, a] of ctc.choices.decode.entries()) {
    let previous = 0;
    for (let frame = 0; frame <= 26; frame++) {
      const tally = ctc.count(a, frame);
      const view = ctc.draw("decode", { choice, frame }, false);
      assert.equal(tally.seen, previous + tally.current.mass);
      assert.equal(view.stats[2][1], tally.seen / 10 + "%");
      previous = tally.seen;
      for (const [i, s] of ctc.outputs.entries()) {
        assert.deepEqual(row(view.svg, 153 + i * 24), [
          s || "∅",
          String(tally.counts[s]),
          String(tally.totals[s]),
        ]);
        const fills = [
          ...view.svg.matchAll(
            /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="12" [^>]*fill="var\(--ctc-([ab])\)"/g
          ),
        ].filter((m) => +m[2] === 142 + i * 24);
        const width = fills.reduce((s, m) => s + +m[3], 0);
        near(width, (tally.totals[s] * 127) / 400);
        assert.ok(fills.every((m) => +m[1] >= 104 && +m[1] + +m[3] <= 231));
      }
    }
    assert.equal(previous, 1000);
  }
});

test("all 312 localized scenes keep numeric labels, arrows and bars inside the phone layout", () => {
  let count = 0;
  for (const zh of [true, false])
    for (const kind of Object.keys(ctc.choices)) {
      for (const choice of ctc.choices[kind].keys()) {
        for (let frame = 0; frame <= ctc.last(kind, { choice }); frame++) {
          const { svg, spoken, note, stats } = ctc.draw(kind, { choice, frame }, zh);
          const caption = svg.match(/role="img" aria-label="([^"]+)"/)[1];
          assert.ok(spoken.includes(caption) && spoken.includes(note));
          for (const [k, v] of stats) assert.ok(spoken.includes(k + " " + v));
          assert.doesNotMatch(svg + spoken, /Infinity|undefined|NaN|width="-|height="-/);
          const height = Number(svg.match(/viewBox="0 0 282 (\d+)"/)[1]);
          const inside = (x, y) =>
            assert.ok(
              x >= 0 && x <= 282 && y >= 0 && y <= height,
              "Out of bounds " + [kind, choice, frame, x, y]
            );
          for (const [, x, y, w, h] of svg.matchAll(
            /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
          )) {
            inside(+x, +y);
            inside(+x + +w, +y + +h);
          }
          for (const [, x, y] of svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) inside(+x, +y);
          const boxes = [];
          for (const { x, y, anchor, text } of labels(svg)) {
            const width = [...text].reduce(
              (s, c) =>
                s + (/[\u3400-\u9fff]/u.test(c) ? 15 : /[mMwW%→]/.test(c) ? 13 : /[ .il·]/.test(c) ? 4.5 : 9),
              0
            );
            const start = x - { middle: 0.5, start: 0, end: 1 }[anchor] * width;
            const end = start + width;
            inside(start, y - 12);
            inside(end, y + 4);
            for (const b of boxes) {
              if (Math.abs(b.y - y) < 16)
                assert.ok(
                  end <= b.start || start >= b.end,
                  "Text collision " + [kind, choice, frame, b.text, text]
                );
            }
            boxes.push({ start, end, y, text });
          }
          count++;
        }
      }
    }
  assert.equal(count, 312);
});

// Run each controller in its own clock and mock viewport. No browser,
// real waiting or third-party DOM dependency is needed.
function player(kind, reduced = false, paused = false) {
  const handlers = new Map(),
    ops = new Map(),
    pending = new Map();
  const element = () => ({
    dataset: {},
    attrs: {},
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    },
    addEventListener(k, f) {
      handlers.set(k, f);
    },
    removeEventListener(k, f) {
      if (handlers.get(k) === f) handlers.delete(k);
    },
  });
  const root = Object.assign(element(), { dataset: { ctc: kind }, isConnected: true });
  const ui = new Map();
  root.querySelector = (selector) => {
    const op = selector.match(/data-ctc-op="([^"]+)"/)?.[1];
    if (op) {
      assert.ok(root.innerHTML.includes('data-ctc-op="' + op + '"'));
      if (!ops.has(op)) ops.set(op, element());
      return ops.get(op);
    }
    if (!ui.has(selector)) ui.set(selector, element());
    return ui.get(selector);
  };
  const media = Object.assign(element(), { matches: reduced });
  const document = Object.assign(element(), { hidden: false, documentElement: { lang: "en" } });
  let observer,
    disconnected = false,
    serial = 0;
  const ctx = vm.createContext({
    module: { exports: {} },
    matchMedia: () => media,
    EasyMotion: { paused },
    clearTimeout(id) {
      pending.delete(id);
    },
    setTimeout(fn) {
      pending.set(++serial, fn);
      return serial;
    },
    IntersectionObserver: class {
      constructor(cb) {
        observer = cb;
      }
      observe(el) {
        assert.equal(el, root);
      }
      disconnect() {
        disconnected = true;
      }
    },
  });
  vm.runInContext(js, ctx);
  ctx.document = document;
  const dispose = ctx.module.exports.mount(root);
  return {
    ops,
    ui,
    root,
    pending,
    handlers,
    media,
    document,
    dispose,
    click: (key) => ops.get(key).onclick(),
    visible: (yes) => observer([{ isIntersecting: yes }]),
    disconnected: () => disconnected,
    tick() {
      assert.equal(pending.size, 1);
      const [key, fn] = pending.entries().next().value;
      pending.delete(key);
      fn();
    },
  };
}

test("each scene has one pausable player, suspends offscreen, honors motion settings and releases its timer", () => {
  for (const kind of Object.keys(ctc.choices)) {
    const p = player(kind),
      rail = p.ui.get("input"),
      running = () => p.ops.get("play").dataset.playing;
    assert.equal([...p.ops.values()].filter((b) => "playing" in b.dataset).length, 1);
    assert.equal(running(), "true");
    assert.equal(p.pending.size, 0);
    p.visible(true);
    p.tick();
    assert.equal(+rail.value, 1);
    p.document.hidden = true;
    p.handlers.get("visibilitychange")();
    assert.equal(p.pending.size, 0);
    p.document.hidden = false;
    p.handlers.get("visibilitychange")();
    p.tick();
    assert.equal(+rail.value, 2);
    p.visible(false);
    assert.equal(p.pending.size, 0);
    p.visible(true);
    p.handlers.get("focusin")({ target: rail });
    assert.equal(running(), "false");
    assert.equal(p.pending.size, 0);
    rail.value = 3;
    rail.oninput();
    assert.equal(+rail.value, 3);
    assert.ok(rail.attrs["aria-valuetext"]);
    assert.ok(p.ui.get(".ctc-live").textContent.includes(rail.attrs["aria-valuetext"]));
    p.click("back");
    assert.equal(+rail.value, 2);
    p.click("next");
    assert.equal(+rail.value, 3);
    p.click("choose1");
    assert.equal(p.ops.get("choose1").attrs["aria-pressed"], "true");
    if (kind === "forward") {
      p.click("jump0");
      assert.equal(+rail.value, 9);
      p.click("choose2");
      assert.equal(+rail.value, 9);
      p.click("jump3");
      assert.equal(+rail.value, 17);
      p.click("choose0");
      assert.equal(+rail.value, 11);
      p.click("next");
      assert.equal(+rail.value, 12);
    }
    if (kind === "decode") {
      p.click("jump1");
      assert.equal(+rail.value, 4);
      p.click("jump2");
      assert.equal(+rail.value, 26);
    }
    p.click("play");
    assert.equal(+rail.value, 0);
    p.media.matches = true;
    p.handlers.get("change")();
    assert.equal(running(), "false");
    p.click("play");
    p.tick();
    rail.onpointerdown();
    assert.equal(running(), "false");
    p.click("reset");
    assert.equal(+rail.value, 0);
    assert.equal(p.ops.get("choose" + ctc.initial(kind).choice).attrs["aria-pressed"], "true");
    p.click("play");
    p.dispose();
    assert.equal(p.pending.size, 0);
    assert.equal(p.handlers.size, 0);
    assert.ok(p.disconnected());
    for (const [reduce, pause] of [
      [false, true],
      [true, false],
    ]) {
      const off = player(kind, reduce, pause);
      off.visible(true);
      assert.equal(off.ops.get("play").dataset.playing, "false");
      assert.equal(off.pending.size, 0);
      off.click("play");
      off.tick();
      off.dispose();
    }
  }
});

test("both pages ship the same formulas and Python, matching anchors, accessible fallbacks and explained quizzes", () => {
  const pages = ["zh", "en"].map((lang) =>
    readFileSync(join(__dirname, "../docs/BASICS", "ctc." + lang + ".md"), "utf8").replace(
      /\r\n/g,
      "\n"
    )
  );
  for (const page of pages) {
    assert.deepEqual(
      [...page.matchAll(/^## .*?\{ #(\w+) \}/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...page.matchAll(/<div data-ctc="(\w+)">([^<]+)<\/div>/g)].map((m) => m[1]),
      ["collapse", "forward", "decode"]
    );
    assert.equal(page.match(/<div class="ai-quiz"/g).length, 2);
    assert.equal(page.match(/<output aria-live="polite">/g).length, 2);
    assert.equal(page.match(/data-why=/g).length, 6);
    assert.equal(page.match(/data-correct="true"/g).length, 2);
    assert.equal(page.match(/\x60{3}python/g).length, 1);
    assert.match(page, /icml_2006\.pdf#page=6/);
  }
  const [zh, en] = pages;
  assert.deepEqual(zh.match(/^#{1,3} /gm), en.match(/^#{1,3} /gm));
  assert.deepEqual(zh.match(/\$\$?[^$]+\$\$?/g), en.match(/\$\$?[^$]+\$\$?/g));
  assert.deepEqual(zh.match(/\x60{3}python[\s\S]+?\x60{3}/g), en.match(/\x60{3}python[\s\S]+?\x60{3}/g));
});
