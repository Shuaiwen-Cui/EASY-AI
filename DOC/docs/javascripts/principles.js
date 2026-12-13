// Recompute each example from its controls so a shared frame is reproducible.
function principleLabs({tr, fmt}) {
  const pct = n => fmt(100*n, 1) + "%";
  const line = (name, value, fraction, color="ink") =>
    `<div class="pr-row ${color}"><span>${name}</span><strong>${value}</strong>
       <i><b style="width:${100*Math.max(0,Math.min(1,fraction))}%"></b></i></div>`;
  const table = (heads, rows) => `<div class="pr-table" style="--cols:${heads.length}">
    ${heads.map(h=>`<small>${h}</small>`).join("")}
    ${rows.map(([cls,...data])=>data.map(v=>`<b class="${cls}">${v}</b>`).join("")).join("")}</div>`;
  const note = msg => `<div class="pr-note">${msg}</div>`;
  const card = (title,body,footer) => `<div class="pr-frame"><strong>${title}</strong>${body}${note(footer)}</div>`;
  const lab = (label,max,draw,extra={}) => ({
    options: {label,min:0,max,step:1,seconds:1.6,initial:0,...extra},draw
  });
  const permutation = [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]];
  const rules = [tr("时段互异","All distinct"),"A < B","C ≠ 3","B = C + 1"];
  const modes = [tr("原表","Original"),"X₁","X₂","X₁ + X₂",tr("删除 X₁，重训","Refit without X₁")];
  const dirs = [tr("双向","Both ways"),tr("因果","Causal"),tr("交叉","Cross")];
  return {
    constraints:lab(tr("附加规则数","Extra rules"),3,x=>{
      let count=0;
      const rows=permutation.map(([a,b,c])=>{
        const pass=[a<b,c!==3,b===c+1].slice(0,x).every(Boolean);
        count+=Number(pass);
        return [pass?"teal":"off",a,b,c,pass?"✓":"×"];
      });
      return card(rules.slice(0,x+1).join(" · "),table(["A","B","C",tr("可行","Fits")],rows),
        tr("剩余方案","Remaining")+" · "+count+" / 6");
    },{seconds:2.5}),
    likelihood:lab(tr("正面次数","Heads"),4,k=>{
      const L=p=>p**k*(1-p)**(4-k), post=p=>L(p)*p*(1-p);
      const ml=k/4, map=(k+1)/6, pred=(k+2)/8;
      const curve=(f,m,c)=>{
        const pts=Array.from({length:121},(_,i)=>[16+2.4*i,132-114*f(i/120)/f(m)]);
        return `<g stroke="var(--a-${c})" fill="none" stroke-width="2.6">
          <polyline points="${pts.join(' ')}"/><path stroke-dasharray="3 4" stroke-width="1.3" d="M${16+288*m} 18v114"/>
          <circle cx="${16+288*m}" cy="18" r="4" fill="var(--a-${c})"/></g>`;
      };
      return card(tr("似然与后验 · 各自峰高设为 1","Likelihood and posterior · unit peak"),
        `<svg viewBox="0 0 320 156" aria-hidden="true"><path d="M16 12V132H304" fill="none" stroke="currentColor" opacity=".4"/>
        ${curve(L,ml,"line")}${curve(post,map,"teal")}
        <text x="12" y="149">0</text><text x="123" y="149">p = 0.5</text><text x="300" y="149">1</text></svg>`+
        line(tr("似然峰","MLE"),fmt(ml),ml)+line(tr("后验峰","MAP"),fmt(map),map,"teal"),
        tr("下次正面","Next head")+" · "+fmt(pred));
    },{initial:2,seconds:2.1}),
    shift:lab(tr("正例占比","Prevalence"),50,x=>{
      const tp=8*x,fp=100-x;
      return card(tr("每 1000 人 · 固定 TPR 和 FPR","Per 1000 · fixed TPR and FPR"),
        table(["",tr("报警","Alert"),tr("静默","Silent")],[
          ["teal",tr("正例","Positive"),tp,2*x],["tan",tr("负例","Negative"),fp,900-9*x]])+
        line(tr("真报警","True alerts"),tp,tp/(tp+fp),"teal")+
        line(tr("误报警","False alerts"),fp,fp/(tp+fp),"tan"),
        "PPV = "+tp+" / "+(tp+fp)+" = "+pct(tp/(tp+fp)));
    },{min:1,initial:10,seconds:0,speed:5,stops:[1,10,25],display:x=>x+"%"}),
    compare:lab(tr("只有 A 对","Only A correct"),14,t=>{
      const n=2*t+6;
      let term=1,sum=1;
      for(let i=1;i<=t;i++) { term*=(n-i+1)/i; sum+=term; }
      const prob=2*sum/2**n;
      const mass=[1];
      for(let i=1;i<=n;i++) mass.push(mass[i-1]*(n-i+1)/i);
      return card("A 80% · B 86% · "+tr("分歧 ","Split ")+n,table(["","B ✓","B ×"],[
        ["ink","A ✓",80-t,t],["teal","A ×",6+t,14-t]])+
        `<div class="pr-hist">${mass.map((m,i)=>`<i class="${i<=t||i>=n-t?'tan':'ink'}" style="height:${100*m/Math.max(...mass)}%"></i>`).join("")}</div>`+
        `<div class="pr-axis"><span>≤ ${t}</span><b>${tr("仅 A 对","A only")} · 0–${n}</b><span>≥ ${n-t}</span></div>`,
        tr("两端橙色区域","Both orange tails")+" · p = "+fmt(prob,5));
    },{stops:[0,7,14],seconds:1.15}),
    reliance:lab(tr("处理","Change"),4,x=>{
      let score=0;
      const rows=[0,0,1,1].map((y,i)=>{
        const alt=[1,0,0,1][i];
        const a=x===1||x===3?alt:y,b=x===2||x===3?alt:y;
        const pick=x===4?b:a;
        score+=Number(pick===y);
        return [pick===y?"teal":"tan",y,x===4?"–":a,b,pick,pick===y?"✓":"×"];
      });
      return card(modes[x]+" · "+(x===4?"ŷ = X₂":"ŷ = X₁"),
        table(["Y","X₁","X₂","ŷ",""],rows)+line(tr("准确率","Accuracy"),pct(score/4),score/4),
        tr("相对原表下降","Decrease from original")+" · "+(4-score)+"/4");
    },{display:x=>modes[x],seconds:2.4}),
    evidence:lab("P(S)",9,x=>{
      const s=x/10,wet=.2+.8*s;
      const tile=(n,cls)=>`<div class="${cls}" style="flex:${n}"></div>`;
      return card(tr("四种可能 · 面积代表概率","Four outcomes · area is probability"),
        `<div class="pr-area" aria-hidden="true">
         <div style="flex:1">${tile(1-s,"ink")}${tile(s,"teal")}</div>
         <div style="flex:4">${tile(1-s,"off")}${tile(s,"tan")}</div></div>`+
        line(tr("只下雨","Rain only"),pct(.2*(1-s)),.2*(1-s))+
        line(tr("雨和喷水","Both"),pct(.2*s),.2*s,"teal")+
        line(tr("只喷水","Sprinkler only"),pct(.8*s),.8*s,"tan")+
        line(tr("都没有","Neither"),pct(.8*(1-s)),.8*(1-s),"off"),
        "P(R | W) = 0.2 / "+fmt(wet,2)+" = "+fmt(.2/wet));
    },{min:1,initial:5,display:x=>fmt(x/10,1),stops:[1,5,9]}),
    routing:lab(tr("末位得分","Last score"),3,(x,mode)=>{
      const causal=mode===1,cross=mode===2;
      const m=causal?0:2**x,total=2+m;
      const vals=cross?[6,8,12]:[2,4,10];
      const out=(vals[0]+vals[1]+m*vals[2])/total;
      const from=cross?"Q₂ → E":"Q₂ → K";
      return card(dirs[mode||0]+" · "+from,
        table(["",tr("得分","Score"),"V",tr("权重","Weight")],vals.map((v,i)=>[
          i===2?(causal?"off":"teal"):"ink",(cross?"E":"K")+(i+1),i!==2?0:causal?"−∞":fmt(x*Math.LN2,2),v,fmt((i===2?m:1)/total,2)
        ]))+vals.map((v,i)=>line(tr("贡献 ","Term ")+(i+1),fmt(v*(i===2?m:1)/total,2),v*(i===2?m:1)/total/12,i===2?"teal":"ink")).join(""),
        tr("加权和","Weighted sum")+" = "+fmt(out));
    },{choice:tr("注意力","Attention"),choices:dirs.map((s,i)=>[s,i]),display:x=>x===0?"0":x+" × ln 2",seconds:2.1}),
    transfer:lab("t",10,x=>{
      const t=x/10;
      let old=0,now=0;
      const dots=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b],i)=>{
        const z=((10-x)*a+x*b)/10,yp=z>=0?1:-1;
        old+=Number(yp===a); now+=Number(yp===b);
        return `<g transform="translate(0,${25+32*i})"><text x="3" y="4">(${a}, ${b})</text>
         <path d="M80 0H296" stroke="currentColor" opacity=".2"/>
         <circle cx="${188+108*z}" cy="0" r="8" fill="var(--a-${b===1?"teal":"tan"})"/>
         <text x="${188+108*z}" text-anchor="middle" y="4" class="pr-sign">${b===1?"+":"−"}</text></g>`;
      });
      return card("z = (1 − t)x + ty",
        `<svg viewBox="0 0 320 164" aria-hidden="true"><path d="M188 8V138" stroke="currentColor" stroke-dasharray="4 3"/>
        ${dots.join("")}<text x="71" y="155">−1</text><text x="183" y="155">0</text><text x="291" y="155">1</text></svg>`+
        line(tr("旧任务 x","Old task x"),old+"/4",old/4)+line(tr("新任务 y","New task y"),now+"/4",now/4,"teal"),
        tr("点内符号是 y，右半边预测为正","Signs show y. Predict positive at or right of 0."));
    },{initial:0,stops:[0,5,10],display:x=>fmt(x/10,1),seconds:1.1}),
    adversary:lab("q",10,x=>{
      const q=x/10,d=.5/(.5+q),e=.5/(1.5-q);
      return card(tr("真实分布各占一半","Real data split evenly"),
        ["A","B"].map((key,i)=>line(tr("生成 ","Fake ")+key,pct(i?1-q:q),i?1-q:q)+
          line("D*("+key+")",fmt(i?e:d),i?e:d,"teal")).join(""),
        tr("追逐当前高分","Best against this fixed D")+" → "+(x===5?tr("两边同分","tie"):x>5?"B":"A"));
    },{initial:8,stops:[0,5,10],display:x=>fmt(x/10,1)}),
    game:lab(tr("右侧低分","Right low"),6,x=>{
      const best=Math.max(4,x),mean=(x+11)/2;
      const node=(cx,y,label,active)=>`<rect x="${cx-27}" y="${y-13}" width="54" height="26" rx="7" fill="var(--a-${active?"teal":"line"})" opacity=".15"/>
        <text x="${cx}" y="${y+4}" text-anchor="middle">${label}</text>`;
      return card(tr("向上回推 · 对手取小","Back up the tree · opponent takes min"),
        `<svg viewBox="0 0 320 171" aria-hidden="true"><g fill="none" stroke-width="2">
        <path d="M160 35L80 70 M80 96L40 134 M80 96L120 134 M160 35L240 70 M240 96L200 134" stroke="currentColor" opacity=".3"/>
        <path d="M240 96L280 134" stroke="currentColor" opacity=".3" stroke-dasharray="${x<=4?'3 5':'none'}"/>
        <path d="M160 35L${x<=4?80:240} 70 M${x<=4?80:240} 96l-40 38" stroke="var(--a-teal)" stroke-width="4"/></g>
        ${node(160,22,"max "+best,true)}${node(80,83,"min 4",x<=4)}${node(240,83,"min "+x,x>4)}
        ${[4,5,x,11].map((v,i)=>node(40+80*i,147,v,i===(x<=4?0:2))).join("")}</svg>`+
        line(tr("随机时左侧","Random left"),"4.5",4.5/11)+line(tr("随机时右侧","Random right"),fmt(mean,1),mean/11,"teal"),
        tr("对手取小","Minimax")+" → "+(x<=4?tr("左","left"):tr("右","right"))+" · "+tr("等概率","Uniform")+" → "+tr("右","right"));
    },{initial:1,stops:[1,4,6]})
  };
}

if (typeof module !== "undefined") module.exports = principleLabs;
