"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const docs = path.resolve(__dirname, "../docs");
const file = (ext, folder) => path.join(docs, folder, "ranking." + ext);
const js = file("js", "javascripts");
const r = require(js);
const read = (name) => fs.readFileSync(name, "utf8");
const close = (a, b, eps = 1e-11) => assert.ok(Math.abs(a - b) < eps, a + " vs " + b);
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const labels = { A: 2, B: 2, C: 1, D: 1, E: 1, F: 3, G: 0 };
const scores = { A: 100, B: 95, C: 90, D: 85, E: 80, F: 70, G: 20 };
const names = Object.keys(labels);
const topic = (id) => "ABCDE".includes(id) ? 1 : id === "F" ? 2 : 3;
const hits = (ids) => [...ids].filter((id) => labels[id] > 0).length;
const value = (id, linear) => linear ? labels[id] : [0, 1, 3, 7][labels[id]];
const discount = (i) => i < 5 ? Math.log(2) / Math.log(i + 2) : 0;
const dcg = (ids, linear) => sum([...ids].map((id, i) => value(id, linear) * discount(i)));
function* lists(ids, head = "") {
  if (head.length === 5) yield head;
  else for (const id of ids)
    if (!head.includes(id)) yield* lists(ids, head + id);
}
const catalog = [...lists(names)];

test("a nested, expanding pool raises the ceiling but can push the favorite from fifth to sixth", () => {
  assert.equal(catalog.length, 2520);
  assert.equal(new Set(catalog).size, 2520);
  assert.deepEqual(r.all, names);
  assert.equal(r.retrieval.join(""), "ABCDGFE");
  for (const id of names) {
    assert.equal(r.books[id].grade, labels[id]);
    assert.equal(r.books[id].score, scores[id]);
    for (const j of names) assert.equal(r.books[id].theme === r.books[j].theme, topic(id) === topic(j));
  }
  const m = [5, 6, 7].map((n) => r.retrieve(n));
  assert.deepEqual(m.map((p) => p.rank), [0, 5, 6]);
  assert.deepEqual(m.map((p) => p.shown.join("")), ["ABCDG", "ABCDF", "ABCDE"]);
  assert.deepEqual(m.map((p) => p.count), [4, 5, 6]);
  assert.deepEqual(m.map((p) => p.actual), [4, 5, 5]);
  assert.deepEqual(m.map((p) => p.ceiling), [4, 5, 5]);
  for (const n of [5, 6, 7]) {
    const model = m[n - 5], oracle = r.retrieve(n, true);
    assert.equal(model.total, 6);
    assert.equal(model.pool.join(""), "ABCDGFE".slice(0, n));
    assert.deepEqual(model.pool, oracle.pool);
    const possible = [...lists(model.pool)];
    const best = Math.max(...possible.map((row) => dcg(row)));
    assert.equal(model.ceiling, Math.max(...possible.map(hits)));
    assert.ok(model.shown.every((id) => model.pool.includes(id)));
    assert.equal(oracle.shown.join(""), n === 5 ? "ABCDG" : "FABCD");
    close(dcg(oracle.shown), best);
    const withinPool = r.measure(model.shown, false, model.pool);
    const ceiling = r.measure(oracle.shown).ndcg;
    close(withinPool.idcg, best);
    close(r.measure(model.shown).ndcg, withinPool.ndcg * ceiling);
    if (n >= 6) close(ceiling, 1);
  }
  assert.ok(dcg(m[1].shown) > dcg(m[2].shown));
  const missed = m[0].shown;
  assert.equal(r.measure(missed, false, missed).ndcg, 1);
  close(r.measure(missed).ndcg, 0.519473711056692);
  assert.equal(r.measure(["G"], false, ["G"]).ndcg, null);
  assert.equal(r.measure(["G"]).ndcg, 0);
  assert.equal(r.measure([], true, []).ndcg, null);
});

