"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const source = "../docs/javascripts/selfsupervised.js";

const { kinds, initial, end, statistics, score, views, spread, covariance, render, layout } = require(source);
const languages = [(cn) => cn, (_, en) => en];
function* states(kind) {
  for (let tick = 1; tick <= end[kind]; tick++)
    for (let mode = 0; mode < (kind === "spread" ? 3 : 2); mode++) yield { tick, mode };
}
function close(x, y, tol = 1e-11) {
  assert.ok(Math.abs(x - y) < tol, x + " vs " + y);
}
const p = [-1, -1, 1, 1],
  q = [-1, 1, -1, 1];
const distinct = (A) => new Set(A.map((row) => row.join(","))).size;
const code = (x, y) => x.map((v, i) => [v, y[i]]);

test("VICReg reductions on different branches, with nonzero means", () => {
  const A = code(p, p),
    B = [
      [2, -2],
      [2, -2],
      [2, -2],
      [2, -2],
    ];
  const { I, V, C, loss } = score(A, B);
  // Per pair either (9+1)/2 or (1+9)/2. One branch has no spread.
  close(I, 5);
  close(V, 0.495);
  close(C, 16 / 9);
  close(loss, 125 + 25 * 0.495 + 16 / 9);
  const shifted = statistics([
    [3, 4],
    [3, 2],
    [1, 4],
    [1, 2],
  ]);
  close(shifted.xx, 4 / 3);
  close(shifted.yy, 4 / 3);
  close(shifted.xy, 0);
  assert.deepEqual(shifted.products, [1, -1, -1, 1]);
});
test("identical agreement curves can preserve four identities or erase every distinction", () => {
  for (let tick = 1; tick <= 5; tick++) {
    const keep = views(tick, 0),
      shrink = views(tick, 1),
      b = 1.25 - tick / 4;
    for (const [x, s] of [
      [keep, 1],
      [shrink, b],
    ]) {
      for (let i = 0; i < 4; i++)
        for (const sign of [-1, 1]) {
          const [u, v] = (sign === -1 ? x.A : x.B)[i];
          close(u, p[i] * s);
          close(v, q[i] * s + sign * b);
        }
      close(x.I, [2, 1.125, 0.5, 0.125, 0][tick - 1]);
      close(x.V, Math.max(0, 1 - Math.sqrt((4 * s * s) / 3 + 0.0001)));
      close(x.C, 0);
    }
    assert.equal(distinct(keep.A), 4);
    assert.equal(distinct(shrink.A), tick === 5 ? 1 : 4);
  }
  close(views(5, 1).loss, 24.75);
  close(views(1, 0).loss, 50);
});
test("a strong column cannot offset a silent one, and spreading a copy adds no information", () => {
  for (const { tick, mode } of states("spread")) {
    const { a, A, left, V, I, C } = spread(tick, mode);
    close(a, (tick - 1) / 4);
    const gap = Math.max(0, 1 - Math.sqrt((4 * a * a) / 3 + 0.0001));
    close(I, 0);
    close(left.xx, (4 * a * a) / 3);
    close(left.yy, mode === 2 ? 0 : (4 * a * a) / 3);
    close(V, mode === 2 ? (gap + 0.99) / 2 : gap);
    close(C, mode === 0 ? (32 * a ** 4) / 9 : 0);
    assert.equal(distinct(A), a === 0 ? 1 : mode === 1 ? 4 : 2);
  }
  close(spread(3, 0).V, 0.423, 0.0005);
  for (const t of [5, 6]) close(spread(t, 2).V, 0.495);
});
test("exact collapse has positive cost and zero slope along the copy direction", () => {
  const gap = (a) => {
    const x = p.map((k) => a * k);
    return statistics(code(x, x)).v;
  };
  const h = 1e-6;
  close(gap(0), 0.99);
  assert.ok(gap(h) < gap(0) && gap(-h) < gap(0));
  for (const a of [0, 0.5, -0.5]) {
    close((gap(a + h) - gap(a - h)) / (2 * h), (-4 * a) / (3 * Math.sqrt((4 * a * a) / 3 + 0.0001)), 1e-8);
  }
});
test("both constructions keep the diagonal fixed including at a sign reversal", () => {
  for (const { tick, mode } of states("covariance")) {
    const { A, I, V, C, r, w, left, loss } = covariance(tick, mode);
    assert.equal(r, [1, 0.8, 0.6, 0, -0.6, -0.8, -1][tick - 1]);
    close(r * r + w * w, 1);
    for (let j = 0; j < 4; j++) {
      const x = mode ? (p[j] + q[j]) / Math.SQRT2 : p[j],
        y = mode ? x * x - 1 : q[j];
      close(A[j][0], x);
      close(A[j][1], r * x + w * y);
    }
    close(I, 0);
    close(V, 0);
    close(loss, C);
    close(left.xx, 4 / 3);
    close(left.yy, 4 / 3);
    close(left.xy, (4 * r) / 3);
    close(C, (32 * r * r) / 9);
    assert.equal(distinct(A), mode ? 3 : w ? 4 : 2);
  }
  close(covariance(3, 0).loss, 1.28);
  const { A, loss } = covariance(4, 1);
  close(loss, 0);
  assert.deepEqual(A[1], A[2]);
  // Enumerate deterministic classifiers assigning circle or square to each observed code.
  const ids = A.map((row) => row.join(","));
  const groups = [...new Set(ids)];
  let best = 0;
  for (let mask = 0; mask < 2 ** groups.length; mask++) {
    const correct = ids.filter((id, j) => ((mask >> groups.indexOf(id)) & 1) === Number(p[j] > 0));
    best = Math.max(best, correct.length);
  }
  assert.equal(best, 3);
});
function geometry(art) {
  assert.doesNotMatch(art, /undefined|Infinity|NaN|(?:height|width)="-/);
  assert.match(art, /role="img" aria-label="[^"]+"/);
  const h = +art.match(/viewBox="0 0 272 (\d+)"/)[1];
  const inside = (x, y) => assert.ok(+x >= 0 && +x <= 272 && +y >= 0 && +y <= h, [x, y, h].join());
  for (const [, x, y, X, Y] of art.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(x, y);
    inside(X, Y);
  }
  for (const [, x, y, r] of art.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  const cards = [];
  for (const m of art.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)) {
    const [x, y, w, h] = m.slice(1).map(Number);
    assert(w > 0 && h > 0);
    inside(x, y);
    inside(x + w, y + h);
    cards.push({ x, y, w, h });
  }
  const labels = [];
  for (const [, X, Y, str] of art.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g)) {
    const x = +X,
      y = +Y;
    const len = [...str].reduce(
      (s, c) =>
        s + (/\p{Script=Han}/u.test(c) ? 13.5 : /[ .,(\/)]/.test(c) ? 5.2 : /[AaBCHGRTLxy]/.test(c) ? 10 : 8.6),
      0
    );
    const l = x - len / 2,
      r = x + len / 2;
    inside(l, y - 13);
    inside(r, y + 4);
    for (const prev of labels)
      if (Math.abs(prev.y - y) < 16) assert.ok(prev.r < l || prev.l > r, str + " touches " + prev.str);
    for (const box of cards)
      if (box.x < x && x < box.x + box.w && box.y < y && y < box.y + box.h)
        assert.ok(box.x <= l && r <= box.x + box.w, str + " outside " + box.w);
    labels.push({ x, y, l, r, str });
  }
  return { cards, labels };
}

