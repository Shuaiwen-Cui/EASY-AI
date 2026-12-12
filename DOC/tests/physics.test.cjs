"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { initial, oscillator, trajectory, training, disturbance, probe, angle, render, layout, mount } =
  require("../docs/javascripts/physics.js");
const PI = Math.PI,
  kinds = ["spring", "fit", "grid"],
  langs = [(cn) => cn, (_cn, en) => en];
const time = (k) => (PI * k) / 64;
function close(x, y, tol = 1e-10) {
  assert.ok(Math.abs(x - y) <= tol, x + " vs " + y);
}
function slope(fn, t, h = 1e-5) {
  return (fn(t + h) - fn(t - h)) / (2 * h);
}
function acceleration(fn, t, h = 1e-4) {
  return (fn(t + h) - 2 * fn(t) + fn(t - h)) / h ** 2;
}
function* settings(kind, exhaustive = false) {
  if (kind === "spring") {
    for (const launch of [0, 0.5])
      for (let model = 0; model < 4; model++) {
        for (let tick = 0; tick <= 128; tick += exhaustive ? 1 : 8) yield { model, tick, launch };
      }
  } else if (kind === "fit") {
    for (const measurement of [0, 1, 2])
      for (const penalty of [0, 1, 2])
        for (const law of [0, 1]) {
          for (let tick = 0; tick <= 12; tick++) yield { tick, measurement, law, penalty };
        }
  } else {
    for (const mesh of [0, 1, 2, 3])
      for (const freq of [0, 1])
        for (const amp of [0, 1, 2]) {
          for (let tick = 0; tick <= 64; tick += exhaustive ? 1 : 8) yield { tick, mesh, freq, amp };
        }
  }
}
test("position derivatives distinguish the wrong launch, zero solution and wrong frequency", () => {
  for (const { model, tick, launch } of settings("spring", true)) {
    const t = time(tick),
      state = oscillator(t, model, launch);
    const pos = (s) => oscillator(s, model).u;
    close(state.v, slope(pos, t), 2e-9);
    close(state.acc, acceleration(pos, t), 2e-6);
    close(state.expected, -state.u);
    close(state.acc - state.expected, state.r);
    if (model !== 3) close(state.r, 0);
    else close(state.r, -3 * Math.cos(2 * t));
    if (model === 1) close(state.error, (0.5 - launch) * Math.sin(t));
    close(
      state.vx,
      slope((z) => oscillator(z, model, launch).x, t),
      2e-9
    );
    if (model === 0) close(state.error, -launch * Math.sin(t));
  }
  const initialPairs = [0, 1, 2, 3].map((i) => {
    const { u, v } = oscillator(0, i);
    return [u, v || 0];
  });
  assert.deepEqual(initialPairs, [
    [1, 0],
    [1, 0.5],
    [0, 0],
    [1, 0],
  ]);
  close(oscillator(PI / 2, 1).error, 0.5);
  close(oscillator(PI / 2, 0, 0.5).error, -0.5);
  close(oscillator(PI / 4, 3).r, 0);
  close(oscillator(0, 3).r, -3);
  assert.equal(angle(0), "0");
  assert.equal(angle(1), "π/64");
  assert.equal(angle(96), "3π/2");
  assert.equal(angle(128), "2π");
});
test("actual gradient descent matches the full squared errors, the analytic minimizer and hidden checks", () => {
  for (const state of settings("fit", true)) {
    const f = training(state);
    const y = [0.2, 0, -0.2][state.measurement],
      b = 0.4 * state.law,
      lambda = [0, 1, 3][state.penalty];
    const oracle = (a) => {
      const datum = trajectory(PI / 2, a).u - y;
      let total = 0;
      for (const t of [0, PI / 4, PI / 2]) {
        const { u, acc } = trajectory(t, a);
        total += (u + acc - b) ** 2;
      }
      return (datum ** 2 + (lambda * total) / 3) / 2;
    };
    close(f.loss(0.123), oracle(0.123));
    close(f.lambda, lambda);
    close(f.b, b);
    close(f.y, y);
    close(slope(oracle, f.best), 0);
    assert.equal(f.path.length, state.tick + 1);
    const rate = 1 - (1 + lambda) / 4;
    for (const [k, p] of f.path.entries()) {
      close(p.a, f.best + (0.4 - f.best) * rate ** k);
      close(p.L, oracle(p.a));
      close(p.grad, slope(oracle, p.a), 1e-9);
      close(p.next, p.a - 0.25 * p.grad);
      if (k > 0) assert.ok(p.L <= f.path[k - 1].L + 1e-13);
    }
    const model = (t) => trajectory(t, f.a).u;
    close(model(0), 1);
    close(slope(model, 0), 0);
    close(f.error, model(PI) - Math.cos(PI));
    close(f.error, 2 * f.a);
    close(f.dv, 1 + slope(model, PI / 2), 1e-9);
    close(f.dv, f.a);
    close(acceleration(model, PI) + model(PI) - b, f.physics, 2e-6);
  }
  const start = initial("fit");
  close(training({ ...start, tick: 1 }).a, 0.25);
  close(training({ ...start, tick: 2 }).a, 0.175);
  const good = training({ ...start, tick: 1, penalty: 2 });
  close(good.error, 0.1);
  close(good.best, 0.05);
  const wrong = training({ ...start, law: 1, tick: 1, penalty: 2 });
  close(wrong.error, 0.7);
  close(wrong.physics, -0.05);
  close(training({ ...start, measurement: 2, law: 1 }).best, 0.1);
});
test("zero MSE on the grid can coexist with position, velocity and acceleration errors off the grid", () => {
  const s = initial("grid");
  const first = probe(s);
  close(first.peak, 0);
  close(first.mse, 0);
  close(first.dx, 0.2);
  close(first.dv, 0);
  close(first.r, -3);
  assert.equal(first.sampled, false);
  const moving = probe({ ...s, tick: 8 });
  close(moving.dx, 0.05);
  close(moving.dv, 0.4);
  close(moving.r, 1.65);
  const five = probe({ ...s, mesh: 1 });
  close(five.mse, 3.6);
  assert.equal(five.sampled, true);
  const fast = { ...s, mesh: 1, freq: 1, tick: 8 };
  close(probe(fast).peak, 0);
  close(probe(fast).r, -12.6);
  close(probe({ ...fast, amp: 1 }).r, -3.15);
  const extra = probe({ ...fast, mesh: 2 });
  close(extra.mse, 26.46);
  close(extra.peak, 12.6);
  assert.equal(extra.sampled, true);
  close(probe({ ...fast, mesh: 3 }).mse, 70.56);
});
test("probe and sample summaries follow independent derivatives at every available time", () => {
  for (const state of settings("grid", true)) {
    const { mesh, tick } = state;
    const s = probe(state),
      t = time(tick);
    const { m, A } = s;
    const pos = (z) => Math.cos(z) + A * Math.sin(m * z) ** 4;
    const residual = (z) => acceleration(pos, z) + pos(z);
    close(s.u, pos(t));
    close(s.v, slope(pos, t), 1e-8);
    close(s.dv, slope(pos, t) + Math.sin(t), 1e-8);
    close(s.r, residual(t), 2e-5);
    close(s.r, s.da + s.dx);
    const count = [3, 5, 6, 9][mesh];
    assert.equal(s.samples.length, count);
    assert.equal(
      s.sampled,
      s.samples.some((a) => a.k === tick)
    );
    assert.equal(s.samples[0].k, 0);
    assert.equal(s.samples.at(-1).k, 64);
    const residuals = s.samples.map((a) => residual(time(a.k)));
    close(s.peak, Math.max(...residuals.map(Math.abs)), 2e-5);
    close(s.mse, residuals.reduce((sum, a) => sum + a * a, 0) / count, 1e-4);
    if (state.freq === 1 && mesh === 1 && s.sampled) {
      close(s.dx, 0);
      close(s.dv, 0);
      close(s.r, 0);
      close(
        slope((z) => disturbance(z, m, A).r, t),
        0,
        1e-7
      );
    }
  }
});
// Integrate the Duhamel formula independently of the trajectory.
test("a bound requires the true residual over the interval and both launch errors", () => {
  const n = 1024;
  for (const t of [PI / 8, PI / 4, PI / 2, (3 * PI) / 4, PI])
    for (const m of [2, 4]) {
      let integral = 0,
        peak = 0;
      for (let j = 0; j <= n; j++) {
        const s = (t * j) / n;
        const r = disturbance(s, m, 0.2).r;
        const weight = j === 0 || j === n ? 1 : j % 2 ? 4 : 2;
        integral += weight * Math.sin(t - s) * r;
        peak = Math.max(peak, Math.abs(r));
      }
      const error = disturbance(t, m, 0.2).dx;
      close((integral * t) / (3 * n), error, 1e-8);
      assert.ok(Math.abs(error) <= t * peak + 1e-10);
    }
});

