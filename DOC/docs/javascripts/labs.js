(function player() {
  const tr = (zh, en) => (document.documentElement.lang.startsWith("zh") ? zh : en);
  const fmt = (x, places = 3) =>
    (Math.abs(x) < 0.5 * 10 ** -places ? 0 : x).toFixed(places).replace("-", "−");
  const scenes = diagrams();
  const options = {
    projection: {
      label: "θ",
      min: 0,
      max: 180,
      step: 1,
      initial: 60,
      speed: 30,
      stops: [60, 90, 120],
      display: (x) => x + "°",
      choice: tr("向量长度", "Vector length"),
      choices: [
        ["3", 3],
        ["1", 1],
      ],
    },
    lines: { label: "y₅", min: 0, max: 14, step: 0.1, initial: 11, speed: 1.65, stops: [5, 7, 11] },
    descent: {
      label: "k",
      min: 0,
      max: 6,
      step: 1,
      initial: 0,
      seconds: 1.15,
      choice: tr("学习率 η", "Learning rate η"),
      choices: [
        ["0.4", 0.4],
        ["1", 1],
        ["1.6", 1.6],
        ["2", 2],
        ["2.1", 2.1],
      ],
    },
    classification: {
      label: tr("阈值", "Cutoff"),
      min: 0,
      max: 100,
      step: 1,
      initial: 95,
      speed: 13,
      stops: [40, 75, 85, 95],
      display: (x) => fmt(x / 100, 2),
    },
    activation: {
      label: "x",
      min: -4,
      max: 4,
      step: 0.01,
      initial: -2,
      speed: 1.2,
      stops: [-2, 0, 2],
      choice: tr("上游梯度 g", "Upstream gradient g"),
      choices: [
        ["1", 1],
        ["−2", -2],
        ["0", 0],
      ],
    },
    distribution: { label: "μ", min: -2, max: 2, step: 0.05, initial: 0, speed: 0.55, stops: [-2, 0, 2] },
    chain: {
      label: tr("步骤", "Step"),
      min: 0,
      max: 6,
      step: 1,
      initial: 0,
      seconds: 1.75,
      choice: tr("权重与激活", "Weight & activation"),
      choices: [
        ["0.75 · ReLU", "0.75,0"],
        ["0 · ReLU", "0,0"],
        ["0 · LeakyReLU", "0,0.1"],
        ["1 · ReLU", "1,0"],
        ["1.5 · ReLU", "1.5,0"],
      ],
    },
    attention: {
      label: tr("步骤", "Step"),
      min: 0,
      max: 3,
      step: 1,
      initial: 0,
      seconds: 2.2,
      display: (x) => String(x + 1),
      choice: tr("因果掩码与 V₄", "Causal mask & V₄"),
      choices: [
        [tr("开", "On") + " · 9", "1,9"],
        [tr("开", "On") + " · −9", "1,-9"],
        [tr("关", "Off") + " · 9", "0,9"],
        [tr("关", "Off") + " · −9", "0,-9"],
      ],
    },
    windows: {
      label: tr("步长", "Stride"),
      min: 1,
      max: 12,
      step: 1,
      initial: 1,
      speed: 2,
      stops: [1, 4, 8, 10],
    },
  };
  // A lesson bundle provides its controls and its drawing together. Only the
  // bundle used on this page is initialized. Keep one player for every lab.
  const bundles = {
    algorithms: () => algorithmLabs({ tr, fmt }),
    intro: () => introLabs({ tr, fmt }),
    classical: () => classicalLabs({ tr, fmt }),
    neural: () => neuralLabs({ tr, fmt }),
    systems: () => systemsLabs({ tr, fmt }),
  };
  for (const factory of [window.geometryLabs, window.workshopLabs, window.principleLabs, window.infraLabs, window.mlLabs]) {
    if (typeof factory !== "function") continue;
    for (const [id, lab] of Object.entries(factory({tr,fmt}))) {
      options[id] = lab.options;
      scenes[id] = lab.draw;
    }
  }
  const installed = new Set();
  function register(key) {
    const number = Number(key.slice(1, 3));
    if (!/^b\d\d/.test(key)) return;
    const group = key.endsWith("b") ? "algorithms" :
      number <= 10 || number === 29
        ? "intro"
        : number <= 18
          ? "classical"
          : number <= 27
            ? "neural"
            : "systems";
    if (installed.has(group)) return;
    for (const [id, lab] of Object.entries(bundles[group]())) {
      options[id] = lab.options;
      scenes[id] = lab.draw;
    }
    installed.add(group);
  }
  function mount(root) {
    const key = root.dataset.aiDemo,
      o = options[key];
    const mini = root.hasAttribute("data-mini");
    const guide = root.querySelector(".frame-pair");
    const display = o.display || ((x) => fmt(x, o.step === 1 ? 0 : o.step === 0.1 ? 1 : 2));
    const choices = o.choices
      ? "<label>" +
        o.choice +
        "<select>" +
        o.choices.map(([s]) => "<option>" + s + "</option>").join("") +
        "</select></label>"
      : "";
    const stops = (o.stops || [])
      .map(
        (x) =>
          `<button type="button" data-value="${x}" aria-label="${o.label} = ${display(x)}">${display(x)}</button>`
      )
      .join("");
    const steps = o.seconds || o.timeline
      ? '<button type="button" data-by="-1">' +
        tr("上一步", "Back") +
        '</button><button type="button" data-by="1">' +
        tr("下一步", "Next") +
        "</button>"
      : "";
    root.classList.add("ai-act");
    root.innerHTML = `<div class="run"><button type="button"></button>
      <label><span class="reading">${o.label} = <span></span></span><input aria-label="${o.label}" type="range" min="${o.min}" max="${o.max}" step="${o.step}"></label>
      ${key === "activation" ? '<div class="legend"><span>' + tr("函数", "Function") + "</span><span>" + tr("切线", "Tangent") + "</span></div>" : ""}</div>
      <div class="adjust">${choices}<div>${stops + steps}</div></div>
      <div class="${key === "activation" ? "panels" : "stage"}" data-scene="${key}"></div>`;
    const input = root.querySelector("input"),
      reading = root.querySelector(".reading span"),
      button = root.querySelector(".run button");
    const select = root.querySelector("select"),
      stage = root.querySelector("[data-scene]");
    const presets = [];
    if (guide) {
      stage.id = "scene-" + key;
      root.append(guide);
      for (const item of guide.querySelectorAll(".pair-option")) {
        const target = {x:Number(item.dataset.point), mode:Number(item.dataset.mode)};
        const pick = document.createElement("button");
        pick.type = "button";
        pick.className = item.className;
        pick.dataset.point = target.x;
        pick.dataset.mode = target.mode;
        pick.setAttribute("aria-controls",stage.id);
        pick.append(...item.childNodes);
        item.replaceWith(pick);
        presets.push({...target,pick});
        pick.onclick = () => {
          hint.replaceChildren();
          pause();
          if (select) select.selectedIndex = target.mode;
          seek(target.x);
          translateFrame();
        };
      }
      if (!guide.querySelector(".pair-how")) {
        const how = document.createElement("span");
        how.className = "pair-how";
        how.textContent = tr("点 A 或 B 定格", "Select A or B to pause here");
        guide.querySelector("strong").after(how);
      }
    }
    const plots = key === "activation" ? activationPlots(stage, tr, fmt) : null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const marks = root.querySelectorAll("[data-value]");
    const rate = document.createElement("select");
    rate.className = "playback-rate";
    rate.setAttribute("aria-label", tr("播放速度", "Playback speed"));
    rate.innerHTML = [0.5, 1, 1.5, 2].map((n) => `<option value="${n}">${n}×</option>`).join("");
    rate.value = "1";
    const controls = document.createElement("div");
    const reset = document.createElement("button"),
      expand = document.createElement("button");
    reset.type = expand.type = "button";
    reset.textContent = tr("复位", "Reset");
    expand.textContent = tr("放大", "Enlarge");
    const dialog = document.createElement("dialog");
    dialog.className = "ai-viewer";
    dialog.setAttribute("aria-label", tr("放大动画", "Enlarged animation"));
    button.className = "play-toggle";
    const permalink = document.createElement("button");
    permalink.type = "button";
    permalink.className = "frame-link";
    permalink.title = permalink.ariaLabel = tr("暂停并复制此刻的链接", "Pause and copy this frame's link");
    permalink.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m9 15 6-6m-4-2 3-3a4.24 4.24 0 0 1 6 6l-3 3M7 11l-3 3a4.24 4.24 0 0 0 6 6l3-3"/></svg>';
    controls.append(rate, reset, expand, permalink);
    root.querySelector(".adjust").append(controls);
    const hint = document.createElement("div");
    hint.className = "frame-hint";
    hint.setAttribute("role", "status");
    root.querySelector(".adjust").after(hint);
    const saved = EasyAI.frames.read(location.search, key, o);
    root.toggleAttribute("data-bookmarked", Boolean(saved));
    if (saved && select) select.selectedIndex = saved.mode;
    let playing = !saved && root.dataset.autoplay !== "false" && !reduced.matches && !globalThis.EasyMotion?.paused;
    let frame = null,
      visible = false,
      lastTime = null,
      direction = 1,
      elapsed = 0,
      width = 0;
    let position = saved?.x ?? Number(root.dataset.x ?? o.initial);
    const checkpoints = o.timeline ? Array.from({length:o.max+1},(_,i)=>i)
      : [...new Set([o.min, ...(o.stops || []), o.max])].sort((a, b) => a - b);
    function reflectGuide() {
      const x = Number(input.value);
      const mode = select?.selectedIndex || 0;
      for (const p of presets) {
        p.pick.setAttribute("aria-pressed", String(!playing && p.x === x && p.mode === mode));
      }
    }
    function draw() {
      const x = Number(input.value),
        choice = select ? o.choices[select.selectedIndex][1] : null;
      reading.textContent = display(x);
      marks.forEach((mark) => mark.setAttribute("aria-pressed", String(Number(mark.dataset.value) === x)));
      input.setAttribute("aria-valuetext", display(x));
      if (!playing) reflectGuide();
      if (plots) plots.draw(x, choice);
      else if (width) stage.innerHTML = scenes[key](x, choice, width, mini);
    }
    function frameLink(href) {
      return EasyAI.frames.url(href, key, Number(input.value), select?.selectedIndex || 0);
    }
    let dismiss;
    permalink.onclick = async () => {
      pause();
      clearTimeout(dismiss);
      translateFrame();
      const url = frameLink(location.href);
      try {
        await navigator.clipboard.writeText(url);
        hint.textContent = tr("已复制。打开链接时会停在这一帧。", "Link copied. It opens on this frame, paused.");
        dismiss = setTimeout(() => hint.replaceChildren(), 4200);
      } catch {
        // A plain HTTP origin may lack the Clipboard API.
        const address = document.createElement("input");
        address.type = "text";
        address.readOnly = true;
        address.value = url;
        address.setAttribute("aria-label", tr("此刻的链接", "Frame link"));
        address.onclick = () => address.select();
        const close = document.createElement("button");
        close.type = "button";
        close.textContent = tr("关闭", "Close");
        close.onclick = () => { hint.replaceChildren(); permalink.focus(); };
        hint.replaceChildren(tr("复制此链接", "Copy link"), address, close);
        address.focus({ preventScroll:true });
        address.select();
      }
    };
    function translateFrame() {
      for (const lang of document.querySelectorAll("a.md-select__link[hreflang]"))
        lang.href = frameLink(lang.href);
    }
    function seek(x) {
      input.value = x;
      position = Number(input.value);
      if (position === o.max || position === o.min) direction = position === o.max ? -1 : 1;
      elapsed = 0;
      draw();
    }
    // Pause on landmarks. Step-by-step computations loop in the forward direction.
    function advance(now) {
      frame = null;
      if (!root.isConnected || !playing || !visible || document.hidden) return;
      const dt = lastTime === null ? 0 : Math.min(0.1, (now - lastTime) / 1000) * Number(rate.value);
      lastTime = now;
      if (o.seconds) {
        elapsed += dt;
        if (elapsed >= o.seconds * (position === o.max ? 1.6 : 1))
          seek(position === o.max ? o.min : position + o.step);
      } else if (elapsed > 0) {
        elapsed -= dt;
      } else if (o.timeline && position === o.max) {
        seek(o.min);
        elapsed = .95;
      } else {
        const nextStop =
          direction > 0
            ? checkpoints.find((t) => t > position)
            : checkpoints
                .slice()
                .reverse()
                .find((t) => t < position);
        if (Math.abs(nextStop - position) <= dt * o.speed) {
          position = nextStop;
          if (!o.timeline && (nextStop === o.min || nextStop === o.max)) direction *= -1;
          elapsed = 0.95;
        } else position += dt * o.speed * direction;
        const next = Number((Math.round(position / o.step) * o.step).toFixed(3));
        if (next !== Number(input.value)) {
          input.value = next;
          draw();
        }
      }
      frame = requestAnimationFrame(advance);
    }
    function sync() {
      if (playing && hint.hasChildNodes()) hint.replaceChildren();
      button.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      button.dataset.playing = String(playing);
      reflectGuide();
      if (playing && visible && !document.hidden) {
        if (frame === null) frame = requestAnimationFrame(advance);
      } else {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = lastTime = null;
      }
    }
    function pause() {
      playing = false;
      sync();
    }
    button.onclick = () => {
      playing = !playing;
      sync();
    };
    input.onpointerdown = pause;
    input.oninput = () => {
      hint.replaceChildren();
      pause();
      seek(input.value);
      translateFrame();
    };
    if (select)
      select.onchange = () => {
        hint.replaceChildren();
        pause();
        seek(key === "attention" || key === "chain" ? o.max : input.value);
        translateFrame();
      };
    root.querySelectorAll("[data-value],[data-by]").forEach(
      (b) =>
        (b.onclick = () => {
          hint.replaceChildren();
          pause();
          const delta = Number(b.dataset.by);
          const value = b.hasAttribute("data-by")
            ? o.seconds
              ? Number(input.value) + delta * o.step
              : (delta > 0 ? Math.floor(+input.value) : Math.ceil(+input.value)) + delta
            : Number(b.dataset.value);
          seek(Math.max(o.min, Math.min(o.max, value)));
          translateFrame();
        })
    );
    reset.onclick = () => {
      hint.replaceChildren();
      pause();
      direction = 1;
      if (select) select.selectedIndex = 0;
      seek(Number(root.dataset.x ?? o.initial));
      translateFrame();
    };
    // Move the live player, preserving the chosen frame and settings.
    expand.onclick = () => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      root.after(dialog);
      const height = root.getBoundingClientRect().height;
      const spacer = document.createElement("div");
      spacer.style.height = height + "px";
      spacer.className = "ai-spacer";
      root.replaceWith(spacer);
      dialog.append(root);
      expand.textContent = tr("收起", "Close");
      dialog.onclose = () => {
        spacer.replaceWith(root);
        dialog.remove();
        expand.textContent = tr("放大", "Enlarge");
        layout();
        expand.focus({ preventScroll: true });
      };
      dialog.showModal();
      layout();
      expand.focus({ preventScroll: true });
    };
    dialog.onclick = (event) => {
      if (event.target === dialog) dialog.close();
    };
    const viewport = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    function layout() {
      const w = stage.clientWidth;
      if (w > 0 && w !== width) {
        width = w;
        if (plots) plots.resize();
        draw();
      }
    }
    const observer = new ResizeObserver(layout);
    seek(position);
    if (saved) translateFrame();
    if (!o.seconds) elapsed = 1.25;
    sync();
    layout();
    observer.observe(stage);
    viewport.observe(root);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", pause);
    return () => {
      clearTimeout(dismiss);
      if (dialog.open) dialog.close();
      pause();
      observer.disconnect();
      viewport.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", pause);
    };
  }
  let cleanups = [];
  function init() {
    cleanups.forEach((fn) => fn());
    cleanups = Array.from(document.querySelectorAll("[data-ai-demo]"))
      .filter((el) => {
        register(el.dataset.aiDemo);
        return Object.hasOwn(options, el.dataset.aiDemo);
      })
      .map(mount);
  }
  if (typeof document$ !== "undefined") document$.subscribe(init);
  else init();
})();
