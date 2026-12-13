// A single split on six sorted training rows. All credits use summed losses.
(() => {
  const range=n=>Array.from({length:n},(_,i)=>i);
  const total=xs=>xs.reduce((s,x)=>s+x,0);
  const fmt=(x,d=2)=>(Math.abs(x)<1e-10?0:x).toFixed(d).replace("-","−");
  function rows(flat=false) {
    return [.2,.8,.6,.1,.4,.9].map((old,i)=>{
      const p=flat ? .5 : old, y=+(i<3);
      return {x:i+1, y, p, g:p-y, h:p*(1-p)};
    });
  }
  function leaf(data, lam=0, residual=false) {
    const G=total(data.map(x=>x.g)), H=residual?data.length:total(data.map(x=>x.h));
    const w=-G/(H+lam);
    return {G,H,w,credit:-G*w/2};
  }
  function split(k, data=rows(), lam=0, residual=false, gamma=0) {
    const [left,right,parent]=[data.slice(0,k),data.slice(k),data].map(xs=>leaf(xs,lam,residual));
    return {k,left,right,parent,gain:left.credit+right.credit-parent.credit-gamma};
  }
  // Two examples of opposite labels start at one common logit z.
  function step(p,eta) {
    const z=Math.log(p/(1-p)), G=2*p-1, H=2*p*(1-p);
    const w=-G/H, d=eta*w;
    const loss=a=>Math.log1p(Math.exp(-a))+Math.log1p(Math.exp(a));
    return {z,G,H,w,opt:-z/w,eta,now:z+d,p:1/(1+Math.exp(-z-d)),
      base:loss(z),actual:loss(z+d),pred:loss(z)+G*d+H*d*d/2};
  }
  function frame(kind,tick,mode,t) {
    if (kind==="rows") {
      const data=rows(mode===1), {left,right}=split(tick,data);
      const head=t(["位置","真值","预测","斜率","曲率"],["Index","Label","Prob.","Slope","Curve"]);
      const sheet=["x","y","p","g","h"].map((key,i)=>
        `<div class="bst-row"><span>${head[i]} <b>${key}</b></span>`+
        data.map((r,j)=>`<span class="bst-${j<tick?"l":"r"}${j===tick?" bst-border":""}">${fmt(r[key],[0,0,1,1,2][i])}</span>`).join("")+"</div>"
      ).join("");
      const note=t("向左或向右拖一格，留意哪一列换了组。","Move one notch and watch which column changes sides.");
      const summaries=[left,right].map(({G,H},i)=>`<div class="bst-${i?"r":"l"}">
        <strong>${i?t("右叶","Right"):t("左叶","Left")} · ${i?tick+1:1}–${i?6:tick}</strong>
        <div>G = ${fmt(G)}</div><div>H = ${fmt(H)}</div></div>`).join("");
      return {html:`<div class="bst-sheet">${sheet}</div>
          <div class="bst-branches" aria-hidden="true"><i></i><i></i></div>
          <div class="bst-pair">${summaries}</div><div class="bst-note">${note}</div>`,
        status:[left,right].map(({G,H})=>"G = "+fmt(G)+", H = "+fmt(H)).join(". ")};
    }
    if (kind==="gain") {
      const data=rows(), choices=range(5).map(i=>split(i+1,data,mode===2?1:0,mode===0));
      const {left,right}=choices[tick-1];
      const best=choices.reduce((a,b)=>a.gain>b.gain?a:b);
      const winner=t("本列最大","Best in column")+" · k = "+best.k;
      const bars=choices.map(({k,gain})=>
        `<div class="bst-bar${k===tick?" bst-here":""}"><b>${k===best.k?"★ ":""}${k}</b>
          <div><i style="width:${100*gain/best.gain}%"></i></div>
          <span>${fmt(gain,4)}</span></div>`).join("");
      const stats=[left,right].map(({w},i)=>`<div class="bst-${i?"r":"l"}">${i?t("右","Right"):t("左","Left")} w = ${fmt(w,3)}</div>`).join("");
      const note=mode===0?t("叶子输出平均残差。","Leaf values are mean residuals."):
        t("两边分别取 −G / (H + λ)。","Both sides use −G / (H + λ).");
      return {html:`<div class="bst-title">${winner}</div><div class="bst-bars">${bars}</div>
        <div class="bst-pair">${stats}</div><div class="bst-note">${note}</div>`,
        status:winner+". "+t("当前增益","Selected gain")+" "+fmt(choices[tick-1].gain,4)+", w = "+fmt(left.w,3)+", "+fmt(right.w,3)};
    }
    const p=[.95,.8,.6][mode];
    const point=step(p,tick/20);
    const {base,actual,pred,opt}=point;
    const seq=range(101).map(i=>step(p,i/100));
    const top=Math.max(base,seq[100].actual), bottom=seq[100].pred;
    const x=u=>34+238*u, y=v=>17+124*(top-v)/(top-bottom);
    const curve=(className,field)=>`<path class="${className}" d="M${seq.map(f=>x(f.eta)+","+y(f[field])).join(" L")}"/>`;
    const rule=(v,label)=>`<path class="bst-grid" d="M34 ${y(v)}H272"/><text x="30" y="${y(v)+4}" text-anchor="end">${label}</text>`;
    const u=x(point.eta);
    const real=t("真实损失","True loss"), approx=t("二次近似","Quadratic");
    const info=`${real} ${fmt(actual,4)}. ${approx} ${fmt(pred,4)}.`;
    const plot=`<svg viewBox="0 0 286 168" role="img" aria-label="${info}">
      ${rule(top,fmt(top,mode===2?2:1))}${rule(bottom,fmt(bottom,mode===2?2:1))}
      ${rule(base===top?(top+bottom)/2:base,fmt(base===top?(top+bottom)/2:base,mode===2?2:1))}
      <path class="bst-guide" d="M${x(opt)} 10V148"/><path class="bst-pin" d="M${u} 11V148"/>
      ${curve("bst-est","pred")}${curve("bst-real","actual")}
      <rect x="${u-4}" y="${y(pred)-4}" class="bst-sq" width="8" height="8"/>
      <circle cx="${u}" cy="${y(actual)}" r="4.2" class="bst-dot"/>
      ${[0,.25,.5,.75,1].map(v=>`<text x="${x(v)}" y="163" text-anchor="middle">${v}</text>`).join("")}
      <text x="13" y="163">η</text></svg>`;
    const note=t("竖虚线处真实损失最低","True loss is lowest at the dashed line")+" · η ≈ "+fmt(opt,3);
    return {html:`<div class="bst-plot">${plot}</div><div class="bst-pair">
      <div class="bst-l">● ${real}<strong>${fmt(actual,4)}</strong></div>
      <div class="bst-r">■ ${approx}<strong>${fmt(pred,4)}</strong></div></div>
      <div class="bst-prob">${t("新概率","New probability")} ${fmt(point.p,4)} · w = ${fmt(point.w,2)}</div>
      <div class="bst-note">${note}</div>`,status:info+" "+note};
  }
  if (typeof module!=="undefined") module.exports={rows,leaf,split,step,frame};
  if (typeof document==="undefined") return;
  const t = (zh,en)=>document.documentElement.lang.startsWith("zh") ? zh : en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function mount(root) {
    const kind=root.dataset.boost;
    const [title, options, min, max, start, initial] = {
      rows: [t("把六行分开","Group six rows"),t(["已有预测","初始概率 0.5"],["Current model","All at 0.5"]),1,5,3,0],
      gain: [t("五种切法","Five cuts"),t(["残差","二阶 · λ = 0","二阶 · λ = 1"],["Residual","Newton · λ = 0","Newton · λ = 1"]),1,5,5,1],
      step: [t("一步走多远","Step length"),["p = 0.95","p = 0.8","p = 0.6"],0,20,6,0],
    }[kind];
    const stepName=kind==="step" ? "η" : "k";
    let tick=start, mode=initial;
    let playing=!reduced.matches && !globalThis.EasyMotion?.paused;
    let visible=false, timer;
    const button=(key,txt)=>`<button type="button" class="bst-${key}">${txt}</button>`;
    root.innerHTML=`<div class="bst-head"><strong>${title}</strong><div>
      ${button("play","")}${button("reset",t("复位","Reset"))}</div></div>
      <div class="bst-options" role="group" aria-label="${title}">${options.map(s=>button("mode",s)).join("")}</div>
      <div class="bst-scene"></div>
      <div class="bst-tools">${button("prev","−")}<label><span></span>
        <input type="range" min="${min}" max="${max}" step="1" aria-label="${stepName}"></label>${button("next","+")}</div>
      <span role="status" aria-live="polite" class="bst-status"></span>`;
    const q=s=>root.querySelector(".bst-"+s), buttons=s=>Array.from(root.querySelectorAll(".bst-"+s));
    const play=q("play"), input=root.querySelector("input");
    const modes=buttons("mode");
    const speak=q("status");
    const prev=q("prev"), next=q("next");
    prev.setAttribute("aria-label",t("上一步","Back one step"));
    next.setAttribute("aria-label",t("下一步","Forward one step"));
    function show(announce=false) {
      input.value=tick;
      const stepText=stepName+" = "+(kind==="step" ? fmt(tick/20) : tick);
      input.setAttribute("aria-valuetext",stepText);
      root.querySelector("label span").textContent=stepText;
      prev.setAttribute("aria-disabled", String(tick===min));
      next.setAttribute("aria-disabled", String(tick===max));
      const f=frame(kind,tick,mode,t);
      q("scene").innerHTML=f.html;
      modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===mode)));
      if (announce) speak.textContent=stepText+". "+f.status;
    }
    function sync() {
      clearInterval(timer);
      play.textContent=playing ? t("暂停","Pause") : t("播放","Play");
      play.dataset.playing=String(playing);
      const active=visible && playing && !document.hidden;
      root.classList.toggle("bst-running",active);
      if (active) timer=setInterval(()=>{
        tick=tick<max ? tick+1 : min;
        show();
      },kind==="step"?850:2650);
    }
    function pause() { playing=false;sync(); }
    function manual(n) { pause(); tick=Math.min(max,Math.max(min,n)); show(true); }
    play.onclick=()=>{playing=!playing;sync();};
    q("reset").onclick=()=>{mode=initial;manual(start);};
    input.onpointerdown=pause;
    input.oninput=()=>manual(Number(input.value));
    prev.onclick=()=>manual(tick-1);
    next.onclick=()=>manual(tick+1);
    modes.forEach((b,i)=>b.onclick=()=>{mode=i;manual(tick);});
    root.addEventListener("focusin",e=>{if(e.target!==play && playing) pause();});
    reduced.addEventListener("change",pause);
    document.addEventListener("visibilitychange",sync);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(root);
    show();sync();
    globalThis.EasyScenes?.register(root,{
      read:()=>[tick,mode],
      valid:([n,m])=>n>=min && n<=max && m>=0 && m<options.length,
      restore([n,m]) { mode=m; manual(n); }
    });
  }
  document.querySelectorAll("[data-boost]").forEach(mount);
})();
