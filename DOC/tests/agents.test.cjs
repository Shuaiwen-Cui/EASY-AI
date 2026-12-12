const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const file = (folder, name) => join(__dirname, "../docs/" + folder, name);
const source = file("javascripts", "agents.js");
const script = readFileSync(source, "utf8");
const { library, plan, simulate, trials, groups, initial, last, budgetView, ticketGrid, frame } = require(
  source
);
const kinds = ["trace", "retry", "audit"];
const faults = ["none", "once", "twice", "swap"];

test("the ID and the reading progress reach different calls and a verified zero is an answer", () => {
  for (const [id, n] of [
    ["A", 120],
    ["B", 144],
  ]) {
    for (let read = 0; read <= n; read++) {
      const run = simulate("none", 3, id, read);
      assert.equal(run.reply, n - read);
      assert.equal(run.reason, "ok");
      assert.deepEqual(run.calls, [
        { name: "loan", args: ["M"], value: { id, read } },
        { name: "book", args: [id], value: { id, pages: n } },
        { name: "sub", args: [n, read], value: n - read },
      ]);
    }
    for (const read of [-1, 1.25, n + 1]) {
      const r = simulate("none", 4, id, read);
      assert.equal(r.reason, "range");
      assert.equal(r.reply, null);
      assert.equal(r.calls.length, 2);
    }
  }
  const wrong = library("A", 72, "none");
  wrong.sub = () => 49;
  assert.equal(plan(wrong, 4).reason, "arithmetic");
  const swapped = library("A", 72, "swap");
  swapped.sub = () => assert.fail("must not subtract pages from another edition");
  const run = plan(swapped, 4);
  assert.equal(run.reason, "edition");
  assert.deepEqual(run.calls[1], { name: "book", args: ["A"], value: { id: "B", pages: 144 } });
  assert.equal(run.reply, null);
  assert.throws(() => simulate("none", 2), RangeError);
});

test("a timeout consumes a slot. A retry must leave room for subtraction", () => {
  for (const [cap, fault, names, reason] of [
    [3, "none", "loan book sub", "ok"],
    [4, "none", "loan book sub", "ok"],
    [3, "once", "loan book", "budget"],
    [3, "twice", "loan book", "budget"],
    [4, "once", "loan book book sub", "ok"],
    [4, "twice", "loan book book", "timeouts"],
    [3, "swap", "loan book", "edition"],
    [4, "swap", "loan book", "edition"],
  ]) {
    const log = simulate(fault, cap);
    assert.deepEqual(
      log.calls.map((c) => c.name),
      names.split(" ")
    );
    assert.equal(log.reply, reason === "ok" ? 48 : null);
    assert.equal(log.reason, reason);
    if (fault === "once" || fault === "twice") assert.equal(log.calls[1].value, null);
    if (log.calls[2]?.name === "book") assert.deepEqual(log.calls[2].args, log.calls[1].args);
    for (let k = 1; k <= log.calls.length + 1; k++) {
      const v = budgetView(log, k);
      assert.deepEqual(v.calls, log.calls.slice(0, k));
      assert.equal(v.done, k > log.calls.length);
      assert.equal(v.used, Math.min(k, log.calls.length));
      assert.equal(v.used + v.left, cap);
      assert.ok(v.planned.length <= v.left);
      if (k === 1) assert.deepEqual(v.planned, ["book(A)", "sub"]);
      if (k === 2 && fault === "once") assert.deepEqual(v.planned, cap === 3 ? [] : ["book(A)", "sub"]);
      if (v.done) assert.deepEqual(v.planned, []);
    }
  }
  // Up to the first timeout the controller cannot tell the two futures apart.
  for (const cap of [3, 4])
    for (const k of [1, 2]) {
      assert.deepEqual(budgetView(simulate("once", cap), k), budgetView(simulate("twice", cap), k));
      for (const zh of [true, false]) {
        const stage = (fault) => frame("retry", { tick: k, limit: cap - 3, fault }, zh);
        assert.deepEqual(stage(1), stage(2));
      }
    }
});

