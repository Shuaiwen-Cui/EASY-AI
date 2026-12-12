const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const file = (dir, name) => resolve(__dirname, "../docs", dir, name);
const source = file("javascripts", "speculative.js");
const script = readFileSync(source, "utf8");
const { allocate, dist, drawIndex, block, cost, initial, last, valid, frame } = require(source);
const kinds = ["mass", "block", "cost"];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + " differs from " + b);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const target = [40, 30, 30];
const drafts = [[60, 20, 20], [60, 30, 10], [100, 0, 0], [40, 30, 30]];

test("all 4356 pairs of three-letter distributions on a ten-ticket grid preserve the target", () => {
  const all = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10 - a; b++) all.push([a, b, 10 - a - b]);
  assert.equal(all.length, 66);
  for (const p of all) for (const q of all) {
    const { kept, pool, extra, out } = allocate(p, q);
    close(pool, sum(p.map((v, i) => Math.abs(v - q[i]))) / 2);
    close(sum(kept) + pool, 10);
    close(sum(extra), pool);
    for (let i = 0; i < 3; i++) {
      const rate = q[i] ? Math.min(1, p[i] / q[i]) : 0;
      close(kept[i], q[i] * rate);
      close(extra[i], Math.max(0, p[i] - q[i]));
      close(out[i], p[i]);
    }
  }
  const p = target, q = drafts[0];
  assert.deepEqual(allocate(p, q).kept, [40, 20, 20]);
  assert.deepEqual(allocate(p, q).extra, [0, 10, 10]);
  assert.deepEqual(allocate(p, q, 1).out, [48, 26, 26]);
  assert.deepEqual(allocate(p, q, 2).out, [76, 12, 12]);
  assert.deepEqual(allocate(p, drafts[1]).extra, [0, 0, 20]);
  assert.deepEqual(allocate(p, drafts[2]).extra, [0, 30, 30]);
  assert.deepEqual(allocate(p, drafts[3]).extra, [0, 0, 0]);
});

test("conditional redraw shares multiply by the rejected pool to give the increments under the boxes", () => {
  for (const zh of [true, false]) for (const [version, draft] of drafts.entries()) {
    for (const rule of [0, 1, 2]) {
      const { html, status } = frame("mass", [3, version, rule], zh);
      const expected = rule === 0 ? target.map((v, i) => Math.max(0, v - draft[i])) : target;
      const pool = rule === 2 ? 100 - draft[0] : sum(target.map((v, i) => Math.max(0, draft[i] - v)));
      const conditional = zh ? "已知被拒" : "Given rejection";
      if (pool === 0) {
        assert.ok(!html.includes(conditional));
        assert.ok(status.includes(zh ? "没有拒绝" : "No rejection"));
        continue;
      }
      const shares = expected.map((v) => 100 * v / sum(expected));
      const description = shares.join("% · ") + "%";
      for (const text of [html, status]) {
        assert.ok(text.includes(conditional));
        assert.ok(text.includes(description));
      }
      const shown = [...html.matchAll(/<strong>\+ ([\d.]+)%<\/strong>/g)].map((m) => Number(m[1]));
      assert.deepEqual(shown, shares.map((x) => x * pool / 100));
    }
  }
});

test("ticket fills, cut marks and outline geometry encode all modes, including fractional redraws", () => {
  for (const zh of [false, true]) for (const [j, q] of drafts.entries()) {
    for (let rule = 0; rule < 3; rule++) for (let step = 1; step <= 4; step++) {
      const { html } = frame("mass", [step, j, rule], zh);
      const banks = [...html.matchAll(/<svg viewBox="0 0 76 31"[^>]*>(.*?)<\/svg>/gs)];
      assert.equal(banks.length, 6);
      const { kept, extra } = allocate(target, q, rule);
      for (let i = 0; i < banks.length; i++) {
        const source = i < 3, col = i % 3;
        const marks = [...banks[i][1].matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*class="spd-(\w+)"/g)];
        const boxes = new Set();
        const paint = { keep: 0, add: 0, raw: 0 };
        for (const [, x0, y0, w0, h0, cls] of marks) {
          const [x, y, w, h] = [x0, y0, w0, h0].map(Number);
          assert.ok(x > 0 && y > 0 && w > 0 && h > 0 && x + w < 76 && y + h < 31);
          if (h === 12) {
            assert.equal(w, 12);
            assert.equal(x % 15, 2);
            assert.equal(y % 15, 2);
            boxes.add(x + "," + y);
          } else {
            assert.equal(h, 10);
            assert.ok(x % 15 + w <= 13);
            paint[cls] += w;
          }
        }
        assert.equal(boxes.size, 10);
        assert.equal(paint.raw, source && step === 1 ? q[col] : 0);
        assert.equal(paint.keep, step >= 2 ? kept[col] : 0);
        assert.equal(paint.add, !source && step === 4 ? extra[col] : 0);
        assert.equal((banks[i][1].match(/spd-cross/g) || []).length, source && step >= 2 ? (q[col] - kept[col]) / 10 : 0);
      }
    }
  }
});

