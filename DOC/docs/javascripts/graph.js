// Scalar message passing on disjoint cycles. Each layer reads one immutable row.
(() => {
  const range = n => Array.from({length:n}, (_,i)=>i);
  const total = xs => xs.reduce((s,x)=>s+x,0);
  const name = i => String.fromCharCode(65+i);
  function hood(i, size, self) {
    const base = Math.floor(i/size)*size;
    const shift = n => base + (i+n+size)%size;
    return self ? [shift(-1),i,shift(1)] : [shift(-1),shift(1)];
  }
  function pass(row, size, self=true, mean=true) {
    return row.map((_,i) => {
      const from = hood(i,size,self);
      return total(from.map(j=>row[j])) / (mean ? from.length : 1);
    });
  }
  function rounds(start,size,k,self=true,mean=true) {
    let row = start;
    for (let j=0;j<k;j++) row = pass(row,size,self,mean);
    return row;
  }
  function pool(k, marked, square) {
    const x = marked ? [6,0,0,0,0,0] : Array(6).fill(1);
    return [6,3].map(n=>{
      const row = rounds(x,n,k);
      return {row, score:total(row.map(v=>square ? v*v : v))};
    });
  }
  function returns(size,k) {
    const start = range(size*2).map(i=>+(i===0));
    return [2*size,size].map(n=>{
      const row = rounds(start,n,k,false,false);
      return {row, count:row[0], p:row[0]/2**k};
    });
  }
  const fmt = x => Number(x.toFixed(2)).toString();
  const close = (a,b) => Math.abs(a-b)<1e-9;
  const eq = x => close(Number(fmt(x)),x) ? " = " : " ≈ ";
  // On these regular cycles every summand has the same denominator.
  // Retain integer numerators through the addition (and any squaring).
  // With six inputs and at most eight layers here all integers are safe.
  function layer(start, size, k, own=true) {
    const numerators = rounds(start, size, k, own, false);
    const denominator = (own ? 3 : 2)**k;
    return {numerators, denominator, row:numerators.map(n=>n/denominator)};
  }
  function fraction(n,d) {
    let a=n, b=d;
    while (b) [a,b]=[b,a%b];
    return d===a ? String(n/a) : n/a+"/"+d/a;
  }
  function reading(n,d) {
    const text=fmt(n/d);
    return close(Number(text),n/d) ? text : fraction(n,d)+" ≈ "+text;
  }
  const uv = (x,y) => [Number(x.toFixed(2)), Number(y.toFixed(2))];
  function coords(n, split, step) {
    if (step) return [[150,32],[234,80],[234,176],[150,224],[66,176],[66,80]];
    if (n===6) return [[99,34],[38,100],[99,166],[201,166],[262,100],[201,34]];
    return range(n).map(i=>{
      const theta = -Math.PI/2 + 2*Math.PI*i/(split ? n/2 : n);
      const r = split ? 50 : 78;
      const x = split ? (i<n/2 ? 75 : 225) : 150;
      return uv(x+r*Math.cos(theta),100+r*Math.sin(theta));
    });
  }
  function map(row, size, label, dest=-1, own=true, packets=false, readings=null) {
    const step = dest>=0;
    const vertices = coords(row.length,size<row.length,step);
    const source = step ? hood(dest,size,own) : [];
    const focus = step ? dest : packets ? 0 : -1;
    const max = Math.max(...row,1);
    const info = row.map((v,i)=>name(i)+" "+(readings ? readings[i] : fmt(v))).join(", ");
    const r = step ? 22 : row.length===6 ? 22 : 17;
    let s = `<svg viewBox="0 0 300 ${step ? 256 : 200}" role="img" aria-label="${label}. ${info}">`;
    vertices.forEach(([x,y],i)=>{
      const j=hood(i,size,false)[1], [u,v]=vertices[j];
      const active = step && (i===dest || j===dest);
      s += `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" class="gg-edge${active ? ' gg-flow':''}"/>`;
    });
    if (step) for (const i of source) {
      if (i===dest) continue;
      const [x,y]=vertices[i], [u,v]=vertices[dest];
      const d = Math.hypot(x-u,y-v);
      const a = (r+6)/d, b = 1-2*a;
      s += `<circle cx="${x+a*(u-x)}" cy="${y+a*(v-y)}" r="4.8" class="gg-send"
        style="--gx:${b*(u-x)}px;--gy:${b*(v-y)}px"/>`;
    }
    vertices.forEach(([x,y],i)=>{
      const src = source.includes(i);
      const fill = 0.03+0.34*row[i]/max;
      const mode = i===focus ? " gg-receiver" : src ? " gg-from" : "";
      s += `<g transform="translate(${x},${y})" class="gg-node${mode}">
        <circle r="${r}" class="gg-surface"/>
        <circle r="${r-1}" fill="currentColor" fill-opacity="${fill}"/>
        ${i===focus ? `<circle r="${r+4}" class="gg-halo"/>` : ""}
        ${row.length===6 ?
          `<text y="-5" class="gg-name">${name(i)}</text><text y="12">${fmt(row[i])}</text>` :
          `<text y="5">${row[i]}</text>`}
      </g>`;
    });
    return s+"</svg>";
  }
  function frame(kind, tick, mode, target, t) {
    const ring = t("整环","One cycle"), pair=t("双环","Two cycles");
    const plate = (tag, picture, result) =>
      `<div class="gg-card"><strong>${tag}</strong>${picture}<b>${result}</b></div>`;
    if (kind==="send") {
      const own = mode===0;
      const {numerators,denominator,row} = layer([6,0,0,0,0,0],6,tick,own);
      const src = hood(target,6,own);
      const sums = pass(numerators,6,own,false);
      const divisor = denominator * src.length;
      const formula = "(" + src.map(i=>fraction(numerators[i],denominator)).join(" + ") + ") ÷ " + src.length;
      const answer = name(target)+" = "+reading(sums[target],divisor);
      const title = t("第 "+tick+" 层","Layer "+tick);
      const nextTitle = t("第 "+(tick+1)+" 层","Layer "+(tick+1));
      const sources = src.map(name).join(", ");
      const rule = t("取平均","Average");
      const result = nextTitle+" · "+answer;
      return {
        html: `<div class="gg-stage">
          <div class="gg-in">${map(row,6,title,target,own,false,numerators.map(n=>reading(n,denominator)))}
            <span>${title}<b>→ ${name(target)}</b></span></div>
          <div class="gg-out"><strong>${rule} (${sources}) → ${name(target)}</strong>
            <div>${formula}</div><b>${result}</b></div></div>`,
        values: sums.map(n=>fmt(n/divisor)),
        labels: sums.map((n,i)=>name(i)+", "+nextTitle+", "+reading(n,divisor)),
        status: title+". "+rule+" ("+sources+"). "+formula+". "+result,
      };
    }
    if (kind==="read") {
      const square = mode===2;
      const start = mode===0 ? Array(6).fill(1) : [6,0,0,0,0,0];
      const states = [6,3].map((size,i)=>{
        const {numerators,denominator,row} = layer(start,size,tick);
        const n = total(numerators.map(x=>square ? x*x : x));
        const d = square ? denominator**2 : denominator;
        const label = i ? pair : ring;
        const value = (square ? "Σ h²" : "Σ h")+" = "+reading(n,d);
        const details = numerators.map(x=>reading(x,denominator));
        return {n, text:label+" "+value, card:plate(label,map(row,size,label,-1,true,false,details),value)};
      });
      const cards = states.map(s=>s.card).join("");
      const same = states[0].n===states[1].n;
      const verdict = same ? t("读数相同","Equal readouts") : t("读数不同","Different readouts");
      const desc = !mode ? t("所有点都收到三个 1。","Every node sees three ones.") :
        !square ? t("两幅图都保留了总量 6。","Both sums stay at six.") :
        tick<2 ? t("把两行数排序，仍然一样。","Sorting both lists gives identical values.") :
        t("双环中有三个点始终是零。","Three values stay zero in the two cycles.");
      return {
        html: `<div class="gg-pair">${cards}</div><div class="gg-note"><b>${verdict}</b> · ${desc}</div>`,
        status: states.map(a=>a.text).join(", ")+". "+verdict+". "+desc,
      };
    }
    const length = mode+3;
    const values = returns(length,tick);
    const cards = values.map(({row,count,p},i)=>{
      const label = (i ? "2 × C" : "C") + (i ? length : length*2);
      const fraction = count+" / "+2**tick+eq(100*p)+fmt(100*p)+"%";
      return plate(label,map(row,i ? length : length*2,label,-1,false,true),fraction);
    }).join("");
    const counts = range(8).map(k=>returns(length,k+1).map(a=>a.count));
    const verdict = values[0].count===values[1].count ?
      t("只看这一步，返回数相同。","This step alone gives a tie.") :
      t("这一步的返回数不同。","The return counts differ at this step.");
    const summary = [t("步数","Step"),ring,pair].map((heading,i)=>
      `<div class="gg-row" role="row"><b role="${i ? "rowheader" : "columnheader"}">${heading}</b>`+
      counts.map((c,k)=>{
        const current=k+1===tick;
        const role=i ? "cell" : "columnheader";
        const state=!i && current ? ' aria-current="step"' : "";
        return `<span role="${role}"${state} class="${c[0]!==c[1]?'gg-hit ':''}${current?'gg-current':''}">${i ? c[i-1] : k+1}</span>`;
      }).join("")+"</div>"
    ).join("");
    const title = t("恰好走完各步后回到起点的路径条数","Walks ending back at the start after each step");
    return {
      html: `<div class="gg-pair">${cards}</div>
        <div class="gg-grid" role="table" aria-label="${title}">${summary}</div><div class="gg-note">${verdict}</div>`,
      status: values.map((a,i)=>(i ? pair : ring)+" "+a.count+"/"+2**tick).join(", ")+". "+verdict,
    };
  }
  if (typeof module !== "undefined") module.exports={hood,pass,rounds,pool,returns,frame,coords};
  if (typeof document === "undefined") return;
  const t = (zh,en)=>document.documentElement.lang.startsWith("zh") ? zh : en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function mount(root) {
    const kind=root.dataset.graph;
    const [title, options, min, max, start, initial] = {
      send: [t("传一层","One layer"),t(["包括自己","只听邻居"],["Include self","Neighbors only"]),0,5,0,0],
      read: [t("读出整张图","Read out both graphs"),
        t(["全是 1 · 求和","标记 A · 求和","标记 A · 平方和"],
          ["All ones · sum","Mark A · sum","Mark A · sum of squares"]),0,8,2,2],
      walk: [t("返回起点","Return to start"),["C6 · 2 × C3","C8 · 2 × C4","C10 · 2 × C5"],1,8,3,0],
    }[kind];
    const stepName=kind==="walk" ? t("步数","Steps") : t("层数","Layer");
    let tick=start, mode=initial, target=1;
    let playing=!reduced.matches && !globalThis.EasyMotion?.paused;
    let visible=false, timer;
    const button=(key,txt)=>`<button type="button" class="gg-${key}">${txt}</button>`;
    root.innerHTML=`<div class="gg-head"><strong>${title}</strong><div>
      ${button("play","")}${button("reset",t("复位","Reset"))}</div></div>
      <div class="gg-options" role="group" aria-label="${title}">${options.map(s=>button("mode",s)).join("")}</div>
      <div class="gg-scene"></div>
      ${kind==="send" ? `<div class="gg-select">${t("下一层的值 · 点字母选接收点","Next values · choose a receiver")}<br>${t("圆内和按钮上的数最多显示两位小数","Nodes and buttons show up to two decimal places")}</div>
        <div class="gg-picks" role="group" aria-label="${t("选择接收点","Choose a receiver")}">${range(6).map(i=>button("nodepick",name(i)+"<b></b>")).join("")}</div>` : ""}
      <div class="gg-tools">${button("prev","−")}<label><span></span>
        <input type="range" min="${min}" max="${max}" step="1" aria-label="${stepName}"></label>${button("next","+")}</div>
      <span role="status" aria-live="polite" aria-atomic="true" class="gg-status"></span>`;
    const q=s=>root.querySelector(".gg-"+s), buttons=s=>Array.from(root.querySelectorAll(".gg-"+s));
    const play=q("play"), input=root.querySelector("input");
    const modes=buttons("mode"), picks=buttons("nodepick");
    const speak=q("status");
    const prev=q("prev"), next=q("next");
    prev.setAttribute("aria-label",t("上一步","Back one step"));
    next.setAttribute("aria-label",t("下一步","Forward one step"));
    function show(announce=false) {
      input.value=tick;
      const stepText=stepName+" "+tick;
      input.setAttribute("aria-valuetext",stepText);
      root.querySelector("label span").textContent=stepText;
      prev.setAttribute("aria-disabled", String(tick===min));
      next.setAttribute("aria-disabled", String(tick===max));
      const f=frame(kind,tick,mode,target,t);
      q("scene").innerHTML=f.html;
      modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===mode)));
      picks.forEach((b,i)=>{
        b.setAttribute("aria-pressed",String(i===target));
        b.querySelector("b").textContent=f.values[i];
        b.setAttribute("aria-label",f.labels[i]);
      });
      if (announce) speak.textContent=(kind==="send" ? "" : stepText+". ")+f.status;
      else if (speak.textContent) speak.textContent="";
    }
    function sync() {
      clearInterval(timer);
      play.textContent=playing ? t("暂停","Pause") : t("播放","Play");
      play.dataset.playing=String(playing);
      const active=visible && playing && !document.hidden;
      root.classList.toggle("gg-running",active);
      if (active) timer=setInterval(()=>{
        tick=tick<max ? tick+1 : min;
        show();
      },2700);
    }
    function pause() { playing=false;sync(); }
    function manual(n) { pause(); tick=Math.min(max,Math.max(min,n)); show(true); }
    play.onclick=()=>{playing=!playing;sync();};
    q("reset").onclick=()=>{mode=initial;target=1;manual(start);};
    input.onpointerdown=pause;
    input.oninput=()=>manual(Number(input.value));
    prev.onclick=()=>manual(tick-1);
    next.onclick=()=>manual(tick+1);
    modes.forEach((b,i)=>b.onclick=()=>{mode=i;manual(tick);});
    picks.forEach((b,i)=>b.onclick=()=>{target=i;manual(tick);});
    root.addEventListener("focusin",e=>{if(e.target!==play && playing) pause();});
    reduced.addEventListener("change",pause);
    document.addEventListener("visibilitychange",sync);
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(root);
    show();sync();
    globalThis.EasyScenes?.register(root,{
      read:()=>kind==="send" ? [tick,mode,target] : [tick,mode],
      valid:([n,m,node])=>n>=min && n<=max && m>=0 && m<options.length &&
        (kind!=="send" || (node>=0 && node<picks.length)),
      restore([n,m,node=1]) { mode=m; target=node; manual(n); }
    });
  }
  document.querySelectorAll("[data-graph]").forEach(mount);
})();