const show = (x) => String(+x.toFixed(3)).replace("-", "−");
test("two samples force a tradeoff between spread and covariance", () => {
  for (const u of [-2, -1, 0, 1, 2]) {
    for (const v of [-2, -1, 0, 1, 2]) {
      const stats = statistics([[u + 5, v - 3], [5 - u, -3 - v]]);
      close(stats.xy, 2 * u * v);
      assert.ok(stats.v > 0 || stats.c > 0);
    }
  }
});

test("84 bilingual diagrams keep their labels inside the view and display the computed data", () => {
  let count = 0;
  for (const t of languages)
    for (const kind of kinds) {
      const form = layout(kind, t);
      for (const key of ["play", "reset", "prev", "next"])
        assert.equal(form.split('data-ssl-action="' + key + '"').length, 2);
      assert.match(form, /type="range".+aria-label="/);
      assert.match(form, /aria-live="polite"/);
      for (const state of states(kind)) {
        const { tick, mode } = state;
        const { art, note, spoken } = render(kind, state, t),
          { labels } = geometry(art);
        assert(note.length > 10 && spoken.includes(note));
        const at = (x, y) => labels.find((l) => l.x === x && l.y === y)?.str;
        const meters = [...art.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);
        const widths = [...art.matchAll(/style="width:([^"]+)%"/g)].map((m) => +m[1]);
        assert.equal(widths.length, meters.length);
        widths.forEach((w) => assert.ok(w >= 0 && w <= 100));
        const circles = [...art.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((m) =>
          m.slice(1).map(Number)
        );
        if (kind === "views") {
          const { s, A, B, b, I } = views(tick, mode);
          for (let i = 0; i < 4; i++) {
            const y = 43 + 41 * i;
            assert.equal(at(68, y + 4.5), A[i].map(show).join(", "));
            assert.equal(at(204, y + 4.5), B[i].map(show).join(", "));
            assert.ok(circles.some(([x, Y, r]) => x === 136 - 17 * b && y === Y && r === 4));
            assert.ok(circles.some(([x, Y, r]) => x === 136 + 17 * b && y === Y && r === 6));
          }
          assert.deepEqual(meters, [I, 2 * s, 2 * s].map(show));
        } else if (kind === "spread") {
          const { A, V, left } = spread(tick, mode);
          assert.deepEqual(meters, [left.sx, left.sy, V].map(show));
          for (const [j, x] of [80, 207].entries())
            for (const [i, row] of A.entries()) {
              const y = 64 + 32 * i;
              assert.ok(
                art.includes(
                  '<line x1="' + x + '" y1="' + y + '" x2="' + (x + 37 * row[j]) + '" y2="' + y + '"'
                )
              );
            }
        } else {
          const { C, A, left } = covariance(tick, mode);
          assert.deepEqual(meters, [show(C)]);
          const cells = [...art.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
          assert.deepEqual(cells, [...left.products, left.xx, left.xy, left.xy, left.yy].map(show));
          assert.equal(labels.filter((l) => l.str === "×2").length, 4 - distinct(A));
          const squares = [...art.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)"/g)].map((m) => [
            +m[1] + m[3] / 2,
            +m[2] + m[3] / 2,
          ]);
          for (const [x, y] of A)
            assert.ok(
              circles
                .concat(squares)
                .some(([X, Y]) => Math.abs(X - 136 - 51 * x) < 1e-8 && Math.abs(Y - 126 + 51 * y) < 1e-8)
            );
        }
        count++;
      }
    }
  assert.equal(count, 84);
});

// No browser or real timers. Exercise the controller with the bilingual DOM
// selectors it creates and a deterministic viewport and clock.
function player(kind, reduced = false, paused = false, frames = null) {
  const media = Object.assign(new EventTarget(), { matches: reduced });
  const document = Object.assign(new EventTarget(), { documentElement: { lang: "en" }, hidden: false });
  const element = () =>
    Object.assign(new EventTarget(), {
      dataset: {},
      attrs: {},
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
    });
  const nodes = new Map(),
    root = Object.assign(element(), { dataset: { selfsupervised: kind }, isConnected: true });
  root.querySelector = (q) => {
    if (!nodes.has(q)) nodes.set(q, element());
    return nodes.get(q);
  };
  const choices = [];
  root.querySelectorAll = (q) => {
    assert.equal(q, "[data-ssl-key]");
    for (const [, key, value] of root.innerHTML.matchAll(/data-ssl-key="([^"]+)" data-ssl-value="([^"]+)"/g)) {
      const el = element();
      el.dataset = { sslKey: key, sslValue: value };
      choices.push(el);
    }
    return choices;
  };
  const pending = new Map();
  let api,
    counter = 0,
    visible;
  const ctx = {
    module: { exports: {} },
    document,
    matchMedia: () => media,
    EasyMotion: { paused },
    EasyScenes: {
      register(el, methods) {
        assert.equal(el, root);
        assert.equal(api, undefined);
        api = methods;
      },
    },
    setTimeout(fn) {
      pending.set(++counter, fn);
      return counter;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    IntersectionObserver: class {
      constructor(fn) {
        visible = (on) => fn([{ isIntersecting: on }]);
      }
      observe(el) {
        assert.equal(el, root);
      }
      disconnect() {}
    },
  };
  if (frames) {
    ctx.requestAnimationFrame = (f) => {
      frames.set(++counter, f);
      return counter;
    };
    ctx.cancelAnimationFrame = (k) => frames.delete(k);
  }
  runInNewContext(readFileSync(require.resolve(source), "utf8"), ctx);
  const stop = ctx.module.exports.mount(root);
  const q = root.querySelector,
    button = (key) => q('[data-ssl-action="' + key + '"]');
  const step = () => {
    assert.equal(pending.size, 1);
    const [k, cb] = [...pending][0];
    pending.delete(k);
    cb();
  };
  return {
    button,
    q,
    choices,
    pending,
    step,
    visible,
    stop,
    api,
    media,
    document,
    read: () => Array.from(api.read()),
  };
}
test("every bookmark restores controls, stops autoplay and leaves manual navigation usable", () => {
  for (const kind of kinds) {
    const { button, q, choices, pending, visible, stop, api, read } = player(kind);
    visible(true);
    assert.equal(pending.size, 1);
    for (const s of states(kind)) {
      const v = Object.freeze(Object.values(s));
      const old = read(),
        before = q(".ssl-art").innerHTML;
      assert.ok(api.valid(v));
      for (let i = 0; i < v.length; i++) {
        for (const bad of [-1, 999, 0.5]) {
          const invalid = v.slice();
          invalid[i] = bad;
          assert.equal(api.valid(invalid), false);
        }
      }
      assert.equal(api.valid(v.slice(1)), false);
      assert.equal(api.valid([end[kind] + 1, v[1]]), false);
      assert.equal(api.valid([v[0], kind === "spread" ? 3 : 2]), false);
      assert.deepEqual(read(), old);
      assert.equal(q(".ssl-art").innerHTML, before);
      api.restore(v);
      assert.deepEqual(read(), v);
      assert.equal(pending.size, 0);
      assert.equal(button("play").dataset.playing, "false");
      assert.equal(+q("input").value, s.tick);
      assert.equal(q(".ssl-art").innerHTML, render(kind, s, languages[1]).art);
      assert(q(".ssl-live").textContent.includes(q(".ssl-note").textContent));
      for (const el of choices)
        assert.equal(el.attrs["aria-pressed"], String(s[el.dataset.sslKey] === +el.dataset.sslValue));
      button("next").onclick();
      assert.equal(read()[0], Math.min(s.tick + 1, end[kind]));
      q("input").value = "1";
      q("input").oninput();
      assert.equal(read()[0], 1);
    }
    button("reset").onclick();
    assert.deepEqual(read(), Object.values(initial(kind)));
    choices.at(-1).onclick();
    assert.equal(read().at(-1), kind === "spread" ? 2 : 1);
    stop();
  }
});
test("motion preferences, visibility and manual controls never leave an active timer behind", () => {
  for (const kind of kinds)
    for (const [reduced, paused] of [
      [false, false],
      [true, false],
      [false, true],
    ]) {
      const { pending, step, visible, stop, button, document, media, read } = player(kind, reduced, paused);
      const toggle = button("play"),
        click = () => toggle.onclick();
      assert.equal(pending.size, 0);
      visible(true);
      assert.equal(toggle.dataset.playing, String(!reduced && !paused));
      if (paused || reduced) {
        assert.equal(pending.size, 0);
        click();
      }
      step();
      assert.equal(read()[0], 2);
      visible(false);
      assert.equal(pending.size, 0);
      visible(true);
      document.hidden = true;
      document.dispatchEvent(new Event("visibilitychange"));
      assert.equal(pending.size, 0);
      document.hidden = false;
      document.dispatchEvent(new Event("visibilitychange"));
      assert.equal(pending.size, 1);
      for (let i = 1; i < end[kind]; i++) step();
      assert.equal(read()[0], 1);
      media.matches = true;
      media.dispatchEvent(new Event("change"));
      assert.equal(pending.size, 0);
      click();
      button("next").onclick();
      assert.equal(pending.size, 0);
      click();
      stop();
      assert.equal(pending.size, 0);
    }
});
test("in-between frames pause on the destination stop and never leak into a bookmark", () => {
  for (const kind of kinds) {
    const frames = new Map();
    const { step, visible, q, button, read, pending, stop, media } = player(kind, false, false, frames);
    const frame = (time) => {
      assert.equal(frames.size, 1);
      const [id, handler] = [...frames][0];
      frames.delete(id);
      handler(time);
    };
    visible(true);
    const initialArt = q(".ssl-art").innerHTML;
    step();
    frame(0);
    frame(174);
    assert.notEqual(q(".ssl-art").innerHTML, initialArt);
    geometry(q(".ssl-art").innerHTML);
    button("play").onclick();
    assert.equal(frames.size, 0);
    assert.equal(pending.size, 0);
    assert.deepEqual(read(), [2, 0]);
    assert.equal(q(".ssl-art").innerHTML, render(kind, { tick: 2, mode: 0 }, languages[1]).art);
    button("play").onclick();
    step();
    frame(500);
    frame(895);
    assert.equal(frames.size, 0);
    assert.equal(q(".ssl-art").innerHTML, render(kind, { tick: 3, mode: 0 }, languages[1]).art);
    step();
    visible(false);
    assert.equal(frames.size, 0);
    media.matches = true;
    visible(true);
    step();
    assert.equal(frames.size, 0);
    stop();
    assert.equal(pending.size, 0);
  }
});