test("the first rejected token invalidates the whole suffix and only a full pass earns a bonus", () => {
  const results = [["B", "C"], ["AA", "AC"], ["ABA", "ABB"], ["ABCA", "ABCC"]];
  const p = [[40, 30, 30], [30, 40, 30], [30, 30, 40], [40, 30, 30]];
  const gaps = [[0, 10, 10], [10, 0, 10], [10, 10, 0], target];
  for (let fail = 0; fail < 4; fail++) for (let ticket = 0; ticket < 2; ticket++) {
    const run = block(fail, ticket);
    assert.equal(run.word, "ABC");
    assert.deepEqual(run.rows.map((r) => r.prefix), ["", "A", "AB", "ABC"]);
    assert.deepEqual(run.rows.map((r) => r.p), p);
    assert.equal(run.n, fail);
    assert.deepEqual(run.weights, gaps[fail]);
    assert.equal(run.output, results[fail][ticket]);
    assert.equal(run.checks, Math.min(fail + 1, 3));
    for (const [i, r] of run.rows.slice(0, 3).entries()) {
      assert.equal(r.i, i);
      close(r.p[i] / r.q[i], 2 / 3);
      assert.equal(r.check, fail === i ? 0.75 : 0.25);
    }
    const end = 5 + run.checks;
    for (const zh of [true, false]) {
      const done = frame("block", [end, fail, ticket], zh);
      const prefix = run.word.slice(0, fail) || "∅";
      const token = results[fail][ticket].at(-1);
      const annotation = fail === 3
        ? (zh ? "在 ABC 后加抽 " + token : "Add " + token + " after ABC")
        : (zh ? "按前缀 " + prefix + " 的缺口，补 " + token + " 换掉 " + run.word[fail]
          : "Use the gaps for " + prefix + " to replace " + run.word[fail] + " with " + token);
      assert.ok(done.html.includes(annotation));
      assert.ok(done.status.includes(annotation));
    }
    for (let step = 1; step <= end; step++) {
      const { html, status } = frame("block", [step, fail, ticket], false);
      const reported = step === end ? run.output : "ABC".slice(0, Math.min(fail, Math.max(step - 4, 0)));
      assert.ok(status.endsWith("Emitted · " + (reported || "∅")));
      const skipped = fail < 3 && step >= fail + 5 ? 3 - fail : 0;
      assert.equal((html.match(/>Void</g) || []).length, skipped);
      const sizes = [...html.matchAll(/width:([\d.]+)%/g)].map((m) => Number(m[1]));
      close(sum(sizes), 100);
      assert.ok(Math.min(...sizes) >= 19.99);
      const marker = html.match(/left:([\d.]+)%/);
      if (step !== 4) {
        assert.ok(marker);
        const pointer = step === end ? run.tail : step < 4 ? run.rows[step - 1].u : run.rows[step - 5].check;
        close(Number(marker[1]), pointer * 100);
      } else assert.equal(marker, null);
    }
  }
  assert.equal(dist("AC").p[2], 30);
  assert.equal(dist("AB").p[2], 40);
  assert.equal(drawIndex([0, 1, 1], 0), 1);
  assert.equal(drawIndex([0, 1, 1], 0.5), 2);
  assert.equal(drawIndex([1, 0, 1], 0.5), 2);
});