test("enumerate all 16 potential response pairs and compare with a session-wide outage", () => {
  for (const cap of [3, 4]) {
    for (const outage of [false, true]) {
      let hits = 0,
        calls = 0;
      const histogram = {};
      for (let first = 0; first < 4; first++)
        for (let second = 0; second < 4; second++) {
          const bad = [first === 3, (outage ? first : second) === 3];
          const tools = library("A", 72, "none");
          let i = 0;
          tools.book = (key) => (bad[i++] ? null : { id: key, pages: 120 });
          const log = plan(tools, cap);
          assert.ok(i <= 2);
          hits += Number(log.reply === 48);
          calls += log.calls.length;
          histogram[log.reason] = (histogram[log.reason] || 0) + 1;
        }
      const q = outage ? 1 : 1 / 4;
      assert.equal(hits / 16, cap === 3 ? 3 / 4 : 1 - q / 4);
      assert.equal(calls / 16, cap === 3 ? 3 - 1 / 4 : 3 + (1 - q) / 4);
      if (cap === 3) assert.deepEqual(histogram, { ok: 12, budget: 4 });
      else assert.deepEqual(histogram, outage ? { ok: 12, timeouts: 4 } : { ok: 15, timeouts: 1 });
    }
  }
});

test("the grid separates the scripted future from the returns already observed", () => {
  for (const cap of [3, 4])
    for (const [fault, key] of faults.entries()) {
      const log = simulate(key, cap);
      const expected =
        key === "none"
          ? [16, 12, 12, 12]
          : key === "swap"
            ? [16, 0, 0]
            : cap === 3
              ? [16, 4, 4]
              : key === "once"
                ? [16, 4, 3, 3, 3]
                : [16, 4, 1, 1];
      assert.equal(log.calls.length + 1, expected.length);
      expected.forEach((size, i) => {
        const { rows, matches, solved, cost } = ticketGrid(log, i + 1);
        assert.equal(matches, size);
        assert.deepEqual([solved, cost], cap === 3 ? [12, 44] : [15, 51]);
        assert.ok(
          rows
            .slice(0, 3)
            .flat()
            .every((cell) => cell.ok && cell.n === 3)
        );
        assert.deepEqual(
          rows[3].map(({ n, ok }) => (ok ? n : -n)),
          cap === 3 ? [-2, -2, -2, -2] : [4, 4, 4, -3]
        );
        for (const zh of [true, false]) {
          const data = frame("retry", { fault, limit: cap - 3, tick: i + 1 }, zh);
          assert.equal((data.extra.match(/role="cell"/g) || []).length, 16);
          assert.equal((data.extra.match(/agt-match/g) || []).length, size);
          assert.ok(data.extra.includes(solved + " / 16") && data.extra.includes(cost));
          assert.doesNotMatch(data.extra, /undefined|NaN|null/);
        }
      });
    }
});

function choose(n, k) {
  if (k > n) return 0;
  if (k === 0 || k === n) return 1;
  return choose(n - 1, k - 1) + choose(n - 1, k);
}

test("a guessed 48 and a justified stop swap places. Sets count distinct runs, not attempts", () => {
  const logs = trials();
  assert.deepEqual(
    logs.map((r) => r.log.reply),
    [48, 48, null, null]
  );
  assert.deepEqual(
    logs.map((r) => r.sent),
    [48, 48, 48, null]
  );
  assert.deepEqual(
    logs.map((r) => r.log.calls.length),
    [3, 4, 3, 2]
  );
  const valid = [
    [1, 2, 3],
    [1, 2],
    [1, 2, 4],
  ];
  for (let rule = 0; rule < 3; rule++) {
    const ids = valid[rule];
    assert.deepEqual(
      logs.filter((r) => r.scores[rule]).map((r) => r.number),
      ids
    );
    for (let k = 1; k <= 4; k++) {
      const { sets, any, all } = groups(k, rule);
      assert.equal(sets.length, choose(4, k));
      assert.equal(new Set(sets.map((x) => x.label)).size, choose(4, k));
      for (const group of sets) {
        assert.equal(new Set(group.ids).size, k);
        assert.ok(group.ids.every((i) => i >= 1 && i <= 4));
        assert.equal(group.wins, group.ids.filter((i) => ids.includes(i)).length);
      }
      assert.equal(any, choose(4, k) - choose(4 - ids.length, k));
      assert.equal(all, choose(ids.length, k));
    }
  }
  const winPairs = (rule) =>
    groups(2, rule)
      .sets.filter((g) => g.wins === 2)
      .map((g) => g.label);
  assert.deepEqual(winPairs(0), ["12", "13", "23"]);
  assert.deepEqual(winPairs(1), ["12"]);
  assert.deepEqual(winPairs(2), ["12", "14", "24"]);
  assert.deepEqual(
    groups(2, 1).sets.map((x) => x.wins),
    [2, 1, 1, 1, 1, 0]
  );
});