test("exact catalog maxima, all manual positions and swaps across the cutoff recover the nDCG derivation", () => {
  for (const linear of [false, true]) {
    const ideal = Math.max(...catalog.map((row) => dcg(row, linear)));
    close(ideal, linear ? 6.07938887245085 : 11.210318626022309);
    const series = [];
    for (let pos = 1; pos <= 6; pos++) {
      const f = r.place(pos, linear);
      assert.equal(f.ids.indexOf("F"), pos - 1);
      assert.equal(f.ids.filter((id) => id !== "F").join(""), "ABCDEG");
      assert.equal(f.ideal.join(""), "FABCD");
      close(f.dcg, dcg(f.ids, linear));
      close(f.idcg, ideal);
      close(f.ndcg, f.dcg / ideal);
      series.push(f.ndcg.toFixed(3));
      for (const [i, item] of f.row.entries()) {
        assert.equal(item.id, f.ids[i]);
        assert.equal(item.g, value(item.id, linear));
        close(item.weight, discount(i));
        close(item.value, item.g * item.weight);
      }
      for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
        const row = f.ids.slice();
        const delta = (value(row[a], linear) - value(row[b], linear)) * (discount(b) - discount(a));
        [row[a], row[b]] = [row[b], row[a]];
        close(r.measure(row, linear).ndcg - f.ndcg, delta / ideal);
      }
    }
    assert.deepEqual(series, linear
      ? ["1.000", "0.939", "0.918", "0.895", "0.881", "0.753"]
      : ["1.000", "0.868", "0.822", "0.784", "0.761", "0.554"]);
  }
  close(r.place(1).dcg - r.place(3).dcg, 2);
  close(r.place(5).dcg - r.place(6).dcg, 6 / Math.log2(6));
  close(r.place(4).dcg - r.place(5).dcg, 6 * (discount(3) - discount(4)));
});

test("every weight 0–100, all remaining offers, exact ties, negative winners and topic vs relevance", () => {
  assert.deepEqual(r.weights, [100, 80, 75, 50]);
  for (let percent = 0; percent <= 100; percent++) {
    const forward = r.rerank(percent);
    const backward = r.rerank(percent, [...names].reverse());
    assert.deepEqual(forward.chosen, backward.chosen);
    const chosen = [];
    for (const step of forward.steps) {
      const available = names.filter((i) => !chosen.includes(i));
      assert.equal(step.offers.length, available.length);
      const values = available.map((i) => {
        const similarity = Math.max(0, ...chosen.map((j) => Number(topic(i) === topic(j))));
        const net = (percent / 100) * scores[i] / 100 - (1 - percent / 100) * similarity;
        const term = step.offers.find((o) => o.id === i);
        assert.equal(term.same, !!similarity);
        close(term.bonus / 10000, (percent / 100) * scores[i] / 100);
        close(term.penalty / 10000, (1 - percent / 100) * similarity);
        close(term.net / 10000, net);
        return Math.round(10000 * net);
      });
      // Names are already in descending original score, so first maximum wins a tie.
      const best = available[values.indexOf(Math.max(...values))];
      chosen.push(best);
      assert.equal(step.win.id, best);
      assert.deepEqual(step.chosen, chosen);
      assert.equal(step.themes, new Set(chosen.map(topic)).size);
    }
    assert.equal(chosen.length, 5);
    close(forward.ndcg, dcg(chosen) / dcg("FABCD"));
    assert.ok(!r.rerank(percent, [..."ABCDG"]).chosen.includes("F"));
  }
  const mid = r.rerank(80), low = r.rerank(50);
  assert.deepEqual(mid.steps[1].offers.slice(0, 2).map((i) => [i.id, i.net]), [["B", 5600], ["F", 5600]]);
  assert.equal(mid.steps[2].offers.find((o) => o.id === "C").net, 5200);
  assert.deepEqual(low.steps.map((f) => f.win.net), [5000, 3500, 1000, -250, -500]);
  assert.equal(r.rerank(75).steps[1].offers.find((o) => o.id === "B").net, 4625);
  for (const [weight, order, count, positive, n] of [
    [100, "ABCDE", 1, 5, "0.554"], [90, "ABCDF", 2, 5, "0.761"],
    [80, "ABFCD", 2, 5, "0.822"], [75, "AFBCD", 2, 5, "0.868"], [50, "AFGBC", 3, 4, "0.811"],
  ]) {
    const f = r.rerank(weight);
    assert.equal(f.chosen.join(""), order);
    assert.equal(f.steps[4].themes, count);
    assert.equal(hits(f.chosen), positive);
    assert.equal(f.ndcg.toFixed(3), n);
  }
  assert.equal(r.rerank(75, ["G"]).chosen.join(""), "G");
});

