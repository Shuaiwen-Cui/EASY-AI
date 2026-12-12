// Fit pages = w × minutes. Interpolate between discrete gradient steps for playback.
(() => {
  const root = document.querySelector("[data-reading]");
  if (!root) return;
  const tr = (zh, en) => document.documentElement.lang.startsWith("zh") ? zh : en;
  const { pages, predict, loss } = EasyAI.reading;
  const X = (minutes) => 36 + minutes * 79;
  const Y = (count) => 234 - 14 * count;
  const label = tr("每分钟预测页数", "Predicted pages per minute");
  root.innerHTML = `
    <div class="fit-legend">
      <span>${tr("实际页数", "Observed")}</span><span>${tr("模型预测", "Prediction")}</span><span>${tr("误差", "Error")}</span>
    </div>
    <svg viewBox="0 0 478 285" role="img" aria-label="${tr("直线预测阅读页数，橙色线段表示预测与实际的距离。", "Reading time versus pages. Orange segments show the gaps between predictions and observations.")}">
      <defs>
        <linearGradient id="fit-fill" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#4ee6ce" stop-opacity=".16"/><stop offset="1" stop-color="#4ee6ce" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${[0,3,6,9,12,15].map(y=>`<path d="M36 ${Y(y)}H460" class="fit-grid"/><text x="25" y="${Y(y)+5}" text-anchor="end">${y}</text>`).join("")}
      ${pages.map((_,i)=>`<path d="M${X(i+1)} 24V234" class="fit-grid"/><text x="${X(i+1)}" y="255" text-anchor="middle">${i+1}</text>`).join("")}
      <text x="37" y="14">${tr("页数", "Pages")}</text>
      <text x="242" y="277" text-anchor="middle">${tr("时间（分钟）", "Time (min)")}</text>
      <path d="M36 24V234H460" fill="none" stroke="#b7bde6" stroke-opacity=".52" />
      <path class="fit-fill" fill="url(#fit-fill)"/>
      <path class="fit-line" fill="none" stroke="#54f2d4" stroke-width="3.8" stroke-linecap="round"/>
      ${pages.map((y,i)=>`<g transform="translate(${X(i+1)} 0)">
        <line class="fit-gap" y1="${Y(y)}" stroke="#ffac6b" stroke-width="3" stroke-dasharray="4 3"/>
        <circle class="fit-prediction" r="4" stroke="#54f2d4" stroke-width="2" fill="#1d2550"/>
        <circle cy="${Y(y)}" r="10" fill="#fff" opacity=".13"/>
        <circle cy="${Y(y)}" r="5.6" fill="#fff" stroke="#35365c" stroke-width="1.5"/>
        <text x="12" y="${Y(y)-9}" class="fit-observation">${y}</text>
      </g>`).join("")}
    </svg>
    <div class="fit-numbers">
      <span>${tr("阅读速度", "Pages/min")} <strong></strong>${tr(" 页/分", "")}</span>
      <span>${tr("均方误差", "Mean squared error")} <strong></strong></span>
    </div>
    <div class="fit-slider"><button type="button"></button>
      <input type="range" min="0" max="3" step="0.01" list="fit-speeds" aria-label="${label}">
      <datalist id="fit-speeds"><option value="1"></option><option value="2"></option></datalist>
      <button type="button">${tr("复位", "Reset")}</button>
    </div>`;
  const range = root.querySelector("input");
  const [toggle, reset] = root.querySelectorAll("button");
  const [speed, mse] = root.querySelectorAll("strong");
  const area = root.querySelector(".fit-fill");
  const line = root.querySelector(".fit-line");
  const gaps = root.querySelectorAll(".fit-gap");
  const predictions = root.querySelectorAll(".fit-prediction");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !motion.matches && !globalThis.EasyMotion?.paused, visible = false, frame = 0, last = 0;
  let origin = 0.5, progress = 0, weight = origin;
  function render(w) {
    weight = Math.round(w * 100) / 100;
    range.value = weight;
    speed.textContent = weight.toFixed(2);
    mse.textContent = loss(weight).toFixed(2);
    range.setAttribute("aria-valuetext", speed.textContent + tr(" 页/分，均方误差 ", " pages/min, mean squared error ") + mse.textContent);
    const d = `M36 234L${X(5.3)} ${Y(weight*5.3)}`;
    area.setAttribute("d", d + "V234Z");
    line.setAttribute("d", d);
    gaps.forEach((gap, i) => {
      const y = Y(predict(weight, i));
      gap.setAttribute("y2", y);
      predictions[i].setAttribute("cy", y);
    });
  }
  function step(w) {
    const next = EasyAI.reading.step(w);
    // Keep the unrounded weight for the next step until the display reaches 2.00.
    return Math.abs(next - 2) < 0.005 ? 2 : next;
  }
  function advance(now) {
    if (last) progress += Math.min(80, now - last);
    last = now;
    // Pause between updates and hold the minimum long enough to read it.
    if (progress > (origin === 2 ? 3200 : 1880)) {
      origin = origin === 2 ? 0.5 : step(origin);
      progress = 0;
    }
    const t = Math.min(1, Math.max(0, (progress - 470) / 960));
    const next = step(origin);
    const value = origin + (next - origin) * t * t * (3 - 2 * t);
    if (Math.round(value * 100) !== Math.round(weight * 100)) render(value);
    frame = requestAnimationFrame(advance);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    toggle.textContent = playing ? tr("暂停", "Pause") : tr("播放", "Play");
    toggle.dataset.playing = String(playing);
    if (visible && playing && !document.hidden) frame = requestAnimationFrame(advance);
  }
  function seek(w) {
    playing = false;
    origin = w;
    progress = 0;
    render(w);
    sync();
  }
  toggle.onclick = () => { playing = !playing; sync(); };
  range.onpointerdown = () => seek(weight);
  range.oninput = () => seek(Number(range.value));
  reset.onclick = () => seek(0.5);
  motion.addEventListener("change", () => seek(weight));
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(root);
  render(origin);
  sync();
})();
