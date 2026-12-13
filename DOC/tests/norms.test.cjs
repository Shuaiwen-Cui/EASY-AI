"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { data, eps, normalize, group, comparison, geometry, history, initial, advance, render, layout, mount } = require("../docs/javascripts/norms.js");
const kinds = ["axes", "geometry", "running"];
const langs = [(cn) => cn, (_cn, en) => en];
const close = (x, y, tol = 1e-11) => assert.ok(Math.abs(x - y) <= tol, x + " vs " + y);
function equalList(a, b, tol) {
  assert.equal(a.length, b.length);
  a.forEach((v, i) => close(v, b[i], tol));
}
function check(view) {
  assert.ok(view.art.length && view.note.length && view.spoken.length);
  assert.doesNotMatch(view.art + view.spoken + view.note, /NaN|undefined|Infinity|null/);
}
test("The five statistics pool different entries of the same N×T×C tensor", () => {
  assert.equal(eps, 1e-5);
  assert.deepEqual(data, [
    [1, 3, 3, -1, 5, -1, 7, 1],
    [1, 3, -9, -1, 5, -1, 7, 1],
  ]);
  const feature = [
      [0, 2, 4, 6],
      [1, 3, 5, 7],
    ],
    frame = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ];
  const clip = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ],
    time = [
      [0, 1, 4, 5],
      [2, 3, 6, 7],
    ];
  const groups = [feature, frame, frame, clip, time];
  for (const [batch, x] of data.entries())
    for (const [mode, indexSets] of groups.entries()) {
      for (const inside of indexSets) {
        const m = mode === 2 ? 0 : inside.reduce((sum, i) => sum + x[i], 0) / inside.length;
        const q = inside.reduce((sum, i) => sum + x[i] ** 2, 0) / inside.length - m ** 2;
        for (const cell of inside) {
          const z = group(batch, mode, cell);
          assert.deepEqual(z.inside, inside);
          assert.deepEqual(
            z.values,
            inside.map((i) => x[i])
          );
          close(z.offset, m);
          close(z.q, q);
          close(z.result, (x[cell] - m) / Math.sqrt(q + 1e-5));
          equalList(
            z.squares,
            inside.map((i) => (x[i] - m) ** 2)
          );
          for (const t of langs) {
            const view = render("axes", { batch, mode, cell }, t);
            check(view);
            assert.deepEqual(
              view.cells.map((c) => c.active),
              x.map((_, i) => i === cell)
            );
            assert.deepEqual(
              view.cells.map((c) => c.member),
              x.map((_, i) => inside.includes(i))
            );
            assert.equal((view.art.match(/nrm-focus/g) || []).length, 3);
            assert.ok(
              view.spoken.includes(
                mode === 4 ? "BN(T)" : mode === 3 ? "LN(T,C)" : ["BN", "LN", "RMSNorm"][mode]
              )
            );
          }
        }
      }
    }
  equalList(
    groups.map((_, i) => group(0, i, 0).result),
    [-1.3416, -1, 0.4472, -0.3015, -0.4472],
    0.00005
  );
  equalList(
    groups.map((_, i) => group(1, i, 0).result),
    [0, -1, 0.4472, 0.5488, -0.4472],
    0.00005
  );
  assert.deepEqual(
    groups.map((_, i) => group(0, i, 0).inside.includes(5)),
    [false, false, false, false, true]
  );
});
test("Translation fixes the LN point while the RMSNorm diamond turns", () => {
  const base = geometry(0, 0);
  equalList(base.input, [1, 3]);
  equalList(base.ln.output, geometry(1, 0).ln.output);
  equalList(base.rms.output, [0.4472, 1.3416], 0.00005);
  equalList(geometry(1, 0).rms.output, [0.822, 1.1508], 0.00005);
  const zeroMean = geometry(0, 0, -2);
  equalList(zeroMean.ln.output, zeroMean.rms.output);
  equalList(geometry(5, 0).ln.output, [0, 0]);
  for (const method of ["ln", "rms"]) {
    const f = (t) => geometry(0, 0, t)[method].output[0];
    const h = 0.00001;
    close((f(h) - f(-h)) / (2 * h), method === "ln" ? 0 : (3 + eps) / (5 + eps) ** 1.5, 1e-9);
    equalList(geometry(6, 0)[method].output, [0, 0]);
    equalList(
      geometry(3, 0)[method].output,
      base[method].output.map((v) => -v)
    );
    equalList(normalize([1, 3], method === "ln", 0).output, normalize([2, 6], method === "ln", 0).output);
    assert.ok(Math.abs(geometry(2, 1)[method].output[0]) > Math.abs(geometry(0, 1)[method].output[0]));
  }
  equalList(geometry(7, 0).ln.output, [-0.3015, 0.3015], 0.00005);
  equalList(geometry(7, 0).rms.output, [0.2582, 0.7746], 0.00005);
});
test("The plotted centers, radius and margins agree at every slider step", () => {
  for (let example = 0; example < 8; example++)
    for (const large of [0, 1])
      for (let n = -40; n <= 40; n++) {
        const shift = n / 10;
        const { input, ln, rms, epsilon } = geometry(example, large, shift);
        close(epsilon, large ? 1 : 1e-5);
        equalList(ln.output, geometry(example, large).ln.output);
        close(ln.q, ((input[1] - input[0]) / 2) ** 2);
        close(rms.q, ln.q + ln.mu ** 2);
        for (const { q, output } of [ln, rms])
          close(output[0] ** 2 + output[1] ** 2, (2 * q) / (q + epsilon));
        for (const t of langs) {
          const view = render("geometry", { example, large, shift }, t);
          check(view);
          assert.match(view.art, /role="img" aria-label="[^"]+"/);
          const rings = [...view.art.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)];
          close(+rings[0][3], 58 * Math.SQRT2);
          const [, cx, cy, r] = rings.at(-1);
          assert.equal(+r, 9);
          equalList([(+cx - 112) / 58, (112 - cy) / 58], ln.output);
          const diamonds = [...view.art.matchAll(/<polygon points="([^"]+)"/g)];
          const corners = diamonds.at(-1)[1].split(/[ ,]/).map(Number);
          equalList([(corners[0] - 112) / 58, (112 - corners[3]) / 58], rms.output);
          for (const x of [...corners, cx - r, +cx + +r, cy - r, +cy + +r]) assert.ok(x > 18 && x < 206);
        }
      }
});
test("Training normalizes with n and updates with n−1. Evaluation never updates", () => {
  for (const reverse of [0, 1])
    for (const [rate, a] of [0.5, 1, 0.1, null].entries()) {
      const records = history(reverse, rate);
      const stats = [
        [4, 5],
        [1, 38],
      ];
      assert.deepEqual(
        records.map((f) => f.batch),
        [reverse, 1 - reverse, 0, 1]
      );
      let prior = null;
      for (const [phase, z] of records.entries()) {
        const [mu, v] = stats[z.batch];
        assert.equal(z.train, phase < 2);
        close(z.fresh.mu, mu);
        close(z.fresh.q, v);
        close(z.corrected, (4 * v) / 3);
        const useBatch = phase < 2 || a === null;
        assert.equal(z.useBatch, useBatch);
        if (a === null) assert.equal(z.cache, null);
        else {
          if (phase > 0) assert.deepEqual(z.before, prior);
          const p = [0, 0, 0];
          p[0] = (1 - a) ** Math.min(phase + 1, 2);
          p[1 + reverse] = a * (phase > 0 ? 1 - a : 1);
          if (phase > 0) p[2 - reverse] = a;
          equalList(z.cache.parts, p);
          close(z.cache.mu, p[1] * 4 + p[2]);
          close(z.cache.v, p[0] + (p[1] * 20) / 3 + (p[2] * 152) / 3);
          prior = z.cache;
        }
        const expected = useBatch
          ? (1 - mu) / Math.sqrt(v + eps)
          : (1 - z.cache.mu) / Math.sqrt(z.cache.v + eps);
        close(z.result, expected);
        for (const t of langs) {
          const view = render("running", { phase, rate, reverse }, t);
          check(view);
          assert.equal((view.art.match(/nrm-active/g) || []).length, 1);
          const ribbon = [...view.art.matchAll(/style="width:([^"]+)%"/g)].map((m) => +m[1] / 100);
          equalList(ribbon, z.cache ? z.cache.parts : []);
        }
      }
      if (a === null) assert.notEqual(records[2].result, records[3].result);
      else assert.equal(records[2].result, records[3].result);
    }
  close(history()[0].cache.v, 23 / 6);
  close(history()[2].result, -0.0958, 0.00005);
  close(history(1)[2].result, -0.3101, 0.00005);
  close(history(1, 1)[2].result, -1.1619, 0.00005);
  for (const r of [0, 1]) assert.ok(history(r, 2)[2].result > 0);
  close(normalize([1, 3, 5, 7, 1, -9, 5, 7]).q, 23.75);
});
test("One set of playback controls per figure and reversible discrete steps", () => {
  for (const [i, kind] of kinds.entries()) {
    let s = initial(kind);
    for (const t of langs) {
      const html = layout(kind, t);
      for (const key of ["prev", "next", "play", "reset"])
        assert.equal(html.split('data-action="' + key + '"').length, 2);
      assert.equal(html.includes('type="range"'), kind === "geometry");
    }
    for (let k = 0; k < [10, 8, 4][i]; k++) {
      const old = s;
      s = advance(kind, s, 1);
      assert.deepEqual(advance(kind, s, -1), old);
    }
    assert.deepEqual(s, initial(kind));
  }
});