test("including rounds cut short gives exactly the target probability for each of 27 prefixes", () => {
  const joint = new Map(), lengths = Array(5).fill(0);
  function extend(prefix, left, weight, first) {
    if (prefix.length === 3 && !first) {
      joint.set(prefix, (joint.get(prefix) || 0) + weight);
      return;
    }
    const { p, q } = dist(prefix);
    const { kept, extra } = allocate(p, q);
    for (let i = 0; i < 3; i++) {
      const text = prefix + "ABC"[i];
      if (left) extend(text, left - 1, weight * kept[i] / 100, first);
      const end = weight * (left ? extra[i] : p[i]) / 100;
      if (end > 0) {
        if (first) lengths[text.length] += end;
        extend(text.slice(0, 3), 3, end, false);
      }
    }
  }
  extend("", 3, 1, true);
  assert.equal(joint.size, 27);
  for (const [text, w] of joint) {
    let expected = 1;
    for (let i = 0; i < 3; i++) {
      const next = i === 0 ? "A" : "BCA"["ABC".indexOf(text[i - 1])];
      expected *= text[i] === next ? 0.4 : 0.3;
    }
    close(w, expected);
  }
  close(joint.get("ACC"), 9 / 250);
  close(joint.get("ABC"), 8 / 125);
  [0, 0.2, 0.16, 0.128, 0.512].forEach((v, i) => close(lengths[i], v));
});

test("enumerate every pass/fail string to check the mean, both clocks and speed across the control grid", () => {
  for (let k = 0; k <= 5; k++) for (const [a, rate] of [0.4, 0.8, 1].entries()) {
    const probs = Array(k + 1).fill(0);
    for (let bits = 0; bits < 2 ** k; bits++) {
      let w = 1, n = 0;
      for (let j = 0; j < k; j++) {
        const pass = (bits >> j) & 1;
        w *= pass ? rate : 1 - rate;
        if (pass && n === j) n++;
      }
      probs[n] += w;
    }
    const mean = sum(probs.map((v, i) => (i + 1) * v));
    for (const [c, price] of [0, 0.2, 0.5].entries()) for (let v = 0; v < 2; v++) {
      const r = cost(k, rate, price, v / 5);
      const t = 1 + k * (price + v / 5);
      close(r.time, t);
      close(r.mean, mean);
      close(r.speed, mean / t);
      const { html } = frame("cost", [k, a, c, v], true);
      const bars = [...html.matchAll(/height:([\d.]+)%/g)].map((m) => Number(m[1]) / 100);
      assert.equal(bars.length, 6);
      bars.forEach((h, i) => close(h, sum(probs.slice(i))));
      const clocks = [...html.matchAll(/width:([\d.]+)%/g)].map((m) => Number(m[1]) * 0.06);
      assert.equal(clocks.length, 3);
      close(clocks[0], mean);
      close(clocks[1], price * k);
      close(clocks[2], 1 + v / 5 * k);
      assert.ok(clocks[1] + clocks[2] <= 6);
    }
  }
  close(cost(2, 0.8, 0, 0).speed, 2.44);
  close(cost(5, 0.8, 0, 0).speed, 3.68928);
  close(cost(3, 0.8, 0.2, 0).speed, 1.845);
  assert.ok(cost(4, 0.8, 0.2, 0).speed > cost(5, 0.8, 0.2, 0).speed);
  close(cost(5, 0.8, 0.5, 0.2).speed, 3.68928 / 4.5);
  close(cost(3, 0.4, 0.5, 0).speed, 1.624 / 2.5);
});

test("the displayed best length includes ties and compares marginal gains with the previous speed", () => {
  for (const [a, alpha] of [0.4, 0.8, 1].entries()) {
    for (const [c, price] of [0, 0.2, 0.5].entries()) for (const v of [0, 1]) {
      const h = price + v / 5;
      // A new token adds alpha^k expected output. The same extra time at the
      // old speed would have delivered h times that speed.
      let best = [0], mean = 1, top = 1;
      for (let k = 1; k <= 5; k++) {
        const margin = alpha ** k - h * mean / (1 + (k - 1) * h);
        mean += alpha ** k;
        const speed = mean / (1 + k * h);
        if (speed > top + 1e-10) {
          best = [k];
          top = speed;
        } else if (Math.abs(speed - top) < 1e-10) best.push(k);
        const label = margin > 1e-10 ? "Faster" : margin < -1e-10 ? "Slower" : "Tie";
        const { status } = frame("cost", [k, a, c, v], false);
        assert.ok(status.includes(label + " vs k = " + (k - 1)));
      }
      assert.equal(top > 1 + 1e-10, alpha > h);
      for (const zh of [false, true]) for (let k = 0; k <= 5; k++) {
        const { status, html } = frame("cost", [k, a, c, v], zh);
        const suffix = "k = " + best.join(zh ? "、" : ", ");
        assert.ok(status.endsWith(suffix));
        assert.ok(html.endsWith(suffix + "</div>"));
      }
    }
  }
  const tied = frame("cost", [1, 0, 1, 1], false);
  assert.ok(tied.status.includes("Tied for best · k = 0, 1"));
  assert.ok(tied.status.includes("1.4 ÷ 1.4 ≈ 1.00×"));
  const next = frame("cost", [2, 0, 1, 1], true);
  assert.ok(next.status.includes("并列最快 · k = 0、1"));
  assert.ok(next.status.includes("1.56 ÷ 1.8 ≈ 0.87×"));
});

