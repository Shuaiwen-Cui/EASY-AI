// Illustrative data only. Decimal SI units unless a lesson explicitly uses KiB.
function infraLabs({tr,fmt}) {
  const lab=(label,min,max,initial,draw,extra={})=>({
    options:{label,min,max,initial,step:1,seconds:1.85,...extra},draw
  });
  const card=(label,body,note)=>`<div class="pr-frame inf"><strong>${label}</strong>${body}<div class="pr-note">${note}</div></div>`;
  const range=n=>Array.from({length:n},(_,i)=>i);
  const sum=ns=>ns.reduce((a,b)=>a+b,0);
  const colors=["ink","teal","tan","slate"];
  const chip=(label,c=0)=>`<b class="if-chip ${colors[c]}">${label}</b>`;
  const legend=labels=>`<div class="if-key">${labels.map((s,i)=>chip(s,i)).join("")}</div>`;
  // Segments on a common time or capacity scale. Unfilled space remains visible.
  const track=(total,parts)=>`<div class="if-track">${parts.map(([left,len,c,label=""])=>`<span class="${colors[c]}" style="left:${left*100/total}%;width:${len*100/total}%">${label}</span>`).join("")}</div>`;
  const stacked=(total,widths)=>track(total,widths.map((n,i)=>[sum(widths.slice(0,i)),n,i]));
  const row=(label,value)=>`<div class="if-row"><span>${label}</span><b>${value}</b></div>`;
  const metric=(title,value,max,unit,c=0)=>row(title,value+unit)+track(max,[[0,value,c]]);
  const time=n=>n+" ms";
  const phases=[tr("输入","Input"),tr("矩阵乘","Matmul"),tr("其余计算","Other ops"),tr("通信等待","Sync wait")];
  const levels=["DP","ZeRO-1","ZeRO-2","ZeRO-3"];
  const sizes=[1,2,4,8];
  const loads=[[60,60,45,150],[100,99,80,140],[120,84,90,180],[140,70,95,300]];
  return {
    profile:lab(tr("矩阵乘提速","Matmul speedup"),1,8,1,x=>{
      const before=[20,40,20,20],after=[20,40/x,20,20];
      return card(tr("一次更新 · 同一时间轴","One update · same time scale"),
        legend(phases)+row(tr("原始","Baseline"),"100 ms")+stacked(100,before)+
        row(tr("优化后","Optimized"),time(fmt(sum(after),1)))+stacked(100,after)+
        after.map((n,i)=>row(phases[i],time(fmt(n,1)))).join(""),
        tr("端到端提速","Overall speedup")+" · "+fmt(100/sum(after),2)+"×");
    },{display:x=>x+"×",stops:[1,4,8]}),
    roofline:lab(tr("批大小","Batch"),1,64,8,b=>{
      const mem=4+b/10,compute=b/5,ai=8*b/mem,perf=Math.min(40,ai);
      const cx=25+ai*4.5,cy=134-2.55*perf;
      const svg=`<svg viewBox="0 0 320 166" aria-hidden="true">
        <path d="M25 14V134H308" stroke="currentColor" opacity=".42" fill="none"/>
        <path d="M25 134L205 32" stroke="var(--a-teal)" stroke-width="3"/>
        <path d="M205 32H306" stroke="var(--a-line)" stroke-width="3"/>
        <path d="M205 32V134 M${cx} 134V${cy}H25" stroke="currentColor" opacity=".5" stroke-dasharray="3 3" fill="none"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="var(--a-tan)"/>
        <text x="4" y="36">40</text><text x="32" y="17">TFLOP/s</text><text x="15" y="150">0</text>
        <text x="197" y="150">40</text><text x="240" y="151">FLOP/B</text></svg>`;
      return card(tr("屋顶模型 · 性能上界","Roofline · upper bound"),
        svg+row(tr("算术强度","Arithmetic intensity"),fmt(ai,2)+" FLOP/B")+
        metric(tr("搬运下界","Memory floor"),Number(fmt(mem,1)),13," ms",1)+
        metric(tr("计算下界","Compute floor"),Number(fmt(compute,1)),13," ms"),
        (b===40?tr("交点","Knee"):b<40?tr("带宽受限","Bandwidth bound"):tr("算力受限","Compute bound"))+" · ≤ "+fmt(perf,2)+" TFLOP/s");
    },{seconds:0,speed:6,stops:[1,8,40,64]}),
    prefetch:lab(tr("每批准备时间","Input per batch"),1,10,8,d=>{
      const cpu=[],gpu=[],serial=[];
      let end=0;
      for(let i=0;i<4;i++){
        serial.push([i*(d+5),d,0],[i*(d+5)+d,5,1]);
        cpu.push([i*d,d,0,i+1]);
        const ready=(i+1)*d;
        end=Math.max(end,ready)+5;
        gpu.push([end-5,5,1,i+1]);
      }
      const total=4*(d+5);
      return card(tr("4 批 · 每批计算 5 ms","4 batches · GPU 5 ms each"),
        legend([tr("准备","Prepare"),tr("计算","Compute")])+
        row(tr("串行","Serial"),time(total))+track(total,serial)+
        row("CPU",time(4*d))+track(total,cpu)+row("GPU",time(end))+track(total,gpu)+
        row(tr("首次等待","Initial wait"),time(d))+row(tr("之后空等","Later idle"),time(end-d-20)),
        tr("重叠后耗时","Overlapped")+" · "+time(end));
    },{stops:[2,5,8],display:time}),
    collective:lab(tr("环上轮次","Ring step"),0,6,0,x=>{
      // Rank i first sends block i. After 3 reductions rank i owns block i+1.
      const cells=range(4).map(i=>range(4).map(()=>i+1));
      for(let step=0;step<x;step++){
        const messages=range(4).map(i=>{
          const j=(i-step+8)%4;
          return [(i+1)%4,j,cells[i][j]];
        });
        for(const [r,j,v] of messages) cells[r][j]=step<3?cells[r][j]+v:v;
      }
      const grid=range(4).map(i=>`<b>G${i}</b>`+cells[i].map((v,j)=>{
        const owned=(i+1)%4===j;
        return chip(v,v===10?(owned?1:0):3);
      }).join("")).join("");
      return card(x===0?tr("每行一张卡","One row per device"):x<=3?"ReduceScatter":"AllGather",
        `<div class="if-matrix"><i></i><b>A</b><b>B</b><b>C</b><b>D</b>${grid}</div>`+
        legend([tr("已收齐","Gathered"),tr("归约完成","Reduced")])+
        row(tr("每卡累计发出","Sent per GPU"),x+" MB")+
        row(tr("A 块本轮传输","Block A transfer"),x===0?"—":"G"+((x-1)%4)+" → G"+(x%4)),
        "G0 → G1 → G2 → G3 → G0");
    },{stops:[0,3,6],seconds:2.2}),
    sharding:lab(tr("分片方式","Sharding"),0,3,0,x=>{
      const resident=[x>=3 ? 0.5 : 2,x>=2 ? 0.5 : 2,x>=1?3:12];
      const extra=x===3 ? 0.5 : 0,peak=sum(resident)+4+extra;
      const labels=[tr("权重","Weights"),tr("梯度","Gradients"),tr("优化器含主副本","Optimizer + master")];
      return card(levels[x]+" · 4 GPU",
        row(tr("单卡常驻状态","Resident per GPU"),sum(resident)+" GB")+stacked(16,resident)+
        resident.map((n,i)=>row(chip(labels[i],i),n+" GB")).join("")+
        row(tr("激活与工作区","Activations + scratch"),"4 GB")+
        row(tr("临时聚合","Gather buffer"),extra+" GB")+
        track(20,[[0,sum(resident),0],[sum(resident),4,1],[sum(resident)+4,extra,2]]),
        tr("估算峰值","Estimated peak")+" · "+peak+" GB");
    },{display:x=>levels[x],seconds:2.6}),
    pipelinepp:lab(tr("微批数","Microbatches"),1,8,2,m=>{
      const ticks=m+3;
      const lanes=range(4).map(i=>row(tr("阶段 ","Stage ")+(i+1),m+" / "+ticks)+
        track(ticks,range(m).map(j=>[j+i,1,j%4,j+1]))).join("");
      return card(tr("前向流水线 · 数字是微批编号","Forward pass · numbers identify microbatches"),
        lanes+row(tr("忙碌格","Busy slots"),4*m)+row(tr("空泡格","Idle slots"),12),
        tr("理想利用率","Ideal utilization")+" · "+fmt(100*m/ticks,1)+"%");
    },{stops:[1,4,8]}),
    recovery:lab(tr("保存间隔","Interval"),1,12,4,x=>{
      const t=x*5,write=100/t,replay=t/4;
      return card(tr("每 100 分钟有效训练","Per 100 useful training minutes"),
        metric(tr("写入用时","Writing"),Number(fmt(write,2)),20," min",0)+
        metric(tr("重复计算","Replay"),replay,20," min",1)+
        row(tr("合计损耗","Total overhead"),fmt(write+replay,2)+" min")+
        stacked(22,[write,replay]),
        tr("相对损耗","Relative overhead")+" · "+fmt(write+replay,2)+"%");
    },{display:x=>x*5+" min",stops:[1,4,12]}),
    paging:lab(tr("每页词元","Tokens per page"),0,3,2,x=>{
      const b=sizes[x],lengths=[3,5,6],reserved=n=>b*Math.ceil(n/b);
      const used=sum(lengths.map(reserved)),need=reserved(4);
      const slots=lengths.flatMap((n,i)=>range(reserved(n)).map(j=>j<n?i:-1));
      const grid=range(24/b).map(p=>`<div class="if-page">${range(b).map(j=>{
        const v=slots[p*b+j];
        return v==null?"<i>·</i>":v===-1?"<i>×</i>":chip("ABC"[v],v);
      }).join("")}</div>`).join("");
      return card("A 3 · B 5 · C 6",
        `<div class="if-pages">${grid}</div>`+row(tr("页内余量 ×","Slack ×"),used-14)+
        row(tr("整页空位 ·","Free slots ·"),24-used)+row(tr("D 需分配","D needs"),need),
        used+need<=24?tr("D 可入场","D admitted"):tr("D 等待整页","D waits for a page"));
    },{display:x=>String(sizes[x]),seconds:2.5}),
    prefilling:lab(tr("每块输入词元","Prompt chunk"),0,3,2,x=>{
      const k=sizes[x],n=8/k,parts=[];
      for(let i=0;i<n;i++) parts.push([i*(k+2),k+1,0],[i*(k+2)+k+1,1,1]);
      return card(tr("从 A 上次出词开始计时","Clock starts after A emits"),
        legend([tr("B 预填充","B prefill"),tr("A 解码","A decode")])+
        track(24,parts)+`<div class="pr-axis"><b>0</b><b>12</b><b>24 ms</b></div>`+
        metric(tr("B 首词延迟","B time to first token"),7+2*n,24," ms")+
        metric(tr("A 最长间隔","A longest gap"),k+2,24," ms",1),
        tr("B 的分块数","B chunks")+" · "+n);
    },{display:x=>String(sizes[x]),seconds:2.4}),
    goodput:lab(tr("每 10 秒完成量","Completions per 10 s"),0,3,1,x=>{
      const [n,on,fast,slow]=loads[x],p99=Math.ceil(.99*n)<=on?fast:slow;
      return card(tr("100 ms 内算达标","Deadline 100 ms"),
        legend([tr("达标","On time"),tr("超时","Late")])+
        row(time(fast),on)+row(time(slow),n-on)+stacked(140,[on,n-on])+
        row("P99",time(p99))+metric(tr("总吞吐","Throughput"),n/10,14," req/s",1)+
        metric(tr("有效吞吐","Goodput"),on/10,14," req/s"),
        tr("按时比例","On time")+" · "+fmt(100*on/n,1)+"%");
    },{display:x=>String(loads[x][0]),seconds:2.5})
  };
}
if(typeof module!=="undefined") module.exports=infraLabs;