function finite(data) {
  assert.doesNotMatch(data.html + data.status, /NaN|undefined|null|Infinity|@[{]/);
  assert.ok(data.status.trim());
}

test("trace frames keep pending results hidden and all SVG labels clear of card boundaries", () => {
  const style = readFileSync(file("stylesheets", "agents.css"), "utf8");
  assert.match(style, /\.agt-calls text\s*{[^}]*font-size:\s*15px/);
  for (const zh of [true, false])
    for (const copy of [0, 1])
      for (const done of [0, 1, 2]) {
        const id = copy ? "B" : "A",
          read = [72, 80, 120][done],
          n = copy ? 144 : 120;
        for (let tick = 1; tick <= 5; tick++) {
          const data = frame("trace", { tick, copy, done }, zh);
          finite(data);
          assert.match(data.html, /viewBox="0 0 276 160" role="img" aria-label="[^"]+"/);
          const rects = Array.from(
            data.html.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="(\d+)"/g),
            (m) => m.slice(1).map(Number)
          );
          const texts = Array.from(
            data.html.matchAll(/<text x="([\d.]+)" y="([\d.]+)"([^>]*)>([^<]+)<\/text>/g)
          );
          assert.equal(rects.length, 6);
          assert.equal(texts.length, 6);
          assert.equal(data.html.includes('class="agt-stored"'), tick >= 3);
          assert.deepEqual(
            texts.map((m) => m[4]),
            [
              "loan(M)",
              tick === 1 ? "?" : id + " · " + read,
              tick < 2 ? "···" : "book(" + id + ")",
              tick < 2 ? "···" : tick === 2 ? "?" : id + " · " + n,
              tick < 3 ? "···" : "sub(" + n + "," + read + ")",
              tick < 3 ? "···" : tick === 3 ? "?" : String(n - read),
            ]
          );
          for (const [i, [x, y, w, h]] of rects.entries()) {
            assert.ok(x >= 2 && x + w <= 262 && y >= 2 && y + h <= 158);
            for (const [a, b, width, height] of rects.slice(0, i)) assert.ok(a + width < x || b + height < y);
            const [, cx, cy, attrs, label] = texts[i];
            const size = Number(attrs.match(/textLength="(\d+)"/)?.[1]) || label.length * 15 * 0.63;
            assert.ok(Number(cx) - size / 2 >= x + 4 && Number(cx) + size / 2 <= x + w - 4, label);
            assert.ok(Number(cy) - 13 >= y + 3 && Number(cy) + 4 <= y + h - 3);
          }
          const percent = Number(data.html.match(/width:([\d.]+)%/)[1]);
          assert.ok(Math.abs(percent - (tick < 3 ? 0 : (read / n) * 100)) < 1e-9);
          if (tick === 5) assert.ok(data.status.includes(read + " + " + (n - read) + " = " + n));
        }
      }
  // A 263 px card loses its 2px border and at most .62rem on each side.
  // The two-column breakpoint is 30.5rem with an inter-column gap of .8rem.
  for (const rem of [16, 18, 20])
    for (let width = 263; width <= 960; width++) {
      const body = Math.min(width, 36 * rem) - 2;
      const inset = (body <= 17 * rem ? 0.4 : 0.62) * 2 * rem;
      const plot = body < 30.5 * rem ? body - inset : (body - inset - 0.8 * rem) / 2;
      assert.ok((15 * Math.min(plot, 16 * rem)) / 276 >= 12, "minimum simulated label size");
      assert.ok((plot - 4.6 * 0.68 * rem) / 6 >= 1.45 * 0.68 * rem, "six two-digit set labels fit");
    }
});