test("lessons agree on notation, figures, question order, executable example and references", () => {
  const pages = ["zh", "en"].map((lang) => readFileSync(file("TOPICS", "speculative." + lang + ".md"), "utf8"));
  for (const page of pages) {
    assert.deepEqual([...page.matchAll(/^## .*? \{ #(\w+) \}/gm)].map((m) => m[1]), ["intuition", "derive", "research"]);
    assert.deepEqual([...page.matchAll(/<div data-speculative="(\w+)">[^<]+<\/div>/g)].map((m) => m[1]), kinds);
    const quiz = page.match(/<div class="ai-quiz"[\s\S]*?<\/div>/g);
    assert.equal(quiz.length, 3);
    for (const q of quiz) {
      assert.equal((q.match(/data-correct="true"/g) || []).length, 1);
      assert.equal((q.match(/data-why="[^"]+"/g) || []).length, 3);
      assert.match(q, /<output aria-live="polite"><\/output>/);
    }
    assert.equal((page.match(/\x60{3}python/g) || []).length, 1);
    assert.match(page, /leviathan23a\.pdf#page=3/);
    assert.match(page, /generation\/utils\.py#L4025-L4074/);
    assert.match(page, /2406\.16858#page=8/);
  }
  for (const re of [/^#+ /gm, /\x60{3}python[\s\S]*?\x60{3}/g, /\${1,2}[^$]+\${1,2}/g,
    /\]\([^)]+\)/g, /data-correct="true" data-why|type="button" data-why/g]) {
    assert.deepEqual(pages[0].match(re), pages[1].match(re));
  }
  const css = readFileSync(file("stylesheets", "speculative.css"), "utf8");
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
  root.dataset.speculative = kind;
  root.isConnected = true;
  root.classList = {
    toggle(k, yes) {
      if (yes) classes.add(k);
      else classes.delete(k);
    },
  };
  root.querySelector = q;
  document.documentElement = { lang };
  document.querySelectorAll = (key) => (key === "[data-speculative]" ? [root] : []);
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
  const btn = (key) => q('[data-spd="' + key + '"]');
  return {
    adapter,
    root,
    document,
    media,
    btn,
    q,
    click(key) {
      assert.ok(root.innerHTML.includes('data-spd="' + key + '"'));
      btn(key).onclick();
    },
    visible(on) {
      visibility([{ isIntersecting: on }]);
    },
    running() {
      assert.equal(Boolean(task), classes.has("spd-running"));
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
      return q(".spd-scene").innerHTML;
    },
  };
}

test("all 214 states in each language round-trip through EasyScenes and restore a paused, interactive player", () => {
  for (const lang of ["zh-CN", "en"]) {
    let count = 0;
    for (const kind of kinds) {
      const p = player(kind, { lang });
      p.visible(true);
      const api = p.adapter;
      const read = () => Array.from(api.read());
      assert.deepEqual(read(), initial(kind));
      for (const bad of [[], [1], [1, 0.5, 0], [1, -1, 0], [1, 0, 0, 3], [1, 0, 0, 0, 0]]) {
        assert.equal(api.valid(bad), false);
      }
      for (let a = 0; a <= 4; a++) for (let b = 0; b <= 3; b++) {
        for (let c = 0; c <= (kind === "cost" ? 2 : 0); c++) {
          for (let tick = -1; tick <= 9; tick++) {
            const values = kind === "cost" ? [tick, a, b, c] : [tick, a, b];
            const upper = kind === "cost" ? 5 : kind === "mass" ? 4 : [6, 7, 8, 8][a];
            const expected = tick >= (kind === "cost" ? 0 : 1) && tick <= upper &&
              (kind === "cost" ? a < 3 && b < 3 && c < 2 : kind === "mass" ? a < 4 && b < 3 : a < 4 && b < 2);
            const before = read();
            assert.equal(api.valid(values), expected);
            assert.equal(valid(kind, values), expected);
            assert.deepEqual(read(), before);
            if (!expected) continue;
            count++;
            assert.equal(last(kind, values), upper);
            api.restore(values);
            assert.deepEqual(read(), values);
            assert.equal(p.btn("play").dataset.playing, "false");
            assert.equal(p.running(), false);
            assert.equal(+p.q("input").max, upper);
            assert.equal(+p.q("input").value, tick);
            for (const [i, v] of values.slice(1).entries()) assert.equal(p.btn(i + "-" + v).attrs["aria-pressed"], "true");
            const view = frame(kind, values, lang === "zh-CN");
            assert.equal(p.scene(), view.html);
            assert.ok(p.q("[role=status]").textContent.endsWith(view.status));
            assert.doesNotMatch(view.html + view.status, /NaN|Infinity|undefined|null/);
            assert.equal(/[\u4e00-\u9fff]/.test(view.status), lang === "zh-CN");
            p.scrub(upper);
            assert.equal(read()[0], upper);
            p.click("play");
            assert.equal(read()[0], initial(kind)[0]);
            assert.ok(p.running());
            p.tick();
            assert.equal(read()[0], initial(kind)[0] + 1);
          }
        }
      }
    }
    assert.equal(count, 214);
  }
});

test("autoplay follows visibility, motion preferences, pauses, keyboard focus and reset", () => {
  for (const kind of kinds) {
    const p = player(kind);
    assert.equal(p.running(), false);
    assert.equal((p.root.innerHTML.match(/data-spd="play"/g) || []).length, 1);
    const play = p.btn("play");
    assert.equal(play.dataset.playing, "true");
    const start = initial(kind)[0];
    p.visible(true);
    assert.ok(p.running());
    for (let i = start; i <= last(kind, initial(kind)); i++) {
      assert.equal(+p.q("input").value, i);
      p.tick();
    }
    assert.equal(+p.q("input").value, start);
    p.visible(false);
    assert.equal(p.running(), false);
    p.visible(true);
    p.document.hidden = true;
    p.document.events.visibilitychange();
    assert.equal(p.running(), false);
    p.document.hidden = false;
    p.document.events.visibilitychange();
    assert.ok(p.running());
    p.media.matches = true;
    p.media.events.change();
    assert.equal(p.running(), false);
    p.click("play");
    p.tick();
    p.root.events.focusin({ target: p.q("input") });
    assert.equal(play.dataset.playing, "false");
    p.click("back");
    p.click("back");
    assert.equal(+p.q("input").value, start);
    assert.equal(p.btn("back").attrs["aria-disabled"], "true");
    p.click("next");
    assert.equal(+p.q("input").value, start + 1);
    p.click("play");
    p.q("input").onpointerdown();
    assert.equal(p.running(), false);
    p.click("reset");
    assert.deepEqual(Array.from(p.adapter.read()), initial(kind));
    assert.equal(play.dataset.playing, "false");
    for (const pref of [{ paused: true }, { reduced: true }]) {
      const off = player(kind, pref);
      off.visible(true);
      assert.equal(off.running(), false);
      off.click("play");
      off.tick();
      assert.ok(off.running());
      off.click("play");
      assert.equal(off.running(), false);
    }
    p.click("play");
    p.root.isConnected = false;
    p.tick();
    assert.equal(p.document.events.visibilitychange, undefined);
    assert.equal(p.media.events.change, undefined);
  }
});

test("parameter buttons keep a comparison on the relevant frame, even when the first failure moves", () => {
  const a = player("mass"), b = player("block"), c = player("cost");
  a.scrub(4);
  a.click("1-1");
  assert.match(a.scene(), /48% ×/);
  a.click("1-2");
  assert.match(a.scene(), /76% ×/);
  a.click("1-0");
  a.click("0-1");
  assert.match(a.scene(), /0 ∶ 0 ∶ 2/);
  a.click("0-3");
  assert.match(a.scene(), /No rejection/);
  b.scrub(7);
  assert.match(b.scene(), /Emitted · AC/);
  b.click("1-0");
  assert.match(b.scene(), /Emitted · AA/);
  b.click("0-3");
  assert.match(b.scene(), /Emitted · ABCA/);
  assert.equal(+b.q("input").value, 8);
  b.click("0-0");
  assert.match(b.scene(), /Emitted · B/);
  assert.equal(+b.q("input").value, 6);
  c.scrub(3);
  assert.match(c.scene(), /2\.952 ÷ 1\.6 ≈ 1\.85×/);
  c.scrub(5);
  c.click("1-2");
  c.click("2-1");
  assert.match(c.scene(), /Slower · 0\.82×/);
  c.click("0-0");
  c.click("2-0");
  c.scrub(3);
  assert.match(c.scene(), /1\.624 ÷ 2\.5 ≈ 0\.65×/);
});
