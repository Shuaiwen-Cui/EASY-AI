// A 2D rotation, then two independent pairs. Scores are computed from vectors.
(() => {
  "use strict";
  const pi=Math.PI, tau=2*pi;
  const dots=(x,y)=>x[0]*y[0]+x[1]*y[1];
  const unit=a=>[Math.cos(a),Math.sin(a)];
  const rotate=([x,y],a)=>{
    const [c,s]=unit(a);
    return [x*c-y*s,x*s+y*c];
  };
  const gaps=[0,1,2,4,8];
  const toy=[pi/2,pi/8];
  const rates={
    bands:[[pi/2,pi/2],toy,[1,0.01]],
    extend:[toy,[pi/8,pi/32],[pi/2,pi/32]],
  };
  function phase(n,g,turn) {
    const m=n+g, a=m*pi/4, b=n*pi/4+turn*pi/2;
    const query=unit(a), key=rotate(unit(turn*pi/2),n*pi/4);
    return {m,a,b,diff:b-a,dot:dots(query,key)};
  }
  function pair(g,omega) {
    const cos=omega.map(w=>dots(rotate([1,0],w*g),[1,0]));
    return {cos,score:(cos[0]+cos[1])/2};
  }
  const series=(k,mode)=>Array.from({length:k==="bands"?17:33},
    (_,g)=>pair(g,rates[k][mode]).score);
  function best(scores) {
    const maximum=Math.max(...scores.slice(1));
    return scores.flatMap((s,i)=>i>0 && Math.abs(s-maximum)<1e-12?[i]:[]);
  }
  const fmt=(z,d=4)=>String(+z.toFixed(d)).replace("-","−");
  const label=(x,y,v,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${v}</text>`;
  const line=(a,b,c,d,style="rule")=>`<path d="M${a} ${b}L${c} ${d}" class="rp-${style}"/>`;
  const circle=(x,y,r,style)=>`<circle cx="${x}" cy="${y}" r="${r}" class="rp-${style}"/>`;
  const tag=(v,name)=>`<span class="rp-tag rp-${name}">${v}</span>`;
  const card=(title,art,legend,desc)=>`<div class="rp-card"><b>${title}</b>
    <svg viewBox="0 0 292 202" role="img" aria-label="${title}. ${desc}">${art}</svg>
    <div>${legend}</div></div>`;
  const pairHTML=(l,r)=>`<div class="rp-pair">${l}${r}</div>`;
  const readings=(...values)=>`<div class="rp-outputs">${values.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join("")}</div>`;

  // Mathematical angles are counterclockwise: invert the SVG y coordinate.
  const onCircle=(x,y,r,a)=>[x+r*Math.cos(a),y-r*Math.sin(a)];
  function dial(x,y,r) {
    let g=`<circle class="rp-dial" cx="${x}" cy="${y}" r="${r}"/>`;
    g+=line(x-r-5,y,x+r+5,y)+line(x,y-r-5,x,y+r+5);
    for(let i=0;i<16;i++){
      const a=i*pi/8;
      g+=line(...onCircle(x,y,r-(i%2 ? 3 : 6),a),...onCircle(x,y,r,a),"notch");
    }
    return g;
  }
  function hand(x,y,r,a,style,tip) {
    const [u,v]=onCircle(x,y,r,a);
    let g=line(x,y,u,v,style);
    if(tip==="arrow") {
      for(const sign of [-1,1])
        g+=line(u,v,...onCircle(u,v,13,a+pi+sign*.64),style);
    } else g+=circle(u,v,6.4,tip);
    return g;
  }
  function clock(a,b,guide=false) {
    const x=146,y=96,R=74;
    let g=dial(x,y,R);
    const base=g;
    g="";
    const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const end=onCircle(x,y,39,b);
    if(Math.abs(d)>1e-6) {
      const [u,v]=onCircle(x,y,39,a);
      g+=`<path class="rp-sector" d="M${x} ${y} L${u} ${v} A39 39 0 0 ${d<0?1:0} ${end[0]} ${end[1]}Z"/>`;
    }
    if(guide){
      const [kx,ky]=onCircle(x,y,R,b);
      g+=line(kx,ky,kx,y,"focus")+line(x,y,kx,y,"project");
    }
    const labels=guide
      ? label(x-R,193,"−1")+label(x,193,"0")+label(x+R,193,"1")
      : label(x,13,"90°")+label(x+R+18,y+4,"0°")+label(x-R-22,y+4,"180°")+label(x,193,"270°");
    g+=hand(x,y,R,a,"primary","arrow")+hand(x,y,R,b,"blue","ball");
    g+=circle(x,y,3.5,"mark");
    return base+labels+(guide?g+circle(x+R*Math.cos(b),y,3.6,"seed"):`<g class="rp-hands">${g}</g>`);
  }
  function turnView(n,index,turn,t) {
    const g=gaps[index], {m,a,b,diff,dot}=phase(n,g,turn);
    const degrees=fmt(diff*180/pi,1)+"°";
    const status=`m = ${m}, n = ${n}, Δ = ${degrees}, Q · K = ${fmt(dot)}`;
    const left=card(t("按各自的位置旋转","Rotate by position"),clock(a,b),
      tag("Q · m = "+m,"chosen")+tag("K · n = "+n,"cool"),status);
    const right=card(t("把 Q 转回原位","Undo the query rotation"),clock(0,diff,true),
      tag(t("K 的水平投影","Horizontal part of K"),"warm"),status);
    const html=pairHTML(left,right)+readings([t("间隔 g","Gap g"),g],[t("角差 Δ","Angle Δ"),degrees],[t("点积","Dot product"),fmt(dot)]);
    const caption=turn ?
      t("键 K 出发时已领先 90°。就算间隔不变，换内容也会改变夹角。","K starts 90° ahead. Changing content can change the angle even when the gap stays fixed.") :
      t("向后平移两个词。左边两根指针一起转，右边把共同的转动消去，橙点横坐标就是点积。","Shift both tokens. The left hands turn together. Undo the common rotation on the right. The orange dot gives the dot product.");
    return {html,caption,status};
  }

  function twin(gap,speeds,t) {
    let g="";
    for(const [i,omega] of speeds.entries()){
      const x=76+i*140,y=92,r=52;
      const a=-gap*omega,[kx,ky]=onCircle(x,y,r,a);
      g+=label(x,18,`ω${i+1} = ${fmt(omega,3)}`)+dial(x,y,r);
      g+=line(kx,ky,kx,y,"focus")+line(x,y,kx,y,"project");
      g+=hand(x,y,r,0,"primary","arrow")+hand(x,y,r,a,"blue","ball");
      g+=circle(x,y,2.6,"mark")+circle(kx,y,3.5,"seed");
      g+=label(x,169,fmt(a/tau,3)+t(" 圈"," turns"));
      g+=label(x,191,"cos = "+fmt(Math.cos(a)));
    }
    return g;
  }
  function plot(scores,gap,extended) {
    const end=scores.length-1, x=i=>30+245*i/end, y=v=>93-v*72;
    let g=extended?`<rect class="rp-sector" x="30" y="14" width="${x(8)-30}" height="158" rx="4"/>`:"";
    for(const v of [-1,0,1])g+=line(30,y(v),275,y(v))+label(22,y(v)+4,fmt(v),"end");
    for(let i=0;i<=end;i+=end/4)g+=line(x(i),14,x(i),172)+label(x(i),190,i);
    g+=line(x(gap),13,x(gap),172,"cursor");
    const peaks=best(scores);
    scores.forEach((v,i)=>{
      if(i)g+=line(x(i-1),y(scores[i-1]),x(i),y(v),"blue");
      g+=circle(x(i),y(v),2.85,"ball");
    });
    for(const i of peaks)g+=circle(x(i),y(scores[i]),7,"halo");
    return g+circle(x(gap),y(scores[gap]),5,"seed");
  }
  function bandView(g,kind,mode,t) {
    const extended=kind==="extend",omega=rates[kind][mode];
    const scores=series(kind,mode), {cos,score}=pair(g,omega), peaks=best(scores);
    const status=`g = ${g}, cos = (${cos.map(v=>fmt(v)).join(", ")}), S = ${fmt(score)}`;
    const left=card(t("抵消共同旋转后","After undoing the rotation"),twin(g,omega,t),
      tag(t("角速度 · 弧度 / 格","Rates in radians per step"),"cool"),status);
    const right=card(t("间隔 g 与分数 S","Score S by gap g"),plot(scores,g,extended),
      tag(t("当前","Now"),"warm")+tag(t("非零间隔最高分","Best nonzero gap"),"chosen"),
      status+", "+t("非零间隔最高分出现在 ","Best other gap at ")+peaks.join(", "));
    const html=pairHTML(left,right)+readings(
      ["S(1)",fmt(scores[1])],["S("+g+")",fmt(score)],[t("最像起点的 g","Best g > 0"),peaks.join(", ")]);
    const caption=extended ?
      t(["浅色区是旧范围。试 16 和 32，大圈标出的远处也拿到了满分。","两个速度都除以 4。比较第 0 格和第 1 格，相邻两格现在更难分开。","只把慢针减速。第 1 格又容易分了，试试快针刚好转一圈的第 4 格。"],
        ["Shading marks the old range. Try 16 and 32. The rings mark distant perfect matches.","Divide both rates by four. Compare gaps 0 and 1. Neighbors now score nearly the same.","Slow only the slower hand. Gap 1 is easier to tell apart. Try gap 4, one full fast turn."])[mode] :
      t(["两对分量同速，每隔 4 格一起归位。","第 4 格快针归位，慢针才走了四分之一圈。走到第 16 格再看。","这次用论文的四维频率。第 16 格，慢针只转了 0.16 弧度。"],
        ["Both pairs turn at the same rate. They reset together every four steps.","At gap 4 the fast hand is back, the slow hand only a quarter turn along. Check gap 16.","Try the paper’s four-dimensional rates. At gap 16 the slow hand has moved only 0.16 radians."])[mode];
    return {html,caption,status};
  }
  if(typeof module!=="undefined")module.exports={dots,unit,rotate,gaps,rates,phase,pair,series,best,turnView,bandView};
  if(typeof document==="undefined")return;
  const tr=(zh,en)=>document.documentElement.lang.startsWith("zh")?zh:en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function mount(root) {
    const kind=root.dataset.rope;
    const turning=kind==="turn",extended=kind==="extend";
    const title=turning?tr("两根指针一起转","Rotate both hands"):extended?tr("拉长刻度","Stretch the scale"):tr("两个频率","Two frequencies");
    const name=turning?tr("键位置 n","Key n"):tr("间隔 g","Gap g");
    const max=turning?8:extended?32:16;
    const first=turning?0:extended?16:4;
    const preset=turning?2:extended?0:1;
    let tick=first,mode=preset,turn=0;
    let visible=false,playing=!reduced.matches&&!globalThis.EasyMotion?.paused,timer;
    const button=(id,txt)=>`<button type="button" class="rp-${id}">${txt}</button>`;
    const group=(id,what,opts)=>`<div class="rp-options" role="group" aria-label="${what}"><span>${what}</span>${opts.map(s=>button(id,s)).join("")}</div>`;
    const modes=turning?gaps:extended?tr(["原速","都 ÷ 4","只慢针 ÷ 4"],["Original","Both ÷ 4","Slow only ÷ 4"]):
      tr(["同速","快慢两针","论文频率"],["Same rate","Fast + slow","Paper rates"]);
    const initial=turning?[0,1,2,4,8]:extended?[0,1,4,8,16,32]:[0,1,4,8,12,16];
    root.setAttribute("role","group");
    root.setAttribute("aria-label",title);
    root.innerHTML=`<div class="rp-head"><strong>${title}</strong><div>
         ${button("play","")}${button("reset",tr("复位","Reset"))}</div></div>
      ${group("select",turning?tr("间隔 g","Gap g"):tr("角速度","Rates"),modes)}
      ${turning?group("start",tr("K 的初始朝向","Initial K direction"),["0°","90°"]):""}
      <div class="rp-scene"></div><div class="rp-caption"></div>
      <div class="rp-tools">${button("prev","−")}<label><span></span>
        <input aria-label="${name}" type="range" min="0" max="${max}" step="1"></label>${button("next","+")}</div>
      <div class="rp-marks">${initial.map(i=>button("jump",i)).join("")}</div>
      <span role="status" aria-live="polite" class="rp-status"></span>`;
    const q=id=>root.querySelector(".rp-"+id);
    const list=id=>Array.from(root.querySelectorAll(".rp-"+id));
    const range=root.querySelector("input"), play=q("play");
    const prev=q("prev"),next=q("next");
    const options=list("select"),spots=list("start"),jumps=list("jump");
    const pressed=(b,v)=>b.setAttribute("aria-pressed",String(v));
    prev.setAttribute("aria-label",tr("减一格","Back one notch"));
    next.setAttribute("aria-label",tr("加一格","Forward one notch"));
    function show(announce=false) {
      const scene=turning?turnView(tick,mode,turn,tr):bandView(tick,kind,mode,tr);
      q("scene").innerHTML=scene.html;
      q("caption").textContent=scene.caption;
      const value=name+" "+tick;
      range.value=tick;
      range.setAttribute("aria-valuetext",value);
      root.querySelector("label span").textContent=value;
      prev.setAttribute("aria-disabled",String(tick===0));
      next.setAttribute("aria-disabled",String(tick===max));
      options.forEach((b,i)=>pressed(b,mode===i));
      spots.forEach((b,i)=>pressed(b,turn===i));
      jumps.forEach((b,i)=>pressed(b,tick===initial[i]));
      if(announce)q("status").textContent=value+". "+scene.status;
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing=String(playing);
      play.textContent=playing?tr("暂停","Pause"):tr("播放","Play");
      if(!playing||!visible||document.hidden)return;
      const delay=initial.includes(tick)?1750:650;
      timer=setTimeout(()=>{
        tick=tick===max?0:tick+1;
        show();
        if(turning && tick && !reduced.matches)q("hands").classList.add("rp-move");
        sync();
      },delay);
    }
    const pause=()=>{playing=false;q("hands")?.classList.remove("rp-move");sync();};
    function manual(i){pause();tick=Math.max(0,Math.min(max,i));show(true);}
    play.onclick=()=>{if(playing)pause();else {playing=true;sync();}};
    q("reset").onclick=()=>{turn=0;mode=preset;manual(first);};
    prev.onclick=()=>manual(tick-1);
    next.onclick=()=>manual(tick+1);
    range.onpointerdown=pause;
    range.oninput=()=>manual(Number(range.value));
    options.forEach((b,i)=>b.onclick=()=>{mode=i;manual(tick);});
    spots.forEach((b,i)=>b.onclick=()=>{turn=i;manual(tick);});
    jumps.forEach((b,i)=>b.onclick=()=>manual(initial[i]));
    root.addEventListener("focusin",e=>{if(playing&&e.target!==play)pause()});
    reduced.addEventListener("change",pause);
    document.addEventListener("visibilitychange",sync);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(root);
    show();sync();
    globalThis.EasyScenes?.register(root,{
      read:()=>[tick,mode,turn],
      valid:([i,m,u])=>i>=0&&i<=max && m>=0&&m<modes.length && (u===0||turning&&u===1),
      restore:([i,m,u])=>{mode=m;turn=u;manual(i);}
    });
  }
  document.querySelectorAll("[data-rope]").forEach(mount);
})();