// Exercise the actual controls without a DOM package. Only mount's button,
// event and timer surface is needed. No wall-clock delays in this test.
test("reduced motion, page policy, visibility, manual stepping and keyboard changes compose", () => {
  const saved = {};
  for (const key of [
    "document",
    "matchMedia",
    "EasyMotion",
    "IntersectionObserver",
    "setInterval",
    "clearInterval",
  ])
    saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  try {
    for (const kind of kinds)
      for (const [reduced, paused] of [
        [false, false],
        [true, false],
        [false, true],
      ]) {
        const media = Object.assign(new EventTarget(), { matches: reduced });
        const doc = Object.assign(new EventTarget(), { documentElement: { lang: "en" }, hidden: false });
        let visibility,
          tick = null;
        Object.assign(globalThis, {
          document: doc,
          EasyMotion: { paused },
          matchMedia: () => media,
          IntersectionObserver: class {
            constructor(fn) {
              visibility = (v) => fn([{ isIntersecting: v }]);
            }
            observe() {}
            disconnect() {
              visibility = null;
            }
          },
          setInterval(fn) {
            assert.equal(tick, null);
            tick = fn;
            return 1;
          },
          clearInterval() {
            tick = null;
          },
        });
        function element(dataset = {}) {
          return {
            dataset,
            style: { setProperty() {} },
            querySelector: () => element(),
            classList: { toggle() {} },
            setAttribute(k, v) {
              this[k] = v;
            },
            focus() {
              this.focused = true;
            },
            click() {
              this.onclick();
            },
          };
        }
        const parts = new Map(),
          cells = Array.from({ length: kind === "axes" ? 8 : 0 }, () => element());
        const options = [...layout(kind, langs[1]).matchAll(/data-key="([^"]+)" data-value="([^"]+)"/g)].map(
          ([, key, value]) => element({ key, value })
        );
        const root = Object.assign(new EventTarget(), {
          dataset: { norms: kind },
          querySelector(q) {
            if (!parts.has(q)) parts.set(q, element());
            return parts.get(q);
          },
          querySelectorAll(q) {
            return q === "[data-cell]" ? cells : options;
          },
        });
        const cleanup = mount(root);
        const action = (name) => parts.get('[data-action="' + name + '"]');
        const play = action("play"),
          art = () => parts.get(".nrm-art").innerHTML;
        const first = art();
        assert.equal(tick, null);
        assert.equal(play.dataset.playing, String(!reduced && !paused));
        visibility(true);
        if (reduced || paused) {
          assert.equal(tick, null);
          play.click(); // explicit opt-in to this figure
        }
        if (kind === "geometry" && !reduced) {
          for (let i = 1; i <= 38; i++) {
            tick();
            if (i === 28) {
              const current = art();
              assert.match(current, /Input \(3, 5\)/);
              visibility(false);
              assert.equal(tick, null);
              visibility(true);
              assert.equal(art(), current);
            }
          }
        } else tick();
        assert.notEqual(art(), first);
        visibility(false);
        assert.equal(tick, null);
        visibility(true);
        assert.equal(typeof tick, "function");
        doc.hidden = true;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(tick, null);
        doc.hidden = false;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(typeof tick, "function");
        action("prev").click();
        assert.equal(tick, null);
        assert.equal(art(), first);
        assert.equal(play.dataset.playing, "false");
        action("next").click();
        assert.notEqual(art(), first);
        action("reset").click();
        assert.equal(art(), first);
        options[1].click();
        assert.equal(options[1]["aria-pressed"], "true");
        play.click();
        if (kind === "axes") {
          cells[0].onkeydown({ key: "ArrowRight", preventDefault() {} });
          assert.equal(cells[1].focused, true);
          assert.equal(cells[1]["aria-pressed"], "true");
        } else if (kind === "geometry") {
          const slider = parts.get(".nrm-shift input");
          slider.value = "-2";
          slider.oninput();
          assert.match(art(), /Input \(3, 5\)/);
          options[0].click();
          assert.equal(+slider.value, 0);
          assert.equal(art(), first);
        } else {
          options[0].click();
          assert.equal(art(), first);
        }
        assert.equal(tick, null);
        assert.ok(parts.get(".nrm-live").textContent.length);
        play.click();
        media.dispatchEvent(new Event("change"));
        assert.equal(play.dataset.playing, "false");
        play.click();
        cleanup();
        assert.equal(tick, null);
        assert.equal(visibility, null);
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(tick, null);
      }
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test("Cube targets and both endpoints share a fixed −2 to +2 output scale", () => {
  for (const batch of [0, 1]) {
    for (let cell = 0; cell < 8; cell++) {
      const tracks = comparison({batch,cell});
      assert.equal(tracks.length, 5);
      tracks.forEach(({pair, left, width, current}, mode) => {
        const expected = [0, 1].map(b => group(b,mode,cell).result);
        equalList(pair, expected);
        close(current / 25 - 2, expected[batch]);
        close(left / 25 - 2, Math.min(...expected));
        close((left + width) / 25 - 2, Math.max(...expected));
        assert.ok(left >= 0 && left + width <= 100);
        if (!group(batch,mode,cell).inside.includes(2)) assert.equal(width,0);
      });
    }
  }
  assert.deepEqual(comparison(initial("axes")).map(d => d.width > 0), [true,false,false,true,false]);
});
