// Enumerate a finite version space. A boundary k leaves settings 1 through k dark.
(() => {
  "use strict";
  const levels=[1,2,3,4,5,6,7], cuts=[0,...levels];
  const paths=[[1,1,1,1,1,1,1],[1,1,1,1,1,10,1],[1,10,1,1,1,1,1]];
  const pools=[[2,2,2,2,2,2,2],[1,1,1,4,5,1,1],[1,1,1,1,4,5,1],[0,0,0,7,7,0,0]];
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const pct=x=>Number((x*100).toFixed(2))+"%";
  const fmt=x=>String(+x.toFixed(4));
  function trace(k,first) {
    const history=[];
    let lo=0,hi=7;
    while(lo<hi) {
      const query=first===0 ? lo+1 : history.length===0 ? first : Math.ceil((lo+hi)/2);
      const on=query>k;
      if(on)hi=query-1;else lo=query;
      history.push({query,on,lo,hi});
    }
    return history;
  }
  function snapshot(k,first,time){
    const plan=trace(k,first), taken=plan.slice(0,time);
    const {lo,hi}=taken.at(-1)||{lo:0,hi:7};
    const tried=taken.map(v=>v.query);
    return {tried,lo,hi,count:hi-lo+1,
      done:lo===hi, next:plan[taken.length]?.query,
      states:levels.map(i=>i<=lo?"off":i>hi?"on":"unknown")};
  }
  const bits=j=>-(j/8)*Math.log2(j/8)-(1-j/8)*Math.log2(1-j/8);
  // Count mistakes separately in the j possible lit worlds and the 8-j dark worlds.
  function risks(j,weights) {
    const before=[], lit=[], dark=[];
    for (const i of levels) {
      const w=weights[i-1];
      before.push(w*Math.min(i,8-i));
      lit.push(i<j?w*Math.min(i,j-i):0);
      dark.push(i>j?w*Math.min(i-j,8-i):0);
    }
    const after=lit.map((v,i)=>v+dark[i]), denom=8*sum(weights);
    return {before,lit,dark,after,denom,prior:sum(before),post:sum(after),gain:sum(before)-sum(after)};
  }
  function rank(weights) {
    const losses=levels.map(j=>risks(j,weights).post);
    return {losses,optimal:levels.filter(j=>losses[j-1]===Math.min(...losses))};
  }
  function evaluate(counts,k) {
    const errors=levels.map(i=>Number((i>4)!==(i>k)));
    const missing=levels.filter(i=>counts[i-1]===0);
    const size=sum(counts);
    const tickets=counts.flatMap((n,i)=>Array.from({length:n},()=>{
      const loss=errors[i];
      return {id:i+1, loss, weighted:size*loss/(7*n)};
    }));
    const truth=sum(errors)/7, raw=sum(tickets.map(x=>x.loss))/size;
    const adjusted=sum(tickets.map(x=>x.weighted))/size;
    const variance=sum(tickets.map(x=>(x.weighted-adjusted)**2))/size;
    return {errors,missing,tickets,truth,raw,adjusted,variance};
  }
  const make=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
  const pill=(label,content)=>`<span>${label}<b>${content}</b></span>`;
  const readings=(...cells)=>`<div class="aq-stats">${cells.map(a=>pill(...a)).join("")}</div>`;
  const heading=(name,value)=>`<div class="aq-heading"><b>${name}</b><span>${value}</span></div>`;
  const group=(title,art)=>`<div class="aq-block">${title}${art}</div>`;
  const chips=(content,count,cls="")=>`<div class="aq-grid ${cls}" style="--aq-cols:${count}">${content}</div>`;
  const verdict=(state,t)=>state==="off"?t("暗","Off"):state==="on"?t("亮","On"):"?";
  function searchView(time,first,k,t) {
    const a=snapshot(k,0,time),b=snapshot(k,first,time);
    function board(title,frame) {
      const {lo,hi,states,tried,done,next}=frame;
      const score=done?"k = "+lo:t("还可能有 ","")+frame.count+t(" 种"," cuts left");
      const lamps=chips(levels.map((i,j)=>{
        const key=states[j],triedHere=tried.includes(i);
        const by=triedHere?t("实测","Tested"):i===next?t("下次","Next"):key==="unknown"?t("未知","Unknown"):t("推断","Inferred");
        const value=verdict(key,t);
        return `<div class="aq-lamp aq-${key} ${triedHere?"aq-tried":""} ${i===next?"aq-next":""}" title="${i} · ${by}">
          <small>${i}</small><div><i></i><b>${value}</b></div><span>${triedHere?"✓":i===next?"↓":key==="unknown"?"·":"∴"}</span></div>`;
      }).join(""),7,"aq-levels");
      const cutsBar=`<div class="aq-cuts"><span>k</span>`+
        chips(make(8,i=>`<b class="${i>=lo&&i<=hi?"aq-feasible":""}">${i}</b>`),8)+`</div>`;
      const path=tried.join(" → ")||"—";
      return group(heading(title,score),lamps+cutsBar+`<div class="aq-path">${t("测过","Tested")}　${path}</div>`);
    }
    const html=board(t("逐档测试","In order"),a)+board(t("首问后对半查","Split after first test"),b)
      +readings([t("真实 k","True k"),k],[t("逐档次数","In order"),a.tried.length],[t("对半次数","Split"),b.tried.length]);
    const picked=b.tried.at(-1);
    const caption=b.done?t("下图只剩一种可能，剩下的档位靠推断也能填齐。换个真实 k，再比较需要测几次。","The lower panel has one possible cut. Deduction completes the row. Change the true k and compare the cost.") :
      !picked?t("先猜下图第一问的答案。若灯亮，分界 k 在所测档位左侧。若灯暗，k 至少等于该档。","Predict the first result below. Light means k is smaller than the setting. Darkness means k is at least that large."):
      t(`第 ${picked} 档${picked>k?"亮了":"没亮"}，所以 k ${picked>k?"小于":"至少为"} ${picked}。下一问测第 ${b.next} 档。`,
        `Setting ${picked} is ${picked>k?"on":"off"}, so k is ${picked>k?"less than":"at least"} ${picked}. Test ${b.next} next.`);
    const summary=f=>`k ∈ [${f.lo}, ${f.hi}] · ${f.tried.join(", ")||"—"}`;
    const status=t("逐档 ","In order ")+summary(a)+t("，对半 ",". Split ")+summary(b);
    return {html,status,caption};
  }
  function bars(values,top,pick,optimal=[],tone="base") {
    return chips(values.map((v,i)=>`<div class="aq-col aq-${tone} ${pick===i+1?"aq-picked":""} ${optimal.includes(i+1)?"aq-win":""}">
      <b>${v}</b><div><i style="height:${100*v/top}%"></i></div><span>${i+1}</span></div>`).join(""),7,"aq-bars");
  }
  function riskView(j,mode,t) {
    const weights=paths[mode];
    const {before,lit,dark,after,denom,prior,post,gain}=risks(j,weights);
    const {losses,optimal}=rank(weights);
    const cap=Math.max(...before);
    const columns=chips(levels.map((i,z)=>`<div class="aq-col aq-twins ${i===j?"aq-picked":""}">
      <small>×${weights[z]}</small><div>
        <i style="height:${100*before[z]/cap}%"></i><i style="height:${100*after[z]/cap}%"></i>
      </div><b><em>${before[z]}</em><i>→</i><em>${after[z]}</em></b><span>${i}</span></div>`).join(""),7,"aq-bars");
    const key=`<div class="aq-legend"><span>${t("查询前","Before")}</span><span>${t("查询后","After")}</span></div>`;
    const split=`<div class="aq-split" style="--aq-split:${12.5*j}%"><b>${t("亮","On")} ${j}/8</b><b>${t("暗","Off")} ${8-j}/8</b></div>`;
    const html=group(heading(t("第 "+j+" 档的两种答案","Two answers at "+j),fmt(bits(j))+" bit"),split)+
      group(heading(t("各档错几次","Mistakes by setting"),key),columns)+
      group(heading(t("改问别档，还会错几次？","Errors left per query"),t("最少 · ","Min · ")+optimal.join(", ")),bars(losses,Math.max(...losses),j,optimal,"loss"))+
      readings([t("查询前","Before"),prior+"/"+denom],[t("查询后","After"),post+"/"+denom],[t("少错","Saved"),gain]);
    const caption=t(`若灯亮，在这张表里错 ${sum(lit)} 次。若灯暗，错 ${sum(dark)} 次。两组已按出现次数计数，合起来就是 ${post} 次。`,
      `The lit cases account for ${sum(lit)} errors and the dark cases for ${sum(dark)}. Counts already reflect frequency. This gives ${post} errors in all.`);
    const status=t("亮的概率 ","Chance of light ")+j+"/8. "+t("剩余错误 ","Errors left ")+post+"/"+denom+". "+t("最佳查询 ","Best query ")+optimal.join(", ");
    return {html,status,caption};
  }

  function auditView(i,mode,cut,t){
    const counts=pools[mode], k=5+cut;
    const {errors,tickets,missing,truth,raw,adjusted,variance}=evaluate(counts,k);
    const {id,loss,weighted}=tickets[i-1];
    const row=(label,entry)=>`<div class="aq-row"><b>${label}</b>${chips(make(7,j=>`<span class="${j+1===id?"aq-current":""} ${errors[j]?"aq-err":""}">${entry(j)}</span>`),7)}</div>`;
    const model=row(t("档位","Level"),j=>j+1)+row(t("预测","Guess"),j=>verdict(j>=4?"on":"off",t))+
      row(t("实际","Truth"),j=>verdict(j>=k?"on":"off",t))+row(t("签数","Tickets"),j=>counts[j]);
    const grid=chips(tickets.map((a,n)=>`<div class="aq-ticket ${a.loss?"aq-wrong":""} ${i===n+1?"aq-selected":""}">
      <small>${a.id}</small><b>${a.loss?"×":"✓"}</b></div>`).join(""),7,"aq-pool");
    const piece=loss?"1 × 2/"+counts[id-1]+" = "+fmt(weighted):"0 × 2/"+counts[id-1]+" = 0";
    const average=missing.length?t("缺档","Gaps"):pct(adjusted);
    const html=group(heading(t("固定模型 · k̂ = 4","Fixed model · k̂ = 4"),"k = "+k),model)+
      group(heading(t("14 张等可能的签","14 equally likely tickets"),t("错 ","Errors ")+sum(tickets.map(x=>x.loss))+"/14"),grid+
        `<div class="aq-formula">${t("这张签的贡献","Selected contribution")}　${piece}</div>`)+
      group(heading(t("所有签的平均结果","Average over all tickets"),t("单次方差 ","Var. ")+(missing.length?"—":fmt(variance))),
        readings([t("直接算","Raw"),pct(raw)],[t("校正后","Adjusted"),average],[t("真实值","True"),pct(truth)]));
    const caption=missing.length?t("只会抽到第 4、5 档。切换真实 k，签面结果不变，真实错误率却变了。",
      "Only settings 4 and 5 appear. Change the true k. The tickets look identical while the true error rate changes.") :
      t(`抽中第 ${id} 档。它有 ${counts[id-1]} 张签，每张的权重是 2 除以这个签数。逐张看贡献，比较哪种抽法波动大。`,
        `Setting ${id} has ${counts[id-1]} tickets. Each gets weight 2 divided by this count. Compare how much the contributions vary.`);
    return {html,caption,status:t("第 ","Level ")+id+". "+piece+". "+t("直接算 ","Raw ")+pct(raw)+t("，校正后 ",". Adjusted ")+average+t("，真实值 ",". True ")+pct(truth)};
  }
  if(typeof module!=="undefined")module.exports={paths,pools,trace,snapshot,bits,risks,rank,evaluate,searchView,riskView,auditView};
  if(typeof document==="undefined")return;
  const t=(cn,en)=>document.documentElement.lang.startsWith("zh")?cn:en;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function mount(root){
    const kind=root.dataset.acquire;
    const ask=kind==="ask",risk=kind==="risk";
    const title=ask?t("定位明暗分界","Find the boundary"):risk?t("只准问一次","Only one test"):t("错了几档？","How many errors?");
    const label=ask?t("轮次","Round"):risk?t("查询档位","Test level"):t("签号","Ticket");
    const choices=ask?levels:risk?t(["均匀","6 档 ×10","2 档 ×10"],["Even","6 ×10","2 ×10"]):
      t(["均匀","偏 4、5","偏 5、6","只测 4、5"],["Even","Favor 4, 5","Favor 5, 6","Only 4, 5"]);
    const cutsToUse=ask?cuts:risk?[]:[5,6];
    const group=(key,title,values)=>`<div class="aq-options" role="group" aria-label="${title}"><strong>${title}</strong><div>${values.map(v=>button(key,v)).join("")}</div></div>`;
    const button=(key,text)=>`<button type="button" class="aq-${key}">${text}</button>`;
    const preset=ask?[1,3,5]:risk?[4,1,0]:[9,1,1];
    const lo=ask?0:1, hi=ask||risk?7:14;
    let [tick,mode,cut]=preset;
    let playing=!reduced.matches&&!globalThis.EasyMotion?.paused, visible=false, timer;
    root.setAttribute("role","group");
    root.setAttribute("aria-label",title);
    root.innerHTML=`<div class="aq-head"><strong>${title}</strong><div>${button("play","")}${button("reset",t("复位","Reset"))}</div></div>
      ${group("mode",ask?t("首问档位","First test"):risk?t("使用次数","Usage"):t("抽法","Draws"),choices)}
      ${risk?"":group("cut",t("真实 k","True k"),cutsToUse)}
      <div class="aq-tools">${button("prev","−")}<label><span></span><input type="range" aria-label="${label}" min="${lo}" max="${hi}" step="1"></label>${button("next","+")}</div>
      ${ask?`<div class="aq-key">✓ ${t("实测","Tested")}　∴ ${t("推断","Inferred")}　↓ ${t("下一档","Next")}</div>`:""}
      <div class="aq-scene"></div>
      <div class="aq-caption"></div>
      <span class="aq-status" role="status" aria-live="polite"></span>`;
    const get=id=>root.querySelector(".aq-"+id);
    const pressed=(key,current)=>root.querySelectorAll(".aq-"+key).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===current)));
    const play=get("play"),input=root.querySelector("input");
    get("prev").setAttribute("aria-label",t("后退一步","Go back one"));
    get("next").setAttribute("aria-label",t("前进一步","Advance one"));
    function paint(announce=false){
      const f=ask?searchView(tick,mode+1,cut,t):risk?riskView(tick,mode,t):auditView(tick,mode,cut,t);
      const value=label+" "+tick+" / "+hi;
      pressed("mode",mode);pressed("cut",cut);
      get("scene").innerHTML=f.html;
      get("caption").textContent=f.caption;
      input.value=tick;
      input.setAttribute("aria-valuetext",value);
      root.querySelector("label span").textContent=value;
      get("prev").setAttribute("aria-disabled",String(tick===lo));
      get("next").setAttribute("aria-disabled",String(tick===hi));
      if(announce)get("status").textContent=value+". "+f.status;
    }
    function sync(){
      clearTimeout(timer);
      play.textContent=playing?t("暂停","Pause"):t("播放","Play");
      play.dataset.playing=String(playing);
      if(!playing||!visible||document.hidden)return;
      const last=ask?Math.max(trace(cut,0).length,trace(cut,mode+1).length):hi;
      timer=setTimeout(()=>{tick=tick>=last?lo:tick+1;paint();sync();},tick>=last?2900:risk||ask?2650:1750);
    }
    const pause=()=>{playing=false;sync();};
    const set=value=>{pause();tick=Math.max(lo,Math.min(hi,value));paint(true);};
    play.onclick=()=>{playing=!playing;sync();};
    get("reset").onclick=()=>{[tick,mode,cut]=preset;set(tick);};
    get("prev").onclick=()=>set(tick-1);
    get("next").onclick=()=>set(tick+1);
    input.onpointerdown=pause;
    input.oninput=()=>set(Number(input.value));
    root.querySelectorAll(".aq-mode").forEach((b,i)=>b.onclick=()=>{mode=i;set(tick);});
    root.querySelectorAll(".aq-cut").forEach((b,i)=>b.onclick=()=>{cut=i;set(tick);});
    root.addEventListener("focusin",e=>{if(playing&&e.target!==play)pause();});
    reduced.addEventListener("change",pause);
    document.addEventListener("visibilitychange",sync);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(root);
    paint();sync();
    globalThis.EasyScenes?.register(root,{
      read:()=>[tick,mode,cut],
      valid:([i,m,c])=>i>=lo&&i<=hi&&m>=0&&m<choices.length&&c>=0&&c<Math.max(cutsToUse.length,1),
      restore:([i,m,c])=>{mode=m;cut=c;set(i);}
    });
  }
  document.querySelectorAll("[data-acquire]").forEach(mount);
})();
