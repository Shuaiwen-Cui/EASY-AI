// One-dimensional linear interpolants with Gaussian endpoints.
// The time axis is always [0,1]. Horizontal coordinate on the density plot is x.
(() => {
  "use strict";
  const range=n=>Array.from({length:n},(_,i)=>i);
  const fmt=(x,d=2)=>Number(x.toFixed(d)).toString().replace("-","−");
  const correlations=[0,1,-.8];
  const starts=[-2,-1,0,1,2];
  const speeds=[-2,0,2,4,6];
  const budgets=[1,2,4,8,16,32];
  function example(t,u) {
    const positions=[-2+6*t,2-2*t];
    return {positions,error:((u-6)**2+(u+2)**2)/2};
  }
  const variance=(t,r)=>1-2*(1-r)*t*(1-t);
  const sigma=(t,r)=>Math.sqrt(variance(t,r));
  function velocity(t,x,r) {
    return 2+(1-r)*(2*t-1)*(x-2*t)/variance(t,r);
  }
  function exact(t,a,r) {
    return 2*t+sigma(t,r)*a;
  }
  function density(t,x,r) {
    const v=variance(t,r);
    return Math.exp(-((x-2*t)**2)/(2*v))/Math.sqrt(2*Math.PI*v);
  }
  function solve(n,r,correct=false,start=1) {
    if(!Number.isInteger(n)||n<1)throw new RangeError("Need a positive number of steps");
    const points=[{t:0,x:start,offset:start}];
    const h=1/n;
    let x=start;
    for(let i=0;i<n;i++){
      const t=i*h;
      const v=velocity(t,x,r);
      const trial=x+h*v;
      x=correct?x+h*(v+velocity(t+h,trial,r))/2:trial;
      points.push({t:t+h,x,offset:x-2*(t+h)});
    }
    const factor=x-2;
    return {points,factor,calls:n*(correct?2:1)};
  }
  const label=(x,y,s,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  const path=(pts,style,extra="")=>`<path d="M${pts.map(([x,y])=>x.toFixed(2)+","+y.toFixed(2)).join("L")}${extra}" class="fm-${style}"/>`;
  const line=(x,y,a,b,style="rule")=>path([[x,y],[a,b]],style);
  const point=(x,y,style,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" class="fm-${style}"/>`;
  const block=(title,drawing,subtitle,desc,h=206)=>`<div class="fm-card"><b>${title}</b>
    <svg viewBox="0 0 292 ${h}" role="img" aria-label="${title}. ${desc}">${drawing}</svg>
    <div>${subtitle}</div></div>`;
  const stats=(...values)=>`<div class="fm-outputs">${values.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join("")}</div>`;
  const tag=(label,tone)=>`<span class="fm-tag fm-${tone}">${label}</span>`;
  const X=t=>31+244*t;
  const Y=x=>112-25*(x-1);
  function axes(y,ticks,title) {
    let html="";
    for(const n of ticks)html+=line(X(0),y(n),X(1),y(n))+label(24,y(n)+4,fmt(n),"end");
    for(const t of [0,.25,.5,.75,1])html+=line(X(t),26,X(t),184)+label(X(t),201,fmt(t));
    return html+label(11,201,"t")+label(10,15,title,"start");
  }
  function crossing(t,u,tr){
    const {positions,error}=example(t,u);
    const motion=tr("两条训练直线","Two training lines");
    const status=tr("此刻位置","Positions")+" "+positions.map(x=>fmt(x)).join(", ");
    let g=axes(Y,[-2,0,1,2,4],tr("位置 x","Position x"));
    for(const [a,b,name] of [[-2,4,"blue"],[2,0,"orange"]])
      g+=line(X(0),Y(a),X(1),Y(b),name);
    g+=line(X(.5),27,X(.5),188,"focus");
    g+=line(X(t),26,X(t),188,"cursor");
    g+=point(X(t),Y(positions[0]),"ball",6)+point(X(t),Y(positions[1]),"seed",4);
    const a=block(motion,g,tag(tr("上行 +6","Up +6"),"cool")+tag(tr("下行 −2","Down −2"),"warm"),status);
    const drawU=s=>34+(s+3)*24;
    const drawLoss=v=>177-v*3.8;
    const cost=tr("平均平方误差","Mean squared error");
    const info="u = "+fmt(u)+" · "+cost+" = "+fmt(error);
    let p=label(9,15,cost,"start");
    for(const v of [0,8,16,24,32,40])p+=line(32,drawLoss(v),277,drawLoss(v))+label(26,drawLoss(v)+4,v,"end");
    for(const v of speeds)p+=label(drawU(v),201,fmt(v));
    p+=label(271,201,"u")+line(drawU(2),drawLoss(16),drawU(2),181,"focus")+
      path(range(97).map(i=>{
        const q=-2.8+i*.1;
        return [drawU(q),drawLoss(example(.5,q).error)];
      }),"primary")+
      line(drawU(u),drawLoss(error),drawU(u),181,"cursor")+point(drawU(u),drawLoss(error),"mark",5.2);
    const b=block(tr("交点处试一个速度","One speed at the crossing"),p,"u = "+fmt(u)+" · "+tr("误差","Error")+" = "+fmt(error),info);
    const caption=tr("交点固定在 t = 0.5，x = 1。换一个 u，看紫点在哪里最低。","The crossing stays at t = 0.5, x = 1. Change u to find the lowest purple dot.");
    return {html:`<div class="fm-pair">${a}${b}</div>`+
      stats([tr("上行位置","Upward x"),fmt(positions[0])],[tr("下行位置","Downward x"),fmt(positions[1])],
        [tr("交点误差","Error at crossing"),fmt(error)]),caption,status:status+". "+info};
  }
  function field(t,r,a,tr) {
    const x=exact(t,a,r),v=velocity(t,x,r),s=sigma(t,r);
    const status="x = "+fmt(x,3)+", v = "+fmt(v,3)+", σ = "+fmt(s,3);
    let g=axes(Y,[-2,0,1,2,4],tr("位置 x","Position x"));
    for(const b of starts) {
      g+=line(X(0),Y(b),X(1),Y(b+2),"chord");
      g+=path(range(61).map(i=>[X(i/60),Y(exact(i/60,b,r))]),b===a?"primary":"blue");
    }
    g+=line(X(t),27,X(t),187,"cursor");
    for(const b of starts)if(a!==b)g+=point(X(t),Y(exact(t,b,r)),"ball",3.7);
    const left=Math.max(0,t-.15),right=Math.min(1,t+.15);
    g+=line(X(left),Y(x+v*(left-t)),X(right),Y(x+v*(right-t)),"tangent");
    g+=point(X(t),Y(x),"mark",5.2);
    const family=block(tr("五个起点","Five starting points"),g,
      tag(tr("选定的点","Selected"),"chosen")+tag(tr("切线","Tangent"),"warm"),status);
    const A=y=>28+(y+3)*31;
    const B=y=>172-y*113;
    let h=label(12,15,tr("密度","Density"),"start");
    for(const y of [0,.4,.8,1.2]) h+=line(28,B(y),277,B(y))+label(25,B(y)+4,fmt(y),"end");
    for(const y of [-3,-2,-1,0,1,2,3,4,5])h+=label(A(y),199,fmt(y));
    const shape=u=>range(161).map(i=>[A(-3+i/20),B(density(u,-3+i/20,r))]);
    h+=label(10,199,"x");
    h+=path(shape(t),"fill","L276,172L28,172Z");
    h+=path(shape(0),"chord")+path(shape(1),"chord")+path(shape(t),"blue");
    h+=line(A(x),B(0),A(x),B(density(t,x,r)),"cursor");
    for(const b of starts)if(a!==b)h+=point(A(exact(t,b,r)),172,"ball",3.4);
    h+=point(A(x),172,"mark",4.8);
    const cloud=block(tr("整群点的分布","The full distribution"),h,tr("虚线是起点和终点的分布","Dashed curves mark start and end"),status);
    const caption=r===1
      ?tr("同一分位相配，整条曲线平移。五个点始终等距。","Pair matching quantiles and the density translates. The five points stay evenly spaced.")
      :tr("五个点的间距先缩小后恢复。密度升高时，总面积仍是 1。","The five points first draw closer and then spread apart. Density rises but its total area stays at 1.");
    return {html:`<div class="fm-pair">${family}${cloud}</div>`+
      stats([tr("位置 x","Position x"),fmt(x,3)],[tr("速度 v","Velocity v"),fmt(v,3)],
        [tr("标准差 σ","Spread σ"),fmt(s,3)]),caption,status};
  }
  function numerical(calls,r,tr) {
    const fast=solve(calls,r),heun=calls>1?solve(calls/2,r,true):null;
    const B=y=>108-78*y;
    const caption=r===1?tr("各条线完全重合。平移时每一点的速度都等于 2。","The curves coincide. Every point translates at speed 2."):calls===1
      ?tr("Heun 一步需要两次速度计算。把预算移到 2，就能公平比较。","One Heun step needs two velocity calls. Move to 2 for a comparison at equal cost.")
      :tr("缩放系数为负时，+1 那个点落到中心 2 的左侧。系数的绝对值是生成分布的标准差。","A negative scale puts the +1 point left of the center at 2. The magnitude of the scale gives the output standard deviation.");
    const entries=[[tr("精确","Exact"),1,"primary","mark"],["Euler",fast.factor,"orange","seed"],["Heun",heun?.factor,"blue","ball"]];
    const status=entries.map(([name,s])=>name+" "+(s==null?"—":tr("缩放 ","scale ")+fmt(s,5)+", x = "+fmt(2+s,5))).join(". ");
    let h=axes(B,[-1,-.5,0,.5,1],tr("离中心的有向距离","Signed offset from center"));
    h+=line(X(0),B(0),X(1),B(0),"focus");
    h+=path(range(101).map(i=>[X(i/100),B(sigma(i/100,r))]),"primary");
    for(const [sample,style,dot] of [[fast,"each","seed"],[heun,"twice","ball"]]){
      if (!sample) continue;
      const points=sample.points.map(({t,offset})=>[X(t),B(offset)]);
      h+=path(points,style);
      h+=points.map(([a,b],i)=>point(a,b,dot,i===points.length-1?4.8:calls>8?2.4:3.3)).join("");
    }
    const trace=block(tr("从 +1 出发","Start at +1"),h,
      tag(tr("精确","Exact"),"chosen")+tag("Euler","warm")+tag("Heun","cool"),status);
    const rows=entries.map(([name,s,_,style],i)=>{
      const y=46+59*i;
      const d=s==null?"—":fmt(s,5);
      let g=label(8,y-16,name,"start")+label(282,y-16,tr("缩放 ","Scale ")+d,"end")+line(21,y,269,y);
      if(s!=null) {
        for(const m of [-1,0,1]) {
          const x=145+112*m*s;
          g+=point(x,y,style,5.5);
        }
        const end=145+112*s;
        g+=line(end,y+6,end,y+11,"cursor")+label(end,y+23,"+1");
        g+=label(117,y-16,"x = "+fmt(2+s,5));
      }
      return g;
    }).join("");
    const result=block(tr("三个点的终点","Three endpoints"),rows,
      tr("x 是起点 +1 的最终位置","x is the final position of the +1 point"),status,195);
    const read=(name,data)=>data
      ?[name+" · "+(data.points.length-1)+tr(" 步",data.points.length===2?" step":" steps"),"σ = "+fmt(Math.abs(data.factor),5)]
      :[name,"—"];
    return {html:`<div class="fm-pair">${trace}${result}</div>`+
      stats(read("Euler",fast),read("Heun",heun)),caption,status};
  }
  if(typeof module!=="undefined")module.exports={example,variance,sigma,velocity,exact,density,solve,crossing,field,numerical};
  if(typeof document==="undefined")return;
  const tr=(zh,en)=>document.documentElement.lang.startsWith("zh")?zh:en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function mount(root) {
    const kind=root.dataset.flow;
    const budget=kind==="solve", meet=kind==="meet";
    const title=meet?tr("在交点相遇","Meet at a crossing"):budget?tr("同一计算预算","Equal budgets"):tr("跟随速度场","Follow the field");
    const name=budget?tr("计算次数","Calls"):tr("时间","Time");
    const max=budget?budgets.length-1:100;
    const first=budget?2:50;
    let tick=first,mode=meet?2:0,tracked=3;
    let visible=false,playing=!reduced.matches&&!globalThis.EasyMotion?.paused,timer;
    const button=(id,txt)=>`<button type="button" class="fm-${id}">${txt}</button>`;
    const group=(id,what,opts)=>`<div class="fm-options" role="group" aria-label="${what}"><span>${what}</span>${opts.map(s=>button(id,s)).join("")}</div>`;
    const modes=meet?speeds.map(s=>fmt(s)):tr(["独立 · 0","同序 · 1","负相关 · −0.8"],["Independent · 0","Aligned · 1","Negative · −0.8"]);
    const initial=budget?[0,1,2,3,4,5]:[0,25,50,75,100];
    root.innerHTML=`<div class="fm-head"><strong>${title}</strong><div>
         ${button("play","")}${button("reset",tr("复位","Reset"))}</div></div>
      ${group("select",meet?tr("试速度 u","Try speed u"):tr("相关系数 ρ","Correlation ρ"),modes)}
      ${kind==="field"?group("start",tr("起点","Start"),starts.map(x=>fmt(x))):""}
      <div class="fm-scene"></div><div class="fm-caption"></div>
      <div class="fm-tools">${button("prev","−")}<label><span></span>
        <input aria-label="${name}" type="range" min="0" max="${max}" step="1"></label>${button("next","+")}</div>
      <div class="fm-marks">${initial.map(i=>button("jump",budget?budgets[i]:i/100)).join("")}</div>
      <span role="status" aria-live="polite" class="fm-status"></span>`;
    const q=id=>root.querySelector(".fm-"+id);
    const list=id=>Array.from(root.querySelectorAll(".fm-"+id));
    const range=root.querySelector("input"), play=q("play");
    const prev=q("prev"),next=q("next");
    const options=list("select"),spots=list("start"),jumps=list("jump");
    const pressed=(b,v)=>b.setAttribute("aria-pressed",String(v));
    prev.setAttribute("aria-label",tr("减一格","Back one notch"));
    next.setAttribute("aria-label",tr("加一格","Forward one notch"));
    function show(announce=false) {
      const scene=meet?crossing(tick/100,speeds[mode],tr):
        budget?numerical(budgets[tick],correlations[mode],tr):field(tick/100,correlations[mode],starts[tracked],tr);
      q("scene").innerHTML=scene.html;
      q("caption").textContent=scene.caption;
      const value=name+" "+(budget?budgets[tick]:(tick/100).toFixed(2));
      range.value=tick;
      range.setAttribute("aria-valuetext",value);
      root.querySelector("label span").textContent=value;
      prev.setAttribute("aria-disabled",String(tick===0));
      next.setAttribute("aria-disabled",String(tick===max));
      options.forEach((b,i)=>pressed(b,mode===i));
      spots.forEach((b,i)=>pressed(b,tracked===i));
      jumps.forEach((b,i)=>pressed(b,tick===initial[i]));
      if(announce)q("status").textContent=value+". "+scene.status;
    }
    function sync() {
      clearTimeout(timer);
      play.dataset.playing=String(playing);
      play.textContent=playing?tr("暂停","Pause"):tr("播放","Play");
      if(!playing||!visible||document.hidden)return;
      const delay=budget?2750:tick===50?2100:tick%25===0?900:48;
      timer=setTimeout(()=>{tick=tick===max?0:tick+1;show();sync();},delay);
    }
    const pause=()=>{playing=false;sync();};
    function manual(i){pause();tick=Math.max(0,Math.min(max,i));show(true);}
    play.onclick=()=>{playing=!playing;sync();};
    q("reset").onclick=()=>{tracked=3;mode=meet?2:0;manual(first);};
    prev.onclick=()=>manual(tick-1);
    next.onclick=()=>manual(tick+1);
    range.onpointerdown=pause;
    range.oninput=()=>manual(Number(range.value));
    options.forEach((b,i)=>b.onclick=()=>{mode=i;manual(meet?50:tick);});
    spots.forEach((b,i)=>b.onclick=()=>{tracked=i;manual(tick);});
    jumps.forEach((b,i)=>b.onclick=()=>manual(initial[i]));
    root.addEventListener("focusin",e=>{if(playing&&e.target!==play)pause()});
    reduced.addEventListener("change",pause);
    document.addEventListener("visibilitychange",sync);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(root);
    show();sync();
    globalThis.EasyScenes?.register(root, {
      read: () => [tick, mode, tracked],
      valid: ([i,m,s]) => i>=0 && i<=max && m>=0 && m<modes.length &&
        (kind==="field" ? s>=0 && s<starts.length : s===3),
      restore: ([i,m,s]) => { mode=m; tracked=s; manual(i); },
    });
  }
  document.querySelectorAll("[data-flow]").forEach(mount);
})();