test("render every retry and grading frame, including both sides of the guessing counterexample", () => {
  for (const zh of [true, false]) {
    for (const [fault, key] of faults.entries())
      for (const limit of [0, 1]) {
        const log = simulate(key, limit + 3);
        const n = last("retry", { fault, limit });
        assert.equal(n, log.calls.length + 1);
        for (let tick = 1; tick <= n; tick++) {
          const data = frame("retry", { fault, limit, tick }, zh);
          finite(data);
          const used = Math.min(tick, n - 1);
          assert.equal((data.html.match(/class="agt-slot /g) || []).length, 4);
          assert.equal((data.html.match(/agt-(?:warning|fact)\b/g) || []).length, used);
          assert.ok(data.html.includes(used + " / " + log.cap));
          if (tick === n)
            assert.ok(
              data.html.includes(
                log.reply === null ? (zh ? "无法确认" : "cannot verify") : zh ? "还剩 48 页" : "48 pages left"
              )
            );
        }
      }
    for (let rule = 0; rule < 3; rule++)
      for (let count = 0; count < 3; count++) {
        const { sets, any, all } = groups(count + 1, rule);
        assert.equal(last("audit", { rule, count }), sets.length);
        for (const [i, set] of sets.entries()) {
          const data = frame("audit", { rule, count, tick: i + 1 }, zh);
          finite(data);
          assert.equal((data.html.match(/role="table"/g) || []).length, 2);
          assert.equal((data.html.match(/agt-entry agt-mark/g) || []).length, count + 1);
          assert.equal((data.html.match(/class="agt-picked"/g) || []).length, 3);
          assert.ok(data.html.includes('class="agt-picked">' + set.label + "<"));
          assert.ok(data.status.includes(set.ids.join(" + ")));
          assert.ok(data.html.includes(">" + any + "/" + sets.length + "<"));
          assert.ok(data.html.includes(">" + all + "/" + sets.length + "<"));
          assert.ok(data.html.includes(zh ? "猜 48" : "Guess 48"));
          assert.ok(data.html.includes(zh ? "停答" : "Stop"));
        }
      }
  }
});

test("matching bilingual examples, equations, anchors, fallbacks and feedback. No external calls", () => {
  const pages = ["zh", "en"].map((lang) =>
    readFileSync(file("TOPICS", "agents." + lang + ".md"), "utf8").replace(/\r/g, "")
  );
  for (const page of pages) {
    assert.deepEqual(
      [...page.matchAll(/^## .+ \{ #(\w+) \}$/gm)].map((m) => m[1]),
      ["intuition", "derive", "research"]
    );
    assert.deepEqual(
      [...page.matchAll(/<div data-agents="(\w+)">[^<]+<\/div>/g)].map((m) => m[1]),
      kinds
    );
    const quizzes = page.match(/<div class="ai-quiz"[\s\S]*?<\/div>/g);
    assert.equal(quizzes.length, 3);
    for (const q of quizzes) {
      assert.equal((q.match(/data-correct="true"/g) || []).length, 1);
      assert.equal((q.match(/data-why="[^"]+"/g) || []).length, 3);
      assert.match(q, /<output aria-live="polite"><\/output>/);
    }
    assert.equal((page.match(/\x60{3}python/g) || []).length, 1);
    assert.ok(page.includes("evidence 1100 5 1 6"));
    assert.doesNotMatch(page.replace(/\x60{3}python[\s\S]*?\x60{3}/g, ""), /[;；：]|(?<!https)(?<!-):/);
    assert.match(page, /2406\.12045#page=5/);
    assert.match(page, /2025\.findings-naacl\.65/);
  }
  for (const re of [
    /^#+ /gm,
    /\x60{3}python[\s\S]*?\x60{3}/g,
    /\${1,2}[^$]+\${1,2}/g,
    /\]\([^)]+\)/g,
    /data-correct="true" data-why|type="button" data-why/g,
  ]) {
    assert.deepEqual(pages[0].match(re), pages[1].match(re));
  }
  assert.doesNotMatch(
    script,
    /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|eval|localStorage|sessionStorage)\b/
  );
});

// Exercise the real event handlers without a browser or real timeouts.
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
  root.dataset.agents = kind;
  root.isConnected = true;
  root.classList = {
    toggle(k, yes) {
      if (yes) classes.add(k);
      else classes.delete(k);
    },
  };
  root.querySelector = q;
  document.documentElement = { lang };
  document.querySelectorAll = (key) => (key === "[data-agents]" ? [root] : []);
  media.matches = reduced;
  let visibility = null,
    task = null;
  vm.runInNewContext(script, {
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
  const btn = (key) => q('[data-agt="' + key + '"]');
  return {
    root,
    document,
    media,
    btn,
    q,
    click(key) {
      assert.ok(root.innerHTML.includes('data-agt="' + key + '"'));
      btn(key).onclick();
    },
    visible(on) {
      visibility([{ isIntersecting: on }]);
    },
    running() {
      assert.equal(Boolean(task), classes.has("agt-running"));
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
      return q(".agt-scene").innerHTML;
    },
  };
}

test("autoplay obeys visibility, motion preferences, global opt-out, keyboard focus and manual controls", () => {
  for (const kind of kinds) {
    const p = player(kind),
      button = p.btn("play"),
      input = p.q("input");
    assert.equal((p.root.innerHTML.match(/data-agt="play"/g) || []).length, 1);
    assert.equal(button.dataset.playing, "true");
    assert.ok(!p.running());
    p.visible(true);
    p.tick();
    assert.equal(Number(input.value), 2);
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
    assert.ok(!p.running());
    assert.equal(button.dataset.playing, "false");
    p.click("play");
    p.tick();
    p.root.events.focusin({ target: input });
    assert.equal(button.dataset.playing, "false");
    p.click("back");
    assert.equal(Number(input.value), 2);
    p.click("next");
    assert.equal(Number(input.value), 3);
    p.scrub(input.max);
    p.click("next");
    assert.equal(Number(input.value), Number(input.max));
    p.click("play");
    assert.equal(Number(input.value), 1);
    input.onpointerdown();
    assert.ok(!p.running());
    p.click("reset");
    assert.equal(Number(input.value), 1);
    assert.equal(p.btn("back").attrs["aria-disabled"], "true");
    assert.ok(p.q("[role=status]").textContent);
    for (const opt of [{ paused: true }, { reduced: true }]) {
      const off = player(kind, opt);
      off.visible(true);
      assert.ok(!off.running());
      assert.equal(off.btn("play").dataset.playing, "false");
      off.click("play");
      off.tick();
      assert.ok(off.running());
      off.click("play");
      assert.ok(!off.running());
    }
  }
});

test("manual comparisons retain the relevant step and reset restores the original observation", () => {
  const a = player("trace"),
    b = player("retry"),
    c = player("audit", { lang: "zh-CN" });
  for (const p of [a, b, c]) p.visible(true);
  a.scrub(5);
  a.click("done1");
  assert.match(a.scene(), /80 \+ 40 = 120/);
  a.click("copy1");
  assert.match(a.scene(), /80 \+ 64 = 144/);
  b.click("fault1");
  assert.match(b.scene(), /One retry fits/);
  b.click("limit0");
  assert.match(b.scene(), /1 call left, 2 needed/);
  b.scrub(3);
  assert.match(b.scene(), /cannot verify/);
  b.click("limit1");
  assert.equal(Number(b.q("input").value), 5);
  assert.match(b.scene(), /48 pages left/);
  b.click("fault3");
  assert.match(b.scene(), /reply was for B/);
  c.scrub(2);
  assert.match(c.scene(), /1 \+ 3.*通过 1 \/ 2 次/);
  c.click("rule0");
  assert.match(c.scene(), /1 \+ 3.*通过 2 \/ 2 次/);
  c.click("rule2");
  assert.match(c.scene(), /1 \+ 3.*通过 1 \/ 2 次/);
  c.click("count2");
  assert.equal(Number(c.q("input").max), 4);
  for (const [i, p] of [a, b, c].entries()) {
    assert.ok(!p.running());
    p.click("reset");
    const key = kinds[i];
    assert.equal(p.scene(), frame(key, initial(key), i === 2).html);
    assert.equal(p.btn("play").dataset.playing, "false");
  }
});
