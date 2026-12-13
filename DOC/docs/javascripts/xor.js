// An XOR network built from explicit gradients. No pretrained weights or server.
// A and B start with two mirror neurons along perpendicular input directions.
(() => {
  function initial(key) {
    if (!["A","B","AB","zero"].includes(key)) throw new RangeError("Unknown network");
    const pair = angle=>[[.5,.5*angle,.5,0],[-.5,-.5*angle,.5,0]];
    return {units: key==="A"? pair(1) : key==="B"? pair(-1) : key==="AB"? [...pair(1),...pair(-1)] : [[0,0,0,0],[0,0,0,0]],c:0};
  }
  const corners=[[-1,-1,0],[-1,1,1],[1,-1,1],[1,1,0]];
  const center=corners.map(([x,y,t])=>[x/4,y/4,t]);
  function infer({units,c},x,y) {
    const h=units.map(([a,b,d])=>Math.tanh(a*x+b*y+d));
    const z=units.reduce((s,u,i)=>s+u[3]*h[i],c);
    const p=1/(1+Math.exp(-z));
    return {z,h,p};
  }
  function learn(net,data,eta=1) {
    const batch=data.map(([x,y,t])=>{
      const {z,h,p}=infer(net,x,y),e=p-t;
      const loss=Math.max(z,0)-z*t+Math.log1p(Math.exp(-Math.abs(z)));
      const g=net.units.map((u,i)=>{
        const r=e*u[3]*(1-h[i]*h[i]);
        return [r*x,r*y,r,e*h[i]];
      });
      return {x,y,t,h,z,p,e,loss,g};
    });
    const avg=f=>batch.reduce((s,b)=>s+f(b),0)/batch.length;
    const mean=net.units.map((u,j)=>u.map((_,i)=>avg(b=>b.g[j][i])));
    const dz=avg(b=>b.e);
    const next={units:net.units.map((u,j)=>u.map((v,i)=>v-eta*mean[j][i])),c:net.c-eta*dz};
    const hits=batch.filter(b=>+(b.p>=.5)===b.t).length;
    return {batch,mean,dz,next,loss:avg(b=>b.loss),hits};
  }
  const grid=Array.from({length:100},(_,i)=>[(2*(i%10)-9)/10,(9-2*Math.floor(i/10))/10]);
  function evaluate(net) {
    const misses=grid.filter(([x,y])=>(infer(net,x,y).p>=.5)!==(x*y<0));
    return {misses,hits:grid.length-misses.length};
  }
  // Share immutable snapshots across widgets. Advance only as far as requested.
  const history=new Map();
  function snapshot(key,count=4,step=0) {
    if (![4,8].includes(count) || !Number.isInteger(step) || step<0 || step>500) throw new RangeError("Invalid snapshot");
    const id=key+count;
    if (!history.has(id)) history.set(id,[]);
    const steps=history.get(id);
    const data=count===4?corners:corners.concat(center);
    while(steps.length<=step) {
      const net=steps.length ? steps[steps.length-1].next : initial(key);
      const {hits,loss,next}=learn(net,data);
      steps.push({net,hits,loss,next,data});
    }
    return steps[step];
  }

  if (typeof module!=="undefined") {
    module.exports={initial,infer,learn,snapshot,evaluate,corners,center,grid};
    return;
  }

  globalThis.XorGeometry={infer,snapshot};
  const zh=document.documentElement.lang.startsWith("zh");
  const tr=(cn,en)=>zh?cn:en;
  const fmt=(x,n=4)=>(Math.abs(x)<.5*10**(-n)?0:x).toFixed(n).replace("-","−");
  const keys=["A","B","AB","zero"];
  const stopList=[0,1,7,8,30,60];
  function tabs(key,labels,title) {
    return `<div class="xr-tabs" role="group" aria-label="${title}">${labels.map((label,i)=>
      `<button type="button" data-xr="${key}" data-i="${i}">${label}</button>`).join("")}</div>`;
  }
  function connect(area,key,control,change) {
    const list=area.querySelectorAll("[data-xr="+key+"]");
    list.forEach((b,i)=>b.onclick=()=>control(()=>change(i)));
    return index=>list.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  }
  const stat=(title,val)=>`<div>${title}<b>${val}</b></div>`;
  const svg=(vb,body)=>`<svg viewBox="0 0 ${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
  const field=()=>`<div class="xr-field" role="img"><canvas width="260" height="260"></canvas>${svg("260 260","")}</div>`;
  // The same network as the table, applied to pixel centres without allocating
  // one hidden-state array for each pixel. Draw the p=0.5 contour in the SVG.
  function paint(canvas,net) {
    const ctx=canvas.getContext("2d");
    const size=260;
    const image=ctx.createImageData(size,size), pixels=image.data;
    const above=new Float64Array(size);
    let edge="";
    for(let j=0;j<size;j++) {
      const y=(129.5-j)/100;
      let left=0;
      for(let i=0;i<size;i++) {
        const x=(i-129.5)/100;
        let z=net.c;
        for (const [a,b,d,v] of net.units) z+=v*Math.tanh(a*x+b*y+d);
        const tint=z>=0?[0,175,153]:[117,86,228];
        const k=(j*size+i)*4;
        pixels[k]=tint[0];pixels[k+1]=tint[1];pixels[k+2]=tint[2];
        pixels[k+3]=Math.round(159*Math.abs(Math.tanh(z/2)));
        if((i>0&&(z>=0)!==(left>=0))||(j>0&&(z>=0)!==(above[i]>=0))) {
          edge+="M"+i+" "+j+"h1";
        }
        left=z;above[i]=z;
      }
    }
    ctx.putImageData(image,0,0);
    return edge;
  }
  const px=x=>130+100*x;
  function plot(root,state,label,misses=[],probe=null) {
    const {data,net}=state;
    if(root._xrState!==state) {
      root._xrEdge=paint(root.querySelector("canvas"),net);
      root._xrState=state;
    }
    let marks='<path d="M30 0V260M230 0V260M0 30H260M0 230H260" class="xr-grid"/>'+
      '<path d="M130 0V260M0 130H260" class="xr-axis"/>';
    if(!probe) marks+='<g fill="currentColor" font-size="13" font-weight="600"><text x="17" y="146">−1</text><text x="227" y="146">1</text><text x="137" y="34">1</text><text x="137" y="235">−1</text><text x="244" y="124">x</text><text x="138" y="14">y</text></g>';
    marks+=`<path d="${root._xrEdge}" class="xr-edge"/>`;
    for(const [x,y] of misses) marks+=`<path transform="translate(${px(x)} ${px(-y)})" d="M-4 -4L4 4M-4 4L4 -4" class="xr-miss"/>`;
    for(const [x,y,t] of data) {
      const wrong=(infer(net,x,y).p>=.5)!==Boolean(t);
      marks+=`<g transform="translate(${px(x)} ${px(-y)})" class="xr-dot">
        ${wrong?'<circle class="xr-wrong" r="15"/>':""}
        ${t?'<circle fill="var(--xr-on)" r="10"/>':'<rect fill="var(--xr-off)" x="-9" y="-9" width="18" height="18" rx="2"/>'}
        </g>`;
    }
    if(probe) marks+=`<g transform="translate(${px(probe[0])} ${px(-probe[1])})" class="xr-cursor">
      <path d="M-22 0H22M0 -22V22"/><circle r="14"/></g>`;
    root.querySelector("svg").innerHTML=marks;
    root.setAttribute("aria-label",label);
  }
  function graph(key,end) {
    const X=i=>28+i*3.7,Y=p=>132-p*118;
    const lines=[0,1].map(k=>{
      let d="";
      for(let i=0;i<=end;i++) d+=(i?"L":"M")+X(i)+" "+Y(infer(snapshot(key,4,i).net,...corners[k]).p);
      const py=Y(infer(snapshot(key,4,end).net,...corners[k]).p);
      return `<g stroke="var(--xr-${k?"on":"off"})" stroke-width="3" fill="none">
        <path d="${d}"/><${k?`circle cx="${X(end)}" cy="${py}" r="4"`:`rect x="${X(end)-4}" y="${py-4}" width="8" height="8"`} fill="var(--xr-bg)"/></g>`;
    });
    return svg("264 158",`<path d="M28 14V132H250" class="xr-axis"/><path d="M28 73H250M28 14H250" class="xr-grid"/>
      <g font-size="12" fill="currentColor" text-anchor="middle">
      ${[0,.5,1].map(p=>`<text x="12" y="${Y(p)+4}">${p}</text>`).join("")}
      ${[0,15,30,45,60].map(n=>`<text x="${X(n)}" y="150">${n}</text>`).join("")}</g>
      <path d="M${X(end)} 14V132" class="xr-axis"/>${lines.join("")}`);
  }

  function trainer(area,control) {
    let step=0,mode=0;
    area.innerHTML=tabs("net",tr(["A · 和","B · 差","A + B","全零"],["A · Sum","B · Diff","A + B","All zero"]),tr("初始网络","Initial network"))+
      `<div class="xr-panels">${field()}<div class="xr-chart">
        <b>${tr("正类概率 p 随步数的变化","Positive probability vs. step")}</b>
        <div class="xr-lines"></div><div class="xr-keys"></div></div></div>
       <div class="xr-legend">${tr("● 正类　■ 负类　橙圈标错　细线是 0.5 分界","● 1　■ 0　Orange rings mark errors. Thin line at 0.5.")}</div>
       <div class="xr-stats"></div>
       <label class="xr-range">${tr("训练步","Step")} <input type="range" min="0" max="60" value="0"></label>`+
       tabs("at",stopList.map(String),tr("跳到训练步","Jump to step"));
    const modePress=connect(area,"net",control,i=>{mode=i});
    const atPress=connect(area,"at",control,i=>{step=stopList[i]});
    const slider=area.querySelector("input"), map=area.querySelector(".xr-field");
    slider.oninput=()=>control(()=>{step=+slider.value});
    function render() {
      const key=keys[mode], state=snapshot(key,4,step);
      const dark=fmt(infer(state.net,1,1).p),light=fmt(infer(state.net,-1,1).p);
      modePress(mode);atPress(stopList.indexOf(step));
      slider.value=String(step);
      const label=tr("步数","Step")+" "+step+", "+tr("训练答对","Train hits")+" "+state.hits+"/4, "+
        "p(1,1)="+dark+", p(−1,1)="+light;
      plot(map,state,label);
      area.querySelector(".xr-lines").innerHTML=graph(key,step);
      area.querySelector(".xr-keys").innerHTML=`<b>■ (1, 1)　${dark}</b><b>● (−1, 1)　${light}</b>`;
      area.querySelector(".xr-stats").innerHTML=stat(tr("步数","Step"),step+" / 60")+stat(tr("训练答对","Train hits"),state.hits+" / 4")+stat(tr("平均损失","Mean loss"),fmt(state.loss));
      return label+", "+tr("损失","Loss")+" "+fmt(state.loss);
    }
    return {render,next(){step=(step+1)%61},reset(){mode=step=0},
      read:()=>[step,mode],
      valid:([k,m])=>k>=0 && k<=60 && m>=0 && m<keys.length,
      restore(values){[step,mode]=values},
      interval:()=>step===60||step===0?2400:step===7||step===8?1400:step<10?510:180};
  }

  function trace(area,control) {
    const times=[0,1,8,30,60];
    let idx=0,which=0,sample=0;
    area.innerHTML=tabs("time",times.map(n=>n+" → "+(n+1)),tr("哪次更新","Update"))+
      tabs("param",tr(["输出权重 v₁","输入权重 a₁"],["Output weight v₁","Input weight a₁"]),tr("要观察的参数","Parameter"))+
      `<div class="xr-row-label">${tr("每行对梯度的贡献，点一行看乘法","Select a row to inspect its gradient")}</div>
      <div class="xr-rows">${corners.map(([x,y,t],i)=>
       `<button type="button" data-xr="sample" data-i="${i}"><span>${t?"●":"■"} (${x}, ${y})</span><span class="xr-bar"><i></i></span><b></b></button>`).join("")}</div>
      <div class="xr-terms"></div><div class="xr-formula"></div>
      <div class="xr-stats"></div><div class="xr-sum"></div>`;
    const tim=connect(area,"time",control,i=>{idx=i});
    const par=connect(area,"param",control,i=>{which=i});
    const row=connect(area,"sample",control,i=>{sample=i});
    function render() {
      tim(idx);par(which);row(sample);
      const step=times[idx],{net}=snapshot("A",4,step);
      const {batch,mean,next}=learn(net,corners), item=batch[sample],j=which?0:3;
      const g=batch.map(b=>b.g[0][j]);
      const m=Math.max(.0001,...g.map(Math.abs));
      area.querySelectorAll(".xr-rows button").forEach((b,i)=>{
        const bar=b.querySelector("i");
        const w=Math.abs(g[i])*49/m;
        bar.style.width=w+"%";
        bar.style.left=(g[i]<0?50-w:50)+"%";
        bar.style.background=g[i]<0?"var(--xr-off)":"var(--xr-on)";
        b.querySelector("b").textContent=fmt(g[i],5);
      });
      const term=(name,v)=>stat(name,fmt(v,4));
      const u=net.units[0],h=item.h[0],e=item.e;
      const gradient=mean[0][j];
      const param=which?"a₁":"v₁";
      area.querySelector(".xr-terms").innerHTML=term("p",item.p)+stat("t",item.t)+term("p − t",e)+
        (which?term("v₁",u[3])+term("1 − h₁²",1-h*h)+stat("x",item.x):term("h₁",h));
      area.querySelector(".xr-formula").textContent=(which?"(p − t) × v₁ × (1 − h₁²) × x":"(p − t) × h₁")+" ≈ "+fmt(g[sample],5);
      area.querySelector(".xr-stats").innerHTML=term(tr("原值 ","Old ")+param,u[j])+stat(tr("四项均值","Mean grad."),fmt(gradient,5))+term(tr("新值 ","New ")+param,next.units[0][j]);
      const eq=fmt(u[j],5)+" − ("+fmt(gradient,5)+") ≈ "+fmt(next.units[0][j],5);
      area.querySelector(".xr-sum").textContent=eq;
      return param+" · "+step+" → "+(step+1)+" · ("+item.x+", "+item.y+") "+fmt(g[sample],5)+" · "+eq;
    }
    return {render,next(){sample=(sample+1)%4},reset(){idx=which=sample=0},interval:()=>3000,
      read:()=>[idx,which,sample],
      valid:([i,w,s])=>i>=0 && i<times.length && (w===0 || w===1) && s>=0 && s<corners.length,
      restore(values){[idx,which,sample]=values},
    };
  }

  function compare(area,control) {
    const probes=[[.25,.25],[.25,-.25],[.9,-.1],[.1,.1],[-.9,.7]];
    let count=4,pair=0,probe=probes[0].slice(),show=true;
    const slider=axis=>`<label class="xr-range">${axis} <input type="range" min="-20" max="20" step="1"><b></b></label>`;
    area.innerHTML=tabs("batch",tr(["四个角","再加四点"],["4 corners","Add 4 points"]),tr("训练集","Training set"))+
      tabs("pair",["A / B","A / (A + B)"],tr("对比网络","Networks to compare"))+
      `<div class="xr-duo">${[0,1].map(()=>`<div><b></b>${field()}<span></span></div>`).join("")}</div>
      <div class="xr-legend">${tr("点图移动准星，× 表示猜错的检查点。","Tap to move the crosshair. × marks a missed check point.")}</div>
      <div class="xr-probes">${slider("x")}${slider("y")}</div>`+
      tabs("probe",probes.slice(0,3).map(p=>"("+p.map(n=>String(n).replace("-","−")).join(", ")+")"),tr("检查位置","Probe location"))+
      `<div class="xr-target"></div><div class="xr-score"></div>
       <div class="xr-tabs"><button type="button" class="xr-toggle">${tr("标出检查错误","Mark grid errors")}</button></div>`;
    const size=connect(area,"batch",control,i=>{count=i?8:4});
    const names=connect(area,"pair",control,i=>{pair=i});
    const pick=connect(area,"probe",control,i=>{probe=probes[i].slice()});
    const duo=area.querySelectorAll(".xr-duo>div");
    const sliders=area.querySelectorAll("input");
    const mark=area.querySelector(".xr-toggle");
    mark.onclick=()=>control(()=>{show=!show});
    sliders.forEach((el,i)=>el.oninput=()=>control(()=>{probe[i]=+el.value/20}));
    const snap=n=>Math.max(-20,Math.min(20,Math.round(n*20)))/20;
    for (const pane of duo) {
      const box=pane.querySelector(".xr-field");
      box.onclick=evt=>control(()=>{
        const r=box.getBoundingClientRect();
        probe=[snap(((evt.clientX-r.left)/r.width-.5)*2.6),snap((.5-(evt.clientY-r.top)/r.height)*2.6)];
      });
    }
    function selected() {return probes.findIndex(p=>p[0]===probe[0]&&p[1]===probe[1])}
    function render(){
      size(count===4?0:1);names(pair);pick(selected());
      mark.setAttribute("aria-pressed",String(show));
      const [x,y]=probe;
      sliders.forEach((el,i)=>{
        el.value=String(probe[i]*20);
        el.setAttribute("aria-valuetext",fmt(probe[i],2));
        el.nextElementSibling.textContent=fmt(probe[i],2);
      });
      const target=x*y===0?tr("轴上未规定答案","No label on an axis"):
        tr("按异号规则应","Sign rule → ")+(x*y<0?tr("正类","positive"):tr("负类","negative"));
      const reports=[];
      const states=["A",pair?"AB":"B"].map((key,i)=>{
        const state=snapshot(key,count,500), {net}=state,{misses,hits}=evaluate(net);
        const title=(i&&pair?"A + B":key)+" · p = "+fmt(infer(net,x,y).p);
        const score=tr("网格","Grid")+" "+hits+" / 100";
        duo[i].querySelector("b").textContent=title;
        duo[i].querySelector("span").textContent=score;
        plot(duo[i].querySelector(".xr-field"),state,title+", "+score,show?misses:[],probe);
        reports.push(title+" "+score);
        return state;
      });
      const diff=grid.filter(([a,b])=>(infer(states[0].net,a,b).p>=.5)!==(infer(states[1].net,a,b).p>=.5)).length;
      const note=tr("训练各答对 "+count+"/"+count+"，网格上有 "+diff+" 处分歧。",
        "Both fit "+count+"/"+count+". They disagree on "+diff+" grid points.");
      area.querySelector(".xr-target").textContent=target;
      area.querySelector(".xr-score").textContent=note;
      return "("+probe.join(", ")+") "+target+". "+reports.join(". ")+". "+note;
    }
    return {render,next(){probe=probes[(selected()+1)%probes.length].slice()},
      read:()=>[Math.round(probe[0]*20),Math.round(probe[1]*20),count,pair,Number(show)],
      valid:([x,y,n,p,s])=>Math.abs(x)<=20 && Math.abs(y)<=20 && (n===4 || n===8) &&
        (p===0 || p===1) && (s===0 || s===1),
      restore([x,y,n,p,s]){probe=[x/20,y/20];count=n;pair=p;show=Boolean(s)},
      reset(){count=4;pair=0;probe=probes[0].slice();show=true},interval:()=>3900};
  }

  function mount(node) {
    const kind=node.dataset.xor;
    const title={train:tr("训练开关网络","Train on four corners"),trace:tr("拆开一次更新","Inside an update"),compare:tr("第 500 步","After 500 steps")}[kind];
    node.innerHTML=`<div class="xr-head"><b>${title}</b><div><button type="button" class="xr-play"></button>
      <button type="button" class="xr-reset">${tr("复位","Reset")}</button></div></div>
      <div class="xr-body"></div><div class="xr-live" aria-live="polite" aria-atomic="true"></div>`;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let running=!reduce.matches && !globalThis.EasyMotion?.paused,visible=false,timer=0;
    const play=node.querySelector(".xr-play"), live=node.querySelector(".xr-live");
    const scene=({train:trainer,trace,compare})[kind](node.querySelector(".xr-body"),control);
    function schedule() {
      clearTimeout(timer);
      if (running&&visible&&!document.hidden) timer=setTimeout(()=>{
        scene.next();
        scene.render();
        schedule();
      },scene.interval());
    }
    function control(fn) {
      running=false;
      fn();
      play.textContent=tr("播放","Play");
      play.dataset.playing=String(running);
      live.textContent=scene.render();
      schedule();
    }
    function update() {
      play.textContent=running?tr("暂停","Pause"):tr("播放","Play");
      play.dataset.playing = String(running);
      const result=scene.render();
      if (!running&&visible) live.textContent=result;
      schedule();
    }
    node.querySelector(".xr-reset").onclick=()=>control(scene.reset);
    play.onclick=()=>{running=!running;update()};
    reduce.addEventListener("change",()=>{if(reduce.matches){running=false;update()}});
    document.addEventListener("visibilitychange",schedule);
    const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()});
    observer.observe(node);
    update();
    globalThis.EasyScenes?.register(node, {
      read: scene.read,
      valid: scene.valid,
      restore: values => control(() => scene.restore(values)),
    });
  }
  document.querySelectorAll("[data-xor]").forEach(mount);
})();