function boxes(html) {
  return [
    ...html.matchAll(
      /<svg class="phy-svg [^"]*" viewBox="0 0 276 (\d+)" role="img" aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g
    ),
  ];
}
function checkSvg([, H, name, svg]) {
  const inside = (x, y) => assert.ok(x >= 0 && x <= 276 && y >= 0 && y <= +H, [x, y, H].join(" "));
  for (const [, x, y, X, Y] of svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    inside(+x, +y);
    inside(+X, +Y);
  }
  for (const [, x, y, r] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)) {
    inside(x - r, y - r);
    inside(+x + +r, +y + +r);
  }
  for (const [, x, y, w, h] of svg.matchAll(
    /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g
  )) {
    inside(+x, +y);
    inside(+x + +w, +y + +h);
    assert.ok(+w > 0 && +h > 0);
  }
  for (const [, points] of svg.matchAll(/<polyline points="([^"]+)"/g)) {
    for (const pair of points.split(" ")) inside(...pair.split(",").map(Number));
  }
  const labels = [];
  for (const [, x, y, anchor, label] of svg.matchAll(
    /<text x="([^"]+)" y="([^"]+)" fill="[^"]+" text-anchor="([^"]+)">([^<]+)<\/text>/g
  )) {
    const width = [...label].reduce((w, c) => w + (/[.\/]/.test(c) ? 4.5 : c === "−" ? 10.3 : 7.9), 0);
    const l = +x - width * (anchor === "middle" ? 0.5 : 1),
      r = l + width;
    inside(l, y - 11);
    inside(r, +y + 3.5);
    for (const box of labels)
      if (Math.abs(box.y - y) < 15) assert.ok(box.l > r || box.r < l, box.label + " and " + label);
    labels.push({ l, r, y, label });
  }
  assert.ok(labels.length > 2 && name.length);
}
test("both languages keep the SVG and labels in bounds on the shared mobile viewBox", () => {
  for (const kind of kinds)
    for (const t of langs) {
      const html = layout(kind, t);
      assert.equal(html.match(/data-phy-action="play"/g).length, 1);
      assert.match(html, /role="status" aria-live="polite"/);
      assert.match(html, /type="range"[^>]+aria-label=/);
      for (const state of settings(kind)) {
        const v = render(kind, state, t);
        assert.ok(v.spoken.length && v.art.length && v.note.length);
        assert.doesNotMatch(v.art + v.spoken + v.note, /NaN|undefined|Infinity|null/);
        const svgs = boxes(v.art);
        assert.equal(svgs.length, 2);
        svgs.forEach(checkSvg);
      }
    }
});
test("the cart and time-plot cursors actually encode the predicted values", () => {
  for (const s of settings("spring", true)) {
    const { x, u, vx } = oscillator(time(s.tick), s.model, s.launch);
    const [rail, chart] = boxes(render("spring", s, langs[1]).art);
    const blocks = [...rail[3].matchAll(/<rect x="([^"]+)" y="([^"]+)" width="28"/g)];
    assert.equal(blocks.length, 2);
    const arrows = [
      ...rail[3].matchAll(
        /<line x1="([^"]+)" y1="(10|63)" x2="([^"]+)" y2="\2" stroke="[^"]+" stroke-width="2"/g
      ),
    ];
    for (const [j, velocity] of [vx, oscillator(time(s.tick), s.model).v].entries()) {
      const arrow = arrows.find((m) => +m[2] === (j ? 63 : 10));
      if (Math.abs(velocity) < 1e-9) assert.equal(arrow, undefined);
      else close(arrow[3] - arrow[1], 22 * velocity, 0.0011);
    }
    const cursors = [...chart[3].matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)];
    assert.equal(cursors.length, 2);
    for (const [j, v] of [x, u].entries()) {
      close(+blocks[j][1] + 14, 151 + 68 * v, 0.0006);
      close(+cursors[j][1], 32 + (221 * s.tick) / 128, 0.0006);
      close(+cursors[j][2], 63 - 42 * v, 0.0006);
    }
  }
});
test("a single probe cursor shares the clock on both plots while the sampled points stay fixed", () => {
  for (const state of settings("grid")) {
    const z = probe(state),
      [upper, lower] = boxes(render("grid", state, langs[0]).art);
    for (const [i, chart] of [upper, lower].entries()) {
      const dots = [...chart[3].matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)];
      assert.equal(dots.length, z.samples.length + 1);
      const Y = (p) => (i ? 65 - (48 * p.r) / (0.2 * (4 * z.m * z.m - 1)) : 113 - (96 * p.dx) / 0.2);
      [...z.samples, { ...z, k: state.tick }].forEach((p, j) => {
        close(+dots[j][1], 50 + (205 * p.k) / 64, 0.0006);
        close(+dots[j][2], Y(p), 0.0006);
      });
    }
  }
});