const cn = (s) => s, en = (_, s) => s;
const mm = (n) => (n / 10000).toFixed(4).replace("-", "−");
const rectangles = (svg, name) => [...svg.matchAll(
  /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" rx="[^"]+" class="rk-([^"]+)"/g,
)].filter((m) => m[5].split(" ")[0] === name).map((m) => m.slice(1, 5).map(Number));
function geometry(svg) {
  const [, alt, h] = svg.match(/^<svg role="img" aria-label="([^"]+)" viewBox="0 0 300 (\d+)">/);
  const within = (x, y, w, height) => {
    assert.ok(w >= 0 && height >= 0 && x >= 0 && y >= 0 && x + w <= 300 && y + height <= +h,
      "outside plot " + [x, y, w, height]);
    return { left: x, right: x + w, top: y, bottom: y + height };
  };
  const apart = (a, b) => a.left >= b.right || a.right <= b.left || a.top >= b.bottom || a.bottom <= b.top;
  const covers = [], texts = [], obstacles = [];
  const outer = svg.replace(
    /<g transform="translate\((\d+) (\d+)\)" class="rk-cover ([^"]+)" data-book="(\w)">([\s\S]*?)<\/g><\/g>/g,
    (_, x, y, cls, id, inside) => {
      assert.ok(inside.includes('text-anchor="middle">' + id + "</text>"));
      const rect = within(+x - 17, +y, 34, 46);
      assert.ok(obstacles.every((a) => apart(a, rect)));
      obstacles.push(rect);
      covers.push({ id, x: +x, y: +y, missing: cls.includes("rk-missing") });
      return "";
    },
  );
  for (const cls of ["gate", "amount", "track", "axis", "plus", "minus", "slot", "chosen"]) {
    for (const [x, y, w, height] of rectangles(outer, cls)) {
      const rect = within(x, y, w, height);
      if (!["slot", "chosen"].includes(cls)) obstacles.push(rect);
    }
  }
  for (const [, points] of outer.matchAll(/<polygon [^>]* points="([^"]+)"/g)) {
    const [x, y] = points.split(" ")[0].split(",").map(Number);
    obstacles.push(within(x - 5.6, y - 0.6, 11.2, 15.2));
  }
  for (const [, xs, ys, anchor, s] of outer.matchAll(/<text x="(\d+)" y="([\d.]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g)) {
    const width = 15.8 * sum([...s].map((ch) => /[一-龠]/.test(ch) ? 1.05 :
      /[A-Z×−#]/.test(ch) ? 0.85 : /[. ]/.test(ch) ? 0.4 : 0.66));
    const rect = within(+xs - (anchor === "end" ? width : width / 2), +ys - 15, width, 19.5);
    assert.ok(obstacles.every((a) => apart(a, rect)), "obscured label " + s);
    obstacles.push(rect);
    texts.push({ x: +xs, y: +ys, s });
  }
  if (outer.includes("rk-link")) {
    for (const word of texts) assert.ok(word.y + 4.5 < 74 || word.y - 15 > 124);
    assert.match(outer, /M\d+ 76V92C\d+ 113 \d+ 102 \d+ 123/);
  }
  return { alt, covers, at: (x, y) => texts.find((word) => word.x === x && word.y === y)?.s };
}

test("76 bilingual states have non-overlapping labels, routes, bars, penalties and slots at 263px", () => {
  const css = read(file("css", "stylesheets"));
  const size = Number(css.match(/\.rk-figure text \{.*?font-size: ([\d.]+)px/)[1]);
  // Even reserving 24px at the 263px minimum, the shared 300-unit
  // viewBox renders base labels above 12px. Larger stages only scale up.
  assert.ok(size * (263 - 24) / 300 >= 12);
  assert.match(css, /prefers-reduced-motion: no-preference/);
  assert.match(css, /data-md-color-scheme=slate/);
  let views = 0;
  for (const t of [cn, en]) for (const kind of ["pool", "discount", "mmr"]) {
    const o = r.config(kind, t);
    for (let mode = 0; mode < o.options.length; mode++) for (let step = o.min; step <= o.max; step++) {
      const frame = o.draw(step, mode, t);
      const { alt, covers, at } = geometry(frame.image);
      const metrics = [...frame.stats.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
      const text = Object.values(frame).join(" ");
      assert.doesNotMatch(text, /undefined|NaN|Infinity/);
      if (t === en) assert.doesNotMatch(text, /[\u4e00-\u9fff]/);
      views++;
      if (kind === "pool") {
        const f = r.retrieve(step, mode === 1);
        assert.equal(covers.length, 12);
        assert.deepEqual(covers.slice(0, 7).map((v) => v.id), r.retrieval);
        assert.deepEqual(covers.slice(0, 7).filter((v) => !v.missing).map((v) => v.id), f.pool);
        assert.deepEqual(covers.slice(7).map((v) => v.id), f.shown);
        assert.deepEqual(metrics, [f.count, f.ceiling, f.actual].map((n) => n + "/6"));
        const gate = rectangles(frame.image, "gate")[0][0];
        assert.ok(covers[step - 1].x + 17 <= gate);
        if (step !== 7) assert.ok(covers[step].x - 17 >= gate + 3);
        for (const [i, { id, x }] of covers.slice(0, 7).entries()) {
          assert.equal(at(x, 69), String(mode ? labels[id] : scores[id]));
          const j = f.shown.indexOf(id);
          if (j >= 0) {
            const end = covers[j + 7].x;
            assert.ok(frame.image.includes('M' + x + ' 76V92C' + x + ' 113 ' + end + ' 102 ' + end + ' 123" data-route="' + id + '"'));
          } else assert.equal(frame.image.includes('data-drop="' + id + '"'), i < step);
        }
        assert.ok(alt.includes(f.shown.join(" ")));
      } else if (kind === "discount") {
        const f = r.place(step, mode === 1);
        assert.deepEqual(metrics, [f.dcg, f.idcg, f.ndcg].map((v) => v.toFixed(3)));
        assert.deepEqual(covers.map((v) => v.id), f.ids.slice(0, 5));
        const tracks = rectangles(frame.image, "track"), bars = rectangles(frame.image, "amount");
        assert.equal(bars.length, 5);
        f.row.forEach(({ id, g, weight, value }, j) => {
          const { x } = covers[j];
          assert.equal(at(x, 69), String(g));
          assert.equal(at(x, 91), "×" + weight.toFixed(2));
          assert.equal(at(x, 200), value.toFixed(2));
          close(tracks[j][3], 76 * weight);
          close(bars[j][3], 76 * value / (mode ? 3 : 7));
          close(bars[j][1] + bars[j][3], 179);
          assert.ok(alt.includes(id + " " + g + " × " + weight.toFixed(3)));
        });
      } else {
        const f = r.rerank(r.weights[mode]);
        const { win, offers, chosen, themes } = f.steps[step - 1];
        assert.equal(covers.length, step);
        assert.deepEqual(covers.map((v) => v.id), chosen);
        assert.equal(rectangles(frame.image, "slot").length, 5 - step);
        assert.deepEqual(metrics, [win.id, String(themes), step === 5 ? f.ndcg.toFixed(3) : "—"]);
        assert.ok(frame.note.includes(mm(win.bonus) + " − " + mm(win.penalty) + " = " + mm(win.net)));
        const p = rectangles(frame.image, "plus"), n = rectangles(frame.image, "minus");
        assert.equal(p.length, offers.length);
        const pins = [...frame.image.matchAll(/data-id="(\w)" [^>]*points="([^,]+),/g)];
        offers.forEach((v) => {
          const j = pins.findIndex((a) => a[1] === v.id);
          close(+pins[j][2], 122 + 90 * v.net / 10000);
          close(p[j][2], 90 * v.bonus / 10000);
          close(n[j][2], 90 * v.penalty / 10000);
          close(n[j][0] + n[j][2], 122);
          const y = 84.5 + 27 * names.indexOf(v.id);
          assert.equal(at(12, y), v.id);
          assert.equal(at(68, y), (scores[v.id] / 100).toFixed(2));
          assert.equal(at(294, y), mm(v.net));
          assert.ok(alt.includes(v.id + " " + mm(v.bonus) + " − " + mm(v.penalty) + " = " + mm(v.net)));
        });
      }
    }
  }
  assert.equal(views, 76);
});

// Run the real controller with an in-memory clock and simple event targets.
// No browser, network, real timers or external packages.
function player(kind, reducedMode, globalPause) {
  const target = () => {
    const listeners = {};
    return {
      dataset: {}, attrs: {},
      setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(name, fn) { listeners[name] = fn; },
      emit(name, detail) { listeners[name]?.(detail); },
    };
  };
  const root = target(), doc = target(), win = target(), media = target();
  const fields = new Map(), get = (key) => fields.get(".rk-" + key);
  for (const s of ["play", "prev", "next", "reset", "status", "heading", "figure", "stats", "note"])
    fields.set(".rk-" + s, target());
  const input = target();
  fields.set("input", input);
  fields.set("label span", target());
  const settings = r.config(kind, en);
  const modes = settings.options.map(() => target());
  root.dataset.ranking = kind;
  root.classList = { toggle(k, active) { if (k === "rk-running") root.running = active; } };
  root.isConnected = true;
  root.querySelector = (s) => fields.get(s);
  root.querySelectorAll = (s) => s === ".rk-mode" ? modes : [];
  doc.querySelectorAll = (s) => s === "[data-ranking]" ? [root] : [];
  doc.documentElement = { lang: "en" };
  doc.hidden = false;
  media.matches = reducedMode;
  const timers = new Map();
  let watcher, id = 0;
  vm.runInNewContext(read(js), {
    document: doc, window: win, EasyMotion: { paused: globalPause },
    matchMedia(query) { assert.match(query, /prefers-reduced-motion/); return media; },
    IntersectionObserver: class {
      constructor(callback) { watcher = callback; }
      observe(element) { assert.equal(element, root); }
    },
    setInterval(f, ms) { assert.ok(ms >= 1000); timers.set(++id, f); return id; },
    clearInterval(i) { timers.delete(i); },
  });
  const play = get("play");
  const check = (playing, ticking) => {
    assert.equal(play.dataset.playing, String(playing));
    assert.equal(root.running, ticking);
    assert.equal(timers.size, Number(ticking));
  };
  const visible = (value) => watcher([{ isIntersecting: value }]);
  const tick = () => [...timers.values()].forEach((f) => f());
  return { doc, win, root, media, play, visible, check, get, input, modes, tick, settings };
}

test("autoplay sleeps offscreen and on page changes, respects both pause policies, resets and responds to controls", () => {
  for (const kind of ["pool", "discount", "mmr"]) {
    for (const [reduced, paused] of [[true, false], [false, true], [false, false]]) {
      const p = player(kind, reduced, paused);
      const { root, doc, media, win, play, check, visible, tick, input, get, modes, settings } = p;
      assert.equal((root.innerHTML.match(/class="rk-play"/g) || []).length, 1);
      assert.match(root.innerHTML, /<input type="range".*aria-label=/);
      assert.match(root.innerHTML, /role="status" aria-live="polite"/);
      check(!reduced && !paused, false);
      visible(true);
      visible(true);
      check(!reduced && !paused, !reduced && !paused);
      if (reduced || paused) play.onclick();
      check(true, true);
      const n = settings.max - settings.min + 1;
      for (let i = 0; i < n; i++) {
        const current = +input.value;
        tick();
        assert.equal(+input.value, settings.min + (current - settings.min + (kind === "discount" ? n - 1 : 1)) % n);
      }
      assert.equal(+input.value, settings.start);
      visible(false);
      check(true, false);
      tick();
      assert.equal(+input.value, settings.start);
      visible(true);
      doc.hidden = true;
      doc.emit("visibilitychange");
      check(true, false);
      doc.hidden = false;
      doc.emit("visibilitychange");
      check(true, true);
      win.emit("pagehide");
      check(true, false);
      win.emit("pageshow");
      check(true, true);
      media.emit("change");
      check(false, false);
      play.onclick();
      root.emit("focusin", { target: input });
      check(false, false);
      input.value = settings.min;
      input.oninput();
      get("prev").onclick();
      assert.equal(+input.value, settings.min);
      get("next").onclick();
      assert.equal(+input.value, settings.min + 1);
      assert.ok(input.attrs["aria-valuetext"].includes(settings.label));
      assert.ok(get("status").textContent.includes(settings.label));
      const mode = (settings.initial + 1) % modes.length;
      play.onclick();
      modes[mode].onclick();
      check(false, false);
      assert.equal(modes[mode].attrs["aria-pressed"], "true");
      get("reset").onclick();
      assert.equal(+input.value, settings.start);
      assert.equal(modes[settings.initial].attrs["aria-pressed"], "true");
      assert.equal(get("figure").innerHTML, settings.draw(settings.start, settings.initial, en).image);
      check(false, false);
    }
  }
});

test("both editions keep the same steps, links, formulae, feedback and executable example", () => {
  let previous;
  for (const lang of ["zh", "en"]) {
    const md = read(file(lang + ".md", "TOPICS")).replace(/\r/g, "");
    const frames = [...md.matchAll(/<div data-ranking="(\w+)">([^<]+)<\/div>/g)];
    assert.deepEqual(frames.map((m) => m[1]), ["pool", "discount", "mmr"]);
    assert.deepEqual([...md.matchAll(/^## .+ \{ #(\w+) \}/gm)].map((m) => m[1]), ["intuition", "derive", "research"]);
    const quizzes = [...md.matchAll(/<div class="ai-quiz"[^>]+>([\s\S]+?)<\/div>/g)];
    assert.equal(quizzes.length, 3);
    const answers = quizzes.map(([, body]) => {
      const buttons = body.match(/<button type="button" [^>]+>/g);
      assert.ok(buttons.length >= 2 && buttons.every((b) => /data-why="[^"]+"/.test(b)));
      assert.match(body, /<output aria-live="polite"><\/output>/);
      const right = buttons.filter((b) => b.includes('data-correct="true"'));
      assert.equal(right.length, 1);
      return buttons.indexOf(right[0]);
    });
    const headings = md.match(/^#+ /gm);
    const links = [...md.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    for (const link of links.filter((u) => u.endsWith(".md")))
      assert.ok(fs.existsSync(path.resolve(docs, "TOPICS", link.replace(/\.md$/, "." + lang + ".md"))), link);
    const math = md.match(/\$\$[\s\S]+?\$\$|\$[^$\n]+\$/g).sort();
    const code = [...md.matchAll(/^\x60{3}python\n([\s\S]*?)^\x60{3}/gm)].map((m) => m[1]);
    assert.equal(code.length, 1);
    assert.doesNotMatch(code[0], /\b(open|eval|exec|requests|torch|numpy)\b/);
    assert.doesNotMatch(md, /^\?\?\?/m);
    const rows = [...md.matchAll(/^\| ([0-9]\.\d{2}) \| ([A-G]{5}) \| (\d) \| ([0-9.]+) \|/gm)];
    assert.equal(rows.length, 4);
    for (const [, w, row, count, ndcg] of rows) {
      const f = r.rerank(Math.round(Number(w) * 100));
      assert.equal(row, f.chosen.join(""));
      assert.equal(Number(count), f.steps[4].themes);
      assert.equal(ndcg, f.ndcg.toFixed(3));
    }
    const paired = { headings, answers, links, math, code };
    if (previous) assert.deepEqual(paired, previous);
    previous = paired;
  }
});
