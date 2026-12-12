// Eight scalar views. The last one is a slice of a two-input product.
(function () {
  const core = typeof module === "object" ? require("./models.js") : EasyAI;
  const batch = core.inputBatch();
  const [[,sigmoid,ds],[,tanh,dt],[,relu,dr],[,silu,dsi]] = core.activations;
  const density = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
  // For |x| <= 3.25, integrate the normal density with a convergent series.
  // (Phi - 1/2) / phi solves y' = 1 + x y, y(0) = 0.
  function cdf(x) {
    if (Math.abs(x) > 3.25) throw new RangeError("outside gallery domain");
    let term = x, series = x;
    for (let j = 3; j < 87; j += 2) {
      term *= x*x/j;
      series += term;
      if (Math.abs(term) < 1e-17) break;
    }
    return .5 + density(x)*series;
  }
  function functions(b) {
    const standard = [-1,3.5,[-1,0,1,2,3]];
    return [
      ["Sigmoid", "σ(x)", sigmoid, ds, [-.25,1.25,[0,.5,1]]],
      ["Tanh", "tanh(x)", tanh, dt, [-1.25,1.25,[-1,0,1]]],
      ["ReLU", "max(0, x)", relu, dr, standard],
      ["Leaky ReLU", "max(0.1x, x)", x => Math.max(.1*x, x), x => x === 0 ? null : x > 0 ? 1 : .1, standard],
      ["GELU", "x Φ(x)", x => x*cdf(x), x => cdf(x) + x*density(x), standard],
      ["SiLU", "x σ(x)", silu, dsi, standard],
      ["ReLU²", "max(0, x)²", x => relu(x)**2, x => 2*relu(x), [-1,11,[0,3,6,9]]],
      ["SwiGLU", "SiLU(x) × (" + (b < 0 ? "−1" : b) + ")", x => b*silu(x), x => b*dsi(x), [-3.5,3.5,[-3,-1,0,1,3]]],
    ].map(([name,formula,fn,slope,[low,high,ticks]]) => ({name,formula,fn,slope,low,high,ticks}));
  }

  const domain = [-3.25,3.25], xBins = 52;
  function hist(values, lo, hi, n) {
    const bins = Array(n).fill(0);
    let total = 0, zero = 0, tiny = 0, sum2 = 0;
    for (const y of values) {
      const i = Math.floor((y-lo)/(hi-lo)*n);
      if (i < 0 || i >= n || !Number.isFinite(y)) throw new RangeError("histogram overflow");
      bins[i]++;
      total += y;
      sum2 += y*y;
      if (y === 0) zero++;
      if (Math.abs(y) < .05) tiny++;
    }
    const mean = total/values.length;
    return {bins, mean, zero, tiny, sd: Math.sqrt(Math.max(0,sum2/values.length - mean*mean))};
  }
  function mark(model, count) {
    const sample = batch.slice(0,count);
    const weak = sample.filter(x => {
      const d = model.slope(x);
      return d !== null && Math.abs(d) < .05;
    }).length;
    return {...hist(sample.map(model.fn),model.low,model.high,36), weak};
  }


  function contribution(weight, cancel) {
    // Keep hundredths as integers. The denominator can legitimately be zero.
    const second = cancel ? -99 : 100;
    const units = [100, second, weight];
    const full = 100 + second + weight, kept = full-weight;
    return {units, full, kept, ratio: full === 0 ? null : Math.abs(weight/full)};
  }

  if (typeof module === "object") {
    module.exports = { batch, cdf, functions, hist, mark, contribution };
    return;
  }

  const zh = document.documentElement.lang.startsWith('zh');
  const t = (a,b) => zh ? a : b;
  const fmt = n => {
    if (n === null) return t("不可导","DNE");
    if (n === 0) return "0";
    return (Math.abs(n) < .001 ? n.toExponential(2) : n.toFixed(Math.abs(n) < .01 ? 4 : 3)).replaceAll("-", "−");
  };
  const X = x => 32 + (x-domain[0])*240/(domain[1]-domain[0]);
  const xMax = Math.max(...hist(batch,...domain,xBins).bins);

  const tick = (x,y,str,align="middle") =>
    `<text x="${x}" y="${y}" text-anchor="${align}">${str}</text>`;
  const bar = (x,y,w,h) => `M${x.toFixed(2)} ${y.toFixed(2)}h${w.toFixed(2)}v${h.toFixed(2)}H${x.toFixed(2)}Z`;
  function bars(bins, draw) {
    return bins.map((v,i) => v === 0 ? "" : draw(v,i)).join("");
  }
  function makeCard(container, model, i, uid) {
    const panel = document.createElement("section");
    const {name,formula,low,high,fn,ticks} = model;
    const Y = y => 149 - (y-low)*136/(high-low);
    const max = Math.max(...mark(model,batch.length).bins);
    const id = "gl-clip-" + uid + "-" + i;
    const yLines = ticks.map(y => `<path d="M32 ${Y(y)}H272" class="${y===0?'gl-axis':'gl-faint'}"/>` + tick(26,Y(y)+4,y,"end")).join("");
    const xLines = [-3,-2,-1,0,1,2,3].map(x =>
      `<path d="M${X(x)} 13V149" class="${x===0?'gl-axis':'gl-faint'}"/>` + tick(X(x),165,x)).join("");
    const curve = Array.from({length:261},(_,j) => {
      const x = (j-130)/40;
      return (j ? "L" : "M") + X(x).toFixed(2) + " " + Y(fn(x)).toFixed(2);
    }).join("");
    const fields = [t("输出","Output"), t(i===7 ? "偏导" : "斜率", i===7 ? "∂y/∂x" : "Slope"),
      t("均值","Mean"),t("标准差","Std dev"),t("零值","Zeros")];
    panel.className = "gl-card";
    panel.innerHTML = `<div class="gl-title"><strong>${name}</strong><span>${formula}</span></div>
      <svg role="img" viewBox="0 0 350 210" aria-label="${name}">
        <defs><clipPath id="${id}"><rect x="31" y="11" width="242" height="140"/></clipPath></defs>
        ${xLines}${yLines}
        <path d="M280 13V149 M32 200H272" class="gl-axis"/>
        <path d="${curve}" class="gl-curve"/>
        <g clip-path="url(#${id})"><path class="gl-tangent"/></g>
        <path class="gl-input"/><path class="gl-output"/><path class="gl-guide"/>
        <circle r="5.2" class="gl-spot"/>
        ${tick(314,165,t("输出","Out"))}${tick(281,199,t("输入","In"),"start")}
      </svg>
      <div class="gl-values">${fields.map((label,index) => `<div>${label}<b data-m="${index}"></b></div>`).join("")}</div>`;
    container.appendChild(panel);
    const metrics = panel.querySelectorAll('b');
    const svg = panel.querySelector("svg");
    const input = panel.querySelector(".gl-input");
    const output = panel.querySelector(".gl-output");
    const guide = panel.querySelector(".gl-guide");
    const spot = panel.querySelector(".gl-spot");
    const tangent = panel.querySelector(".gl-tangent");
    let shown = 0;
    function show(x, n, counts) {
      if (shown !== n) {
        const data = mark(model,n);
        const dx = 240 / counts.length;
        input.setAttribute("d", bars(counts,(v,j) => bar(32+j*dx,200,dx-.75,-v*25/xMax)));
        const dy = 136 / data.bins.length;
        output.setAttribute("d", bars(data.bins,(v,j) => bar(280,149-j*dy,64*v/max,-dy+.45)));
        metrics[2].textContent = fmt(data.mean);
        metrics[3].textContent = fmt(data.sd);
        metrics[4].textContent = data.zero;
        shown = n;
      }
      const y = fn(x), d = model.slope(x);
      const u = X(x), v = Y(y);
      metrics[0].textContent = fmt(y);
      metrics[1].textContent = fmt(d);
      spot.setAttribute("cx",u);
      spot.setAttribute("cy",v);
      guide.setAttribute("d",`M${u} 200V${v}H344`);
      tangent.setAttribute("d",d === null ? "" :
        `M${X(x-.83)} ${Y(y-.83*d)} L${X(x+.83)} ${Y(y+.83*d)}`);
      svg.setAttribute("aria-label",name+" · x = "+fmt(x)+" → "+fmt(y)+" · "+fields[1]+" "+(d===null?t("不可导","undefined"):fmt(d)));
    }
    return show;
  }

  function start(root, uid) {
    const button = (action,label) => `<button type="button" data-do="${action}">${label}</button>`;
    root.innerHTML = `
      <div class="gl-dock">
        <div class="gl-seek">${button("play","")}<label><b></b>
          <input type="range" step=".05" min="-3" max="3" value="-2"></label>
        </div>
        <div class="gl-settings">
          <label><select aria-label="${t("演示方式","Animation mode")}">
            <option value="probe">${t("扫描输入","Scan x")}</option>
            <option value="fill">${t("逐个累计","Add samples")}</option>
          </select></label>
          <div class="gl-jump"></div>
          <label>${t("另一路","Branch")} b
            <select aria-label="${t("SwiGLU 的另一路输入 b","SwiGLU second input b")}">
              <option value="1">+1</option><option value="0">0</option><option value="-1">−1</option>
            </select>
          </label>
        </div>
      </div>
      <div class="gl-grid"></div>
      <div class="gl-key">${t("虚线为切线，点线连接输入和输出。直方图按各自满批峰值缩放。","Dashes show the tangent. Dots connect input to output. Histograms scale to their own peak in the full batch.")}</div>`;
    const [mode,branch] = root.querySelectorAll("select");
    const play = root.querySelector('[data-do="play"]');
    const grid = root.querySelector('.gl-grid');
    const jump = root.querySelector('.gl-jump');
    const label = root.querySelector(".gl-seek b");
    const range = root.querySelector("input");
    let cards;
    let pausedFor = 0, dir = 1;
    const filling = () => mode.value === "fill";
    function render() {
      const value = Number(range.value);
      const count = filling() ? value : batch.length;
      const x = filling() ? batch[count-1] : value;
      const name = filling() ? count + " / 256" : "x = " + value.toFixed(2).replace("-", "−");
      label.textContent = filling() ? name + "\nx = " + fmt(x) : name;
      range.setAttribute("aria-valuetext", filling() ? name + ", x = " + fmt(x) : name);
      for (const el of jump.children) el.setAttribute("aria-pressed",String(+el.dataset.do === value));
      const counts = hist(batch.slice(0,count),...domain,xBins).bins;
      for (const card of cards) card(x,count,counts);
    }
    function refreshCards() {
      grid.replaceChildren();
      cards = functions(Number(branch.value)).map((m,i) => makeCard(grid,m,i,uid));
      render();
    }
    function resetInput() {
      const fill = filling();
      range.min = fill ? 1 : -3;
      range.max = fill ? 256 : 3;
      range.step = fill ? 1 : .05;
      range.value = fill ? 1 : -2;
      range.setAttribute("aria-label", fill ? t("累计输入个数","Sample count") : t("输入 x","Input x"));
      jump.innerHTML = (fill ? [1,2,32,128,256] : [-2,-1,0,1,2]).map(x => button(x,String(x).replace("-", "−"))).join("");
      pausedFor = 14;
      dir = 1;
    }
    function step() {
      if (pausedFor > 0) { pausedFor--; return; }
      if (filling()) {
        const n = +range.value;
        range.value = n === batch.length ? 1 : n+1;
        if ([1,2,32,128,256].includes(+range.value)) pausedFor = 24;
      } else {
        const next = Math.round(+range.value * 20) + dir;
        if (Math.abs(next) >= 60) dir = next > 0 ? -1 : 1;
        range.value = next/20;
        if (next % 20 === 0) pausedFor = 16;
      }
      render();
    }
    const pause = watch(root,play,step,() => filling()?54:58);
    function position(value) {
      range.value = value;
      dir = +range.value === 3 ? -1 : 1;
      pausedFor = 0;
    }
    function choose(value) {
      pause();
      position(value);
      render();
    }
    jump.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b) choose(+b.dataset.do);
    });
    range.addEventListener("pointerdown",pause);
    range.addEventListener("input",() => choose(+range.value));
    mode.addEventListener("change",() => { pause(); resetInput(); render(); });
    branch.addEventListener("change",() => { pause(); refreshCards(); });
    resetInput();
    refreshCards();
    globalThis.EasyScenes?.register(root, {
      // The probe moves by 0.05. The fill slider counts actual samples.
      read: () => [Math.round(+range.value * (filling() ? 1 : 20)), mode.selectedIndex, branch.selectedIndex],
      valid: ([x, m, b]) => b >= 0 && b < branch.options.length &&
        (m === 0 ? Math.abs(x) <= 60 : m === 1 && x >= 1 && x <= batch.length),
      restore: ([x, m, b]) => {
        pause();
        mode.selectedIndex = m;
        branch.selectedIndex = b;
        resetInput();
        position(filling() ? x : x / 20);
        refreshCards();
      },
    });
  }

  function watch(root, play, tick, delay) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !reduced.matches && !globalThis.EasyMotion?.paused, visible = false, handle;
    function sync() {
      clearInterval(handle);
      play.textContent = playing ? t("暂停","Pause") : t("播放","Play");
      play.dataset.playing = String(playing);
      if (playing && visible && !document.hidden) handle = setInterval(tick, delay());
    }
    function pause() { playing = false; sync(); }
    play.addEventListener("click", () => { playing = !playing; sync(); });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(root);
    document.addEventListener("visibilitychange",sync);
    reduced.addEventListener("change",pause);
    sync();
    return pause;
  }

  function trim(root) {
    const weights = [1,10,100,-1];
    root.innerHTML = `<div class="gl-dock gl-inline">
      <div class="gl-settings"><button type="button"></button>
        <label>${t("第二项","Term 2")} <select><option>+1</option><option>−0.99</option></select></label>
        <div class="gl-jump">${weights.map(v => `<button type="button" value="${v}">w = ${String(v).replace("-","−")}</button>`).join("")}</div>
      </div></div>
      <div class="gl-chain"></div><div class="gl-comparison"></div>
      <p class="gl-explain"></p>`;
    const branch = root.querySelector("select");
    const buttons = root.querySelectorAll('.gl-jump button');
    const chain = root.querySelector(".gl-chain");
    const comparison = root.querySelector(".gl-comparison");
    const explain = root.querySelector(".gl-explain");
    let i = 0;
    function render() {
      const w = weights[i];
      const {units,full,kept,ratio} = contribution(w,branch.selectedIndex===1);
      const value = v => (v/100).toFixed(2).replace("-","−");
      const pct = ratio===null?t("未定义","Undefined"):(ratio*100).toFixed(2)+"%";
      const row = (name,v,lost=false) =>
        `<div class="gl-band ${lost?'gl-lost':''}"><span>${name}</span><div><i style="left:${50+Math.min(0,v)/2}%;width:${Math.abs(v)/2}%"></i></div><b>${value(v)}</b></div>`;
      chain.innerHTML = row("1 × 1",units[0]) + row("1 × ("+value(units[1])+")",units[1])
        + row("0.01 × ("+String(w).replace("-","−")+")",units[2],true);
      comparison.innerHTML = [[t("完整输出","Full"),value(full)],[t("删掉第三项","Drop third"),value(kept)],
        [t("相对误差","Relative error"),pct]].map(([label,v])=>`<span>${label}<b>${v}</b></span>`).join("");
      explain.textContent = ratio===null
        ? t("完整输出正好为零，无法作分母。绝对误差仍为 0.01。","The full output is zero. Relative error has no denominator, but the absolute error is 0.01.")
        : "|"+value(units[2])+"| / |"+value(full)+"| ≈ "+pct;
      buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    }
    const pause = watch(root,root.querySelector("button"),()=>{i=(i+1)%weights.length;render();},()=>3600);
    function choose(j) { pause(); i=j; explain.setAttribute("aria-live","polite"); render(); }
    buttons.forEach((button,j)=>button.addEventListener("click",()=>choose(j)));
    branch.addEventListener("change",()=>choose(i));
    root.querySelector("button").addEventListener("click",()=>explain.removeAttribute("aria-live"));
    render();
    globalThis.EasyScenes?.register(root, {
      read: () => [i, branch.selectedIndex],
      valid: ([j, b]) => j >= 0 && j < weights.length && b >= 0 && b < branch.options.length,
      restore: ([j, b]) => {
        branch.selectedIndex = b;
        choose(j);
      },
    });
  }
  document.querySelectorAll('[data-gallery="trim"]').forEach(trim);

  document.querySelectorAll('[data-gallery="flow"]').forEach(start);
})();
