// Two forecasts on the same five cards as the introduction. No future observations
// enter either fit. A separate distribution is specified for the risk experiment.
(() => {
  const reading = typeof module === "object" ? require("./models.js").reading : EasyAI.reading;

  function forecasts(history) {
    const n = history.length;
    const speed = history.reduce((s, y, i) => s + (i + 1) * y, 0) /
      history.reduce((s, _, i) => s + (i + 1) ** 2, 0);
    const fitted = history.map((_, i) => reading.predict(speed, i));
    const train = fitted.reduce((s, pred, i) => s + (pred - history[i]) ** 2, 0) / n;
    const last = history[n - 1];
    return { fitted, train, line: speed * (n + 1), bend: last + (last - history[n - 2]) };
  }
  const pages = reading.pages;
  const { fitted, train, line, bend } = forecasts(pages);

  function losses(probability, guess) {
    const risk = a => (1 - probability) * (a - line) ** 2 + probability * (a - bend) ** 2;
    const optimum = (1 - probability) * line + probability * bend;
    return { risk: risk(guess), minimum: risk(optimum), optimum, straight: risk(line), broken: risk(bend) };
  }
  if (typeof module === "object") {
    module.exports = { forecasts, losses };
    return;
  }

  const tr = (zh, en) => document.documentElement.lang.startsWith("zh") ? zh : en;
  const fmt = n => String(Number(n.toFixed(4)));
  const button = (label, target) => `<button type="button" data-action="${target}">${label}</button>`;
  const text = (x, y, value, anchor = "middle", part = "") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${part}">${value}</text>`;
  const path = (points, style) =>
    `<polyline points="${points.map(pair => pair.join(",")).join(" ")}" class="${style}"/>`;
  const dot = (x, y, r, style) => `<circle cx="${x}" cy="${y}" r="${r}" class="${style}"/>`;
  const svg = (width, height, caption, content) =>
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${caption}">${content}</svg>`;
  const press = (root, action, state) =>
    root.querySelector(`[data-action="${action}"]`).setAttribute("aria-pressed", String(state));

  // Step only when visible. Direct manipulation always transfers control to the reader.
  function player(root, advance, draw, delay) {
    const play = root.querySelector("[data-action='play']");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, playing = !reduced.matches && !globalThis.EasyMotion?.paused, handle;
    function update() {
      clearInterval(handle);
      play.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
      play.dataset.playing = String(playing);
      play.dataset.active = String(playing);
      if (visible && playing && !document.hidden) handle = setInterval(advance, delay);
    }
    function pause() { playing = false; update(); }
    play.addEventListener("click", () => { playing = !playing; update(); });
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", pause);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(root);
    let width;
    new ResizeObserver(([entry]) => {
      if (width !== entry.contentRect.width) {
        width = entry.contentRect.width;
        draw();
      }
    }).observe(root);
    update();
    draw();
    return pause;
  }

  function initCases(root) {
    const phases = [tr("五张卡片", "Five cards"), tr("比较拟合", "Fit the data"), tr("第六次", "Session six")];
    const answers = [null, line, bend];
    let phase = 1, answer = null;
    root.innerHTML = `
      <div class="fc-toolbar">${button("", "play")}
        <div role="group" aria-label="${tr("选择画面", "View")}">
          ${phases.map((label, i) => button(label, "frame-" + i)).join("")}
        </div>
      </div>
      <div class="fc-plot"></div>
      <div class="fc-cards"></div>
      <div class="fc-answer">
        <strong>${tr("第六次实际读了", "Observed in session six")}</strong>
        <div role="group" aria-label="${tr("选择一种可能的结果", "Choose a possible outcome")}">
          ${answers.map(v => button(v === null ? tr("未知", "Unknown") : v + tr(" 页", " pages"), "answer-" + v)).join("")}
        </div>
      </div>
      <p class="fc-caption"></p>`;
    const plot = root.querySelector(".fc-plot");
    const status = root.querySelector(".fc-caption");
    function draw() {
      const w = Math.max(295, plot.clientWidth);
      const narrow = w < 450;
      const x = i => 34 + (w - 95) * i / 6;
      const y = v => 224 - v * 10.5;
      const final = phase === 2;
      let g = `<rect x="${x(5.5)}" y="22" width="${w - x(5.5) - 6}" height="202" rx="7" class="fc-future"/>`;
      for (let value = 0; value <= 18; value += 3) {
        g += path([[34, y(value)], [w - 8, y(value)]], "fc-grid") + text(25, y(value) + 4, value, "end");
      }
      g += text(12, 16, tr("页数", "Pages"), "start") + text(x(6), 16, tr("未见", "Unseen"), "middle", "fc-em");
      for (let t = 1; t <= 6; t++) g += text(x(t), 244, t);
      g += text(x(3.5), 265, tr("阅读时间（分钟）", "Time spent reading (minutes)"));
      if (phase >= 1) {
        g += path([[x(0),y(0)], [x(5), y(fitted[4])]], "fc-line");
        g += path(pages.map((v,i) => [x(i+1),y(v)]), "fc-bend");
        pages.forEach((v,i) => {
          const guess = fitted[i];
          if (v !== guess) {
            // Offset the brackets so a small residual never hides behind the point markers.
            const right = x(i+1) + 10;
            g += path([[right-3,y(guess)], [right,y(guess)], [right,y(v)], [right-3,y(v)]], "fc-error");
            g += dot(x(i+1), y(guess), 3.3, "fc-hollow");
          }
        });
      }
      if (final) {
        for (const [value,last,name] of [[line,fitted[4],"line"], [bend,pages[4],"bend"]]) {
          g += path([[x(5), y(last)], [x(6), y(value)]], "fc-" + name + " fc-extrapolate");
          g += dot(x(6), y(value), 4.8, "fc-end fc-" + name);
          g += text(x(6)+12, y(value)+5, value, "start", "fc-bold fc-txt-" + name);
        }
      } else {
        g += text(x(6), y(13), "?", "middle", "fc-unknown");
      }
      pages.forEach((v,i) => {
        g += dot(x(i+1), y(v), 4.8, "fc-data");
        g += text(x(i+1), y(v) - (narrow ? 19 : 18), v, "middle", "fc-bold");
      });
      if (final && answer !== null) {
        g += dot(x(6), y(answer), 9, "fc-result");
        g += dot(x(6), y(answer), 3.2, "fc-data");
      }
      const landed = final && answer !== null;
      const hint = phase === 0
        ? tr("前五次各有一个观察值。第六次只有时长。", "Each of the first five sessions has an observed count. Only the duration is known for the sixth.")
        : phase === 1
        ? tr("折线穿过全部实心点。四个橙色小括号各高 1 页，标出直线的误差。", "The broken line passes through every dot. Each orange bracket marks a one-page error in the straight line.")
        : !landed
        ? tr("虚线是两种预测。选一个可能的真实结果，看哪个猜测更近。", "Dashes extend both forecasts. Choose a possible outcome to compare them.")
        : (answer === line
          ? tr("直线猜对了。折线在训练中全对，这次却多猜 3 页。", "The straight line wins. The perfect training fit overshoots by three pages.")
          : tr("折线猜对了。五次训练记录没变，获胜的规则却变了。", "The broken line wins. The training cards stayed the same while the winner changed."));
      plot.innerHTML = svg(w, 280, hint, g);
      const caption = landed ? tr("第六次平方误差", "Squared test error") : tr("训练均方误差", "Training MSE");
      const metric = (name, title, error, forecast) =>
        `<div class="fc-${name}"><b>${title}</b><span>${caption} <strong>${phase === 0 ? "—" : fmt(landed ? (forecast-answer)**2 : error)}</strong></span></div>`;
      root.querySelector(".fc-cards").innerHTML = metric("straight",tr("直线", "Straight"), train,line)
        + metric("broken", tr("折线", "Broken"),0,bend);
      status.textContent = hint;
      phases.forEach((_, i) => press(root,"frame-" + i,phase===i));
      answers.forEach(v => press(root,"answer-" + v,answer===v));
    }
    function show(i, outcome=null) { phase=i; answer=outcome; draw(); }
    const pause = player(root, () => show((phase+1)%3), draw, 3700);
    root.addEventListener("click", event => {
      const action = event.target.closest("button")?.dataset.action;
      if (!action || action==="play") return;
      pause();
      status.setAttribute("aria-live", "polite");
      if (action.startsWith("frame-")) show(Number(action.slice(6)));
      else show(2,action==="answer-null"?null:Number(action.slice(7)));
    });
    globalThis.EasyScenes?.register(root, {
      read: () => [phase, answers.indexOf(answer)],
      valid: ([i,a]) => i>=0 && i<phases.length && a>=0 && a<answers.length && (i===2 || a===0),
      restore: ([i,a]) => { pause(); show(i,answers[a]); },
    });
    root.querySelector('[data-action="play"]').addEventListener('click', () => status.removeAttribute("aria-live"));
  }

  function initRisk(root) {
    root.innerHTML = `
      <div class="fc-toolbar">${button("", "play")}<label>
        ${tr("读到 15 页的概率", "Probability of 15 pages")}
        <input name="probability" min="0" max="100" step="1" value="50" type="range">
        <b class="fc-prob"></b>
      </label></div>
      <div class="fc-presets">${[0,25,50,75,100].map(p => button(p+"%", "p-"+p)).join("")}</div>
      <div class="fc-plot"></div>
      <div class="fc-slider">
        <label>${tr("我的预测", "My guess")}
          <input name="estimate" type="range" min="11" max="16" step="0.01" value="12">
          <b class="fc-estimate"></b>
        </label>
        ${button(tr("移到最低点", "Go to minimum"),"best")}
      </div>
      <div class="fc-cards"></div>
      <p class="fc-caption"></p>`;
    const plot=root.querySelector(".fc-plot");
    const probability=root.querySelector('[name="probability"]');
    const guess=root.querySelector('[name="estimate"]');
    const summary=root.querySelector(".fc-caption");
    function draw() {
      const p=Number(probability.value)/100, a=Number(guess.value);
      const s=losses(p, a);
      root.querySelector(".fc-prob").textContent=probability.value + "%";
      root.querySelector(".fc-estimate").textContent=a.toFixed(2);
      probability.setAttribute("aria-valuetext", probability.value + "%");
      guess.setAttribute("aria-valuetext", fmt(a)+tr(" 页，平均损失 ", " pages, average loss ")+fmt(s.risk));
      for (const j of [0,25,50,75,100]) press(root,"p-"+j, Number(probability.value)===j);
      const width=Math.max(plot.clientWidth,295);
      const x=v=>37+(width-62)*(v-11)/5, y=v=>211-10.5*v;
      let g = text(13,18,tr("平均平方损失", "Mean squared loss"),"start");
      for (let i=11;i<=16;i++) g+=text(x(i),232,i);
      for (let j=0;j<=16;j+=4) {
        g+=text(28,y(j)+4,j,"end")+path([[37,y(j)],[width-19,y(j)]],"fc-grid");
      }
      g+=text(width/2,253,tr("预测页数", "Predicted pages"));
      g+=path(Array.from({length:101},(_,i)=>[x(11+i/20),y(losses(p,11+i/20).risk)]),"fc-line");
      g+=path([[x(s.optimum),211],[x(s.optimum),y(s.minimum)]],"fc-bend fc-extrapolate");
      g+=dot(x(s.optimum),y(s.minimum),6,"fc-end fc-bend");
      g+=path([[x(a),211],[x(a),y(s.risk)]],"fc-gap");
      g+=dot(x(a),y(s.risk),8,"fc-result");
      // Stacking the labels on one line avoids near-overlaps at the optimum.
      const gap=Math.max(0,s.risk-s.minimum);
      const caption=tr("预测 ", "Prediction ") + fmt(a) + tr(" 页，平均损失 ", " pages, mean loss ") + fmt(s.risk)
        + tr("。最低点在 ", ". Minimum at ") + fmt(s.optimum) + tr(" 页。", " pages.");
      plot.innerHTML=svg(width,266,caption,g);
      const metric=(cls,label,value)=>`<div class="fc-${cls}"><b>${label}</b> <strong>${fmt(value)}</strong></div>`;
      root.querySelector(".fc-cards").innerHTML=metric("own",tr("我的平均损失", "My mean loss"),s.risk)
        +metric("broken",tr("最低平均损失", "Minimum mean loss"),s.minimum);
      summary.textContent=tr("青点在 ", "The teal point is at ") + fmt(s.optimum)
        + tr(" 页。", " pages. ") + (gap<1e-9 ? tr("橙圈和青点重合，已达到最低损失。","The orange ring is on the minimum.")
          : tr("把橙圈移到青点，平均损失能再减少 ","Move the orange ring there to reduce mean loss by ")
            + fmt(gap) + tr("。","."));
    }
    let delta=25;
    const pause=player(root,()=>{
      const p=Number(probability.value);
      if(p===100)delta=-25;
      if(p===0)delta=25;
      probability.value=Math.min(100,Math.max(0,p+delta));
      draw();
    },draw,3400);
    globalThis.EasyScenes?.register(root, {
      read: () => [Number(probability.value), Math.round(100*Number(guess.value))],
      valid: ([p,a]) => p>=0 && p<=100 && a>=1100 && a<=1600,
      restore: ([p,a]) => {
        pause();
        probability.value=p;
        guess.value=a/100;
        draw();
      },
    });
    root.querySelectorAll("input").forEach(input=>{
      input.addEventListener("pointerdown",pause);
      input.addEventListener("input",()=>{pause();draw();});
    });
    root.addEventListener("click", event=>{
      const action=event.target.closest("button")?.dataset.action;
      if (!action||action==="play") return;
      pause();
      if (action==="best") guess.value=losses(Number(probability.value)/100,0).optimum.toFixed(2);
      else probability.value=Number(action.slice(2));
      draw();
    });
  }

  document.querySelectorAll('[data-forecast="cases"]').forEach(initCases);
  document.querySelectorAll('[data-forecast="risk"]').forEach(initRisk);
})();