test("autoplay obeys user settings, visibility, manual controls and teardown", () => {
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
      for (const [reduced, paused, autoplay] of [
        [false, false, "true"],
        [true, false, "true"],
        [false, true, "true"],
        [false, false, "false"],
      ]) {
        const media = Object.assign(new EventTarget(), { matches: reduced });
        const doc = Object.assign(new EventTarget(), { documentElement: { lang: "en" }, hidden: false });
        let visible,
          step = null;
        Object.assign(globalThis, {
          document: doc,
          EasyMotion: { paused },
          matchMedia: () => media,
          IntersectionObserver: class {
            constructor(fn) {
              visible = (v) => fn([{ isIntersecting: v }]);
            }
            observe() {}
            disconnect() {
              visible = null;
            }
          },
          setInterval(fn) {
            assert.equal(step, null);
            step = fn;
            return 1;
          },
          clearInterval() {
            step = null;
          },
        });
        function element(dataset = {}) {
          return {
            dataset,
            setAttribute(k, v) {
              this[k] = v;
            },
            click() {
              this.onclick();
            },
          };
        }
        const parts = new Map(),
          options = [
            ...layout(kind, langs[1]).matchAll(/data-phy-key="([^"]+)" data-phy-value="([^"]+)"/g),
          ].map(([, phyKey, phyValue]) => element({ phyKey, phyValue }));
        const root = Object.assign(new EventTarget(), {
          dataset: { physics: kind, autoplay },
          querySelector(q) {
            if (!parts.has(q)) parts.set(q, element());
            return parts.get(q);
          },
          querySelectorAll() {
            return options;
          },
        });
        const cleanup = mount(root),
          action = (n) => parts.get('[data-phy-action="' + n + '"]'),
          play = action("play");
        const art = () => parts.get(".phy-art").innerHTML,
          first = art(),
          input = parts.get("input");
        const auto = !reduced && !paused && autoplay !== "false";
        assert.equal(play.dataset.playing, String(auto));
        assert.equal(step, null);
        visible(true);
        if (!auto) {
          assert.equal(step, null);
          play.click();
        }
        assert.equal(typeof step, "function");
        step();
        assert.notEqual(art(), first);
        visible(false);
        assert.equal(step, null);
        visible(true);
        assert.equal(typeof step, "function");
        doc.hidden = true;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(step, null);
        doc.hidden = false;
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(typeof step, "function");
        action("reset").click();
        assert.equal(art(), first);
        assert.equal(step, null);
        assert.equal(play.dataset.playing, "false");
        action("next").click();
        assert.notEqual(art(), first);
        action("prev").click();
        assert.equal(art(), first);
        play.click();
        input.onpointerdown();
        assert.equal(step, null);
        input.value = "3";
        input.oninput();
        assert.ok(input["aria-valuetext"].length);
        assert.ok(parts.get(".phy-live").textContent.length);
        if (kind !== "fit") {
          const plot = { getBoundingClientRect: () => ({ left: 12, width: 243 }) };
          const pointer = {
            target: { closest: (query) => (query === "svg.phy-probe" ? plot : null) },
            button: 0,
            pointerId: 7,
            clientX: 12 + (243 * (kind === "spring" ? 32 + 221 / 2 : 50 + 205 / 2)) / 276,
          };
          const surface = parts.get(".phy-art");
          surface.setPointerCapture = (id) => assert.equal(id, 7);
          play.click();
          surface.onpointerdown(pointer);
          assert.equal(step, null);
          assert.equal(+input.value, kind === "spring" ? 64 : 32);
          surface.onpointermove({ ...pointer, clientX: 0 });
          assert.equal(+input.value, 0);
          surface.onpointerup(pointer);
          surface.onpointermove(pointer);
          assert.equal(+input.value, 0);
        }
        play.click();
        options.at(-1).click();
        assert.equal(step, null);
        assert.equal(action("next")["aria-disabled"], "true");
        assert.equal(options.at(-1)["aria-pressed"], "true");
        action("next").click();
        assert.equal(options.at(-1)["aria-pressed"], "true");
        play.click();
        step();
        assert.equal(+input.value, 0);
        root.dispatchEvent(new Event("focusin"));
        assert.equal(step, null);
        play.click();
        media.dispatchEvent(new Event("change"));
        assert.equal(play.dataset.playing, "false");
        play.click();
        cleanup();
        assert.equal(step, null);
        assert.equal(visible, null);
        doc.dispatchEvent(new Event("visibilitychange"));
        assert.equal(step, null);
      }
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
