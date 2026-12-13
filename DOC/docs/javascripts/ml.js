// All examples are small enough to enumerate. No sampling noise on replay.
function mlLabs({tr,fmt}) {
  const range=n=>Array.from({length:n},(_,i)=>i);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const mean=xs=>sum(xs)/xs.length;
  const lab=(label,min,max,initial,draw,extra={})=>({
    options:{label,min,max,initial,step:1,seconds:2.3,...extra},draw
  });
  const card=(title,view,result)=>`<div class="pr-frame ml-view"><strong>${title}</strong>${view}<div class="pr-note">${result}</div></div>`;
  const row=(key,value)=>`<div class="ml-row"><span>${key}</span><b>${value}</b></div>`;
  const table=(heads,rows)=>`<div class="pr-table" style="--cols:${heads.length}">
    ${heads.map(h=>`<small>${h}</small>`).join("")}
    ${rows.map(([cls,...ds])=>ds.map(v=>`<b class="${cls}">${v}</b>`).join("")).join("")}</div>`;
  const svg=(h,view)=>`<svg viewBox="0 0 320 ${h}" aria-hidden="true">${view}</svg>`;
  const line=(x,y,u,v,c="grid",w=1,d="none")=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="var(--a-${c})" stroke-width="${w}" stroke-dasharray="${d}"/>`;
  const txt=(x,y,s,cls="")=>`<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  const dot=(x,y,c="line",r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--a-${c})"/>`;
  const path=(pts,c)=>`<polyline fill="none" points="${pts.join(" ")}" stroke-width="2.6" stroke="var(--a-${c})"/>`;
  const signed=(v,p=2)=>v>0?"+"+fmt(v,p):fmt(v,p);
  const opts=xs=>xs.map((s,i)=>[s,i]);
  // With gains -1 and 3 equally likely, a sample with k wins has mean -1+4k/n.
  function distribution(n) {
    const pmf=[2**(-n)];
    for(let k=1;k<=n;k++) pmf.push(pmf[k-1]*(n-k+1)/k);
    const quantile=q=>{
      let cdf=0;
      return -1+4*pmf.findIndex(p=>(cdf+=p)>=q)/n;
    };
    return {n,pmf,se:2/Math.sqrt(n),left:sum(pmf.slice(0,Math.floor(n/4)+1)),
      low:quantile(.025),high:quantile(.975)};
  }
  const histogram=({n,pmf,low,high},interval=false)=>{
    const peak=Math.max(...pmf),bar=Math.min(23,210/n);
    const axis=v=>24+68*(v+1);
    return svg(116,
      (interval?line(axis(low),88,axis(high),88,"teal",5):"")+
      line(24,82,296,82,"faint")+line(92,7,92,84,"tan",1,"3 3")+
      pmf.map((p,k)=>{
        const v=-1+4*k/n,h=Math.max(.5,68*p/peak);
        const c=interval?(v>=low&&v<=high?"teal":"faint"):(v<=0?"tan":"line");
        return `<rect x="${axis(v)-bar/2}" y="${82-h}" width="${bar}" height="${h}" rx="1.8" fill="var(--a-${c})"/>`;
      }).join("")+[-1,0,1,2,3].map(v=>txt(axis(v),108,v)).join(""));
  };
  const sizes=[1,2,4,8,16,32];
  const gaps=[50,25,10,5,2,1,0];
  const radii=[.9,1,Math.SQRT2,2,Math.sqrt(5),3];
  // Synthetic training data. Label flips affect only the training rows.
  // All candidate thresholds and tie rules are fixed before validation.
  const clinicXs=range(11).map(i=>i-5);
  const clinicVal=clinicXs.flatMap(v=>[v-.25,v+.25]);
  const flipLabels=[tr("无","None"),"0","1","2","3","4","5"];
  function fitRules(labels) {
    const cuts=range(12).map(i=>i-5.5);
    const num=t=>String(t).replace("-","−");
    const errors=({predict})=>sum(clinicXs.map((v,i)=>Number(predict(v)!==labels[i])));
    // Retain the actual winning threshold so the reader can trace each prediction.
    const best=rules=>rules.reduce((a,b)=>errors(a)<=errors(b)?a:b);
    const stump=best(cuts.flatMap(t=>[
      {predict:v=>v>t, label:"x > "+num(t)},
      {predict:v=>v<t, label:"x &lt; "+num(t)}
    ]));
    const outside=best(cuts.flatMap((l,i)=>cuts.slice(i+1).map(r=>({
      predict:v=>v<l||v>r,
      label:"x &lt; "+num(l)+tr(" 或 "," or ")+"x > "+num(r)
    }))));
    const symmetric=best(cuts.filter(t=>t>=-.5).map(t=>({
      predict:v=>Math.abs(v)>t, label:"|x| > "+num(t)
    })));
    const nearest={predict:v=>labels[Math.round(v)+5],label:tr("最近的训练点为 1","Closest training label is 1")};
    return [[tr("单阈值","One cut"),stump],[tr("双阈值","Two cuts"),outside],
      ["|x|",symmetric],["1-NN",nearest]];
  }
  // Only seeds enter the labelling loop. The audit labels stay hidden until scoring.
  function propagate(rounds,extraSeed) {
    let state=range(11).map(i=>i===0?0:i===10||(extraSeed&&i===5)?1:null);
    const birth=state.map(v=>v===null?-1:0);
    for(let t=1;t<=rounds;t++){
      const prev=state;
      state=prev.map((value,i)=>{
        if(value!==null)return value;
        const votes=[prev[i-1],prev[i+1]].filter(v=>v!==null);
        if(!votes.length || votes.some(v=>v!==votes[0]))return null;
        birth[i]=t;
        return votes[0];
      });
    }
    return {state,birth};
  }
  const pvals=[.003,.011,.014,.030,.048,.090,.180,.320,.540,.900];
  const kernelPoints=[[-1,-1],[1,-1],[-1,1],[1,1]];
  const folds=[[1,4],[1,4],[7,2]];
  const handoff=tr("留出组","Holdout");
  // The prologue's five observations are the only training records throughout.
  const diary=[2,5,5,7,11].map((pages,i)=>{
    const x=i+1;
    return {x,pages,label:Number(pages>=6),p:1/(1+Math.exp(3-x))};
  });
  const errorsAt=w=>mean(diary.map(({x,pages})=>(w*x-pages)**2));
  const meanTime=mean(diary.map(d=>d.x)),meanPages=mean(diary.map(d=>d.pages));
  const percent=p=>fmt(p*100,1)+"%";
  // Both charts keep the same scales and ordering when we introduce a threshold.
  function probabilityChart(focus,cutoff){
    const Y=p=>158-117*p;
    return svg(197,[0,.5,1].map(v=>line(34,Y(v),312,Y(v))+txt(15,Y(v)+5,v)).join("")+
      diary.map(({x,p,label})=>{
        const a=64+52*(x-1),hit=cutoff!=null&&Number(p>=cutoff)!==label;
        const color=hit?"red":focus===x?"line":"teal";
        return line(a,Y(0),a,Y(p),color,13)+
          txt(a,179,"x="+x)+txt(a,18,"y="+label)+
          (hit?line(a-15,188,a+15,188,"red",3):"");
      }).join("")+(cutoff==null?"":line(34,Y(cutoff),312,Y(cutoff),"tan",2.5,"5 3"))+
      diary.map(({x,p})=>txt(64+52*(x-1),Y(p)-10,percent(p),"ml-cut")).join(""));
  }
  return {
    diarysplit:lab(tr("第六次页数","Held-out pages"),9,16,12,y=>{
      const train=meanPages,pooled=(train*diary.length+y)/(diary.length+1);
      const Y=v=>181-9*v;
      const chart=svg(221,line(14,181,311,181)+line(254,15,254,208,"faint",1,"4 4")+
        [...diary,{x:6,pages:y}].map(({x,pages})=>{
          const a=42+43*(x-1)+(x===6?25:0);
          return line(a,181,a,Y(pages),x===6?"tan":"teal",15)+
            txt(a,Y(pages)-(pages===5?31:14),pages)+txt(a,205,x);
        }).join("")+line(14,Y(train),310,Y(train),"line",2.6)+
        line(14,Y(pooled),310,Y(pooled),"tan",2.5,"5 4"));
      return card(tr("前五次训练 · 第六次测试","Train on 1–5 · test on 6"),chart+
        row(tr("实线 · 训练均值","Solid · training mean"),fmt(train,2))+
        row(tr("虚线 · 混入测试","Dashed · leaked mean"),fmt(pooled,2)),
        tr("预测不变，绝对误差","Fixed prediction · absolute error")+" "+Math.abs(y-train));
    },{stops:[9,12,15],seconds:1.8}),
    diaryslope:lab(tr("每分钟页数 w","Pages per minute w"),0,8,2,k=>{
      const w=k/4+1,slope=mean(diary.map(({x,pages})=>2*x*(w*x-pages)));
      const X=v=>160+118*(v-2),Y=v=>166-v*11,L=errorsAt(w);
      const tangent=u=>L+slope*(u-w);
      const l=Math.max(1,w-.32),r=Math.min(3,w+.32);
      const curve=range(81).map(i=>1+i/40).map(v=>[X(v),Y(errorsAt(v))]);
      const chart=svg(201,line(26,166,298,166)+line(26,15,26,166)+
        [0,5,10].map(v=>txt(12,Y(v)+5,v)+line(26,Y(v),298,Y(v))).join("")+
        [1,1.5,2,2.5,3].map(v=>txt(X(v),189,v)).join("")+
        path(curve,"line")+line(X(w),166,X(w),Y(L),"faint",1.4,"4 4")+
        line(X(l),Y(tangent(l)),X(r),Y(tangent(r)),"tan",3)+dot(X(w),Y(L),"tan",6));
      return card(tr("横轴是速度 w · 纵轴是均方误差","Speed w vs mean squared error"),chart+
        row(tr("均方误差","MSE"),fmt(L,4))+row(tr("切线斜率","Slope"),signed(slope,1)),
        slope<0?tr("向右走一小步","Take a small step right"):slope>0?tr("向左走一小步","Take a small step left"):tr("谷底 · 斜率为零","Minimum · zero slope"));
    },{display:k=>fmt(1+k/4,2),stops:[2,4,6],seconds:1.8}),
    diaryscore:lab(tr("阅读分钟 x","Minutes x"),1,5,3,x=>{
      const {p,label}=diary[x-1],assigned=label?p:1-p;
      return card(tr("柱高是预测达标概率 · y 是真值","Bar height is P(pass) · y is observed"),probabilityChart(x,null)+
        row("x − 3",x-3)+row(tr("真实类别的概率","Probability of true class"),percent(assigned)),
        tr("对数损失","Log loss")+" "+fmt(-Math.log(assigned),3));
    },{stops:[2,3,4],seconds:2.5}),
    diarycut:lab(tr("达标判定阈值","Decision threshold"),1,9,5,k=>{
      const t=k/10;
      const fp=diary.filter(d=>!d.label&&d.p>=t).length,fn=diary.filter(d=>d.label&&d.p<t).length;
      return card(tr("虚线是阈值 · 红色下划线标错判","Dashed cutoff · errors underlined"),probabilityChart(null,t)+
        row(tr("误报","False positives"),fp)+row(tr("漏报","False negatives"),fn),
        tr("这批记录答对","Correct on this set")+" "+(5-fp-fn)+" / 5");
    },{display:k=>k*10+"%",stops:[5,7,8],seconds:2.2}),
    diaryvotes:lab(tr("第 2 条的标签","Label of record 2"),0,1,0,flip=>{
      const labels=diary.map(d=>d.x===2?flip:d.label);
      const order=diary.map(d=>d.x).sort((a,b)=>Math.abs(a-2.1)-Math.abs(b-2.1));
      const sizes=[1,3,5];
      const votes=sizes.map(k=>Number(sum(order.slice(0,k).map(x=>labels[x-1]))>k/2));
      const chart=svg(187,order.map((x,i)=>txt(97+42*i,23,"x="+x)).join("")+
        sizes.map((k,j)=>{
          const y=55+49*j;
          return txt(34,y+5,"k = "+k)+order.map((x,i)=>{
            const a=97+i*42;
            return i<k?dot(a,y,x===2?"tan":"line",14)+
              '<text class="ml-sign" x="'+a+'" y="'+(y+5)+'" text-anchor="middle">'+labels[x-1]+'</text>':
              dot(a,y,"faint",3);
          }).join("")+txt(294,y+5,"→ "+votes[j]);
        }).join(""));
      return card(tr("离 2.1 分钟从近到远","Nearest to farthest from 2.1 min"),chart+
        row(tr("支持达标的模型","Votes for a pass"),sum(votes)+" / 3"),
        tr("多数票预测","Majority prediction")+" · "+Number(sum(votes)>=2));
    },{stops:[0,1],seconds:3.3}),
    diaryaxis:lab(tr("直线与横轴夹角","Angle from horizontal"),0,18,0,k=>{
      const a=k*Math.PI/36,u=Math.cos(a),v=Math.sin(a);
      const at=(x,y)=>[160+20*x,130-20*y];
      let loss=0;
      const chart=svg(256,line(...at(-6,0),...at(6,0))+line(...at(0,-5.7),...at(0,5.7))+
        txt(300,135,"x")+txt(176,19,"y")+
        line(...at(-6*u,-6*v),...at(6*u,6*v),"line",2.4)+diary.map(d=>{
          const x=d.x-meanTime,y=d.pages-meanPages,z=x*u+y*v;
          const p=at(x,y),q=at(z*u,z*v);
          loss+=(x-z*u)**2+(y-z*v)**2;
          return line(...p,...q,"tan",2,"4 2")+dot(...p,"teal",5)+dot(...q,"line",3.5);
        }).join(""));
      return card(tr("横轴分钟 · 纵轴页数 · 已减均值","Centered minutes x and pages y"),chart+
        row(tr("重建误差平方和","Total squared error"),fmt(loss,3)),
        tr("直线经过均值点","Line through means")+" (3, 6)");
    },{display:k=>5*k+"°",stops:[0,12,13,18],seconds:1.2}),
    kernellift:lab(tr("交互项系数 t","Interaction t"),0,6,0,x=>{
      const t=x/4;
      const xy=(a,b,z=0)=>[160+70*a-43*b,126+20*a+32*b-36*z];
      const plane=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>xy(a*1.21,b*1.21).join(",")).join(" ");
      const view=svg(247,
        `<polygon points="${plane}" fill="var(--a-line)" fill-opacity=".09" stroke="var(--a-faint)"/>`+
        [-1,-.5,0,.5,1].map(v=>line(...xy(v,-1.2),...xy(v,1.2),"faint",.6)+
          line(...xy(-1.2,v),...xy(1.2,v),"faint",.6)).join("")+
        line(...xy(0,0),...xy(0,0,2.65),"faint",1.4,"3 3")+txt(160,235,"z = t · x₁x₂")+
        txt(234,153,"x₁")+txt(92,186,"x₂")+
        kernelPoints.map(([a,b])=>{
          const sign=a*b,c=sign>0?"teal":"tan",p=xy(a,b),q=xy(a,b,t*sign);
          return dot(...p,"faint",3)+line(...p,...q,c,2,"4 3")+dot(...q,c,10)+
            `<text class="ml-sign" x="${q[0]}" y="${q[1]+5}" text-anchor="middle">${sign>0?"+":"−"}</text>`;
        }).join(""));
      return card(tr("斜视图 · 灰点在原平面","Oblique view · gray marks are projections"),view+
        row(tr("两层垂直间距","Layer separation"),fmt(2*t,2))+
        row("f(1, 1)",fmt(t*t,4))+
        row("f(0.5, −0.5)",fmt(-t*t/4,6)),
        t===0?tr("两类都在平面内","Both classes on the plane"):tr("平面上方为正，下方为负","Positive above, negative below"));
    },{display:x=>fmt(x/4,2),stops:[0,2,4,6]}),
    multitest:lab(tr("目标水平 q","Target q"),1,10,5,x=>{
      const q=x/100,n=pvals.length;
      let k=0;
      pvals.forEach((p,i)=>{if(p<=q*(i+1)/n+1e-12)k=i+1;});
      const bon=pvals.filter(p=>p<=q/n).length,raw=pvals.filter(p=>p<=q).length;
      const X=i=>38+42*i,Y=v=>174-1450*v;
      const view=svg(204,[0,.025,.05,.075,.1].map(v=>line(36,Y(v),302,Y(v))+
        txt(17,Y(v)+4,fmt(v,3))).join("")+
        line(X(0),Y(q),X(6.2),Y(q),"faint",1.5,"3 3")+
        line(X(0),Y(q/n),X(6.2),Y(q/n),"tan",1.8)+
        line(X(0),Y(0),X(6.2),Y(q*6.2/n),"line",2.6)+
        pvals.slice(0,6).map((p,i)=>dot(X(i+1),Y(p),i<k?"teal":"faint",5.4)+txt(X(i+1),195,i+1)).join(""));
      // At 5%, the second and third dots are less than two pixels from the line.
      const inspect=[2,3].map(rank=>{
        const p=pvals[rank-1],limit=rank*q/n;
        const sign=Math.abs(p-limit)<1e-12?" = ":p<limit?" &lt; ":" > ";
        return row("#"+rank+" · "+fmt(p,3)+sign+fmt(limit,3),
          rank<=k?tr("入选","In"):tr("未选","Out"));
      }).join("");
      return card(tr("前 6 个 p 值 · 青点为 BH 入选","First 6 p-values · teal marks BH selections"),
        view+inspect+row(tr("逐个检验","Unadjusted"),raw+" / 10")+
        row("Bonferroni",bon+" / 10")+row("BH",k+" / 10"),
        tr("BH 最大合格名次","Last qualifying BH rank")+" · "+k);
    },{display:x=>x+"%",stops:[1,5,10]}),
    pseudolabel:lab(tr("传播轮次","Round"),0,5,0,(x,mode)=>{
      const {state,birth}=propagate(x,mode);
      const errors=state.map((v,i)=>v!==null&&v!==Number(i>=3));
      const count=state.filter(v=>v!==null).length,wrong=errors.filter(Boolean).length;
      const cells=(truth)=>state.map((v,i)=>{
        const n=truth?Number(i>=3):v;
        const color=n===null?"blank":n?"teal":"tan";
        const flag=truth?errors[i]?"bad":"":birth[i]===0?"seed":birth[i]===x?"fresh":"";
        return `<b class="${color} ${flag}">${n===null?"·":n}</b>`;
      }).join("");
      const strip=s=>`<div class="ml-cells">${s}</div>`;
      return card(tr("粗框为人工标签，浅框为推断","Bold frames are human labels"),
        strip(range(11).map(i=>`<small>${i}</small>`).join(""))+strip(cells(false))+
        row(tr("已知或已填","Labeled"),count+" / 11")+
        row(tr("核对用真值","Audit only"),tr("下划线为错误","Errors underlined"))+
        strip(cells(true))+row(tr("伪标签总数","Pseudo-labels"),count-(mode?3:2)),
        tr("填错","Wrong")+" "+wrong+" · "+tr("待定","Unresolved")+" "+(11-count));
    },{choice:tr("人工标注","Seeds"),choices:opts([tr("只标两端","Endpoints"),tr("再标位置 5","Add index 5")]),stops:[0,2,5]}),
    modelclinic:lab(tr("翻转标签的位置","Flip label at"),0,6,0,(x,mode)=>{
      const center=mode||0,truth=v=>Math.abs(v-center)>2.5;
      const labels=clinicXs.map(v=>v===x-1&&x>0?!truth(v):truth(v));
      const strip=(vals,target)=>`<div class="ml-cells ${vals.length===22?'ml-many':''}">${vals.map((v,i)=>`<b class="${v?'teal':'tan'} ${v!==target[i]?'bad':''}">${Number(v)}</b>`).join("")}</div>`;
      const rows=fitRules(labels).map(([name,{predict:rule,label}])=>{
        const guesses=clinicXs.map(rule);
        const mistakes=sum(guesses.map((v,i)=>Number(v!==labels[i])));
        const held=clinicVal.filter(v=>rule(v)!==truth(v)).length;
        return row(name,mistakes+" / 11 · "+held+" / 22")+
          '<small class="ml-rule">'+tr("判为 1 的条件","Predict 1 if")+" · "+label+'</small>'+
          strip(clinicVal.map(rule),clinicVal.map(truth));
      }).join("");
      return card(tr("训练标签 · 位置从 −5 到 5","Training labels · positions −5 to 5"),
        strip(labels,clinicXs.map(truth))+
        `<small>${tr("下方为验证预测，标出训练与验证错误数","Validation predictions · train and validation error counts")}</small>`+
        rows,tr("下划线标出改动与错判","Underlines mark the flip and validation errors"));
    },{display:x=>flipLabels[x],choice:tr("真实中心","True center"),choices:opts(["0","1"]),stops:[0,1,3],seconds:2.9}),
    sampling:lab(tr("独立观测数","Independent draws"),0,5,2,x=>{
      const d=distribution(sizes[x]);
      return card(tr("平均节省时间 · 分钟","Mean time saved · minutes"),
        histogram(d)+row(tr("总体均值","Population mean"),"1")+
        row(tr("平均数的标准误","Standard error"),fmt(d.se,3)),
        "P("+tr("样本均值","sample mean")+" ≤ 0) = "+fmt(100*d.left,2)+"%");
    },{display:x=>String(sizes[x]),stops:[0,2,5]}),
    pairedboot:lab(tr("每位司机记录数","Rows per driver"),1,8,1,r=>{
      const band=(d,title)=>row(title,"SE "+fmt(d.se,3))+histogram(d,true)+
        row(tr("95% 百分位区间","95% percentile interval"),"["+fmt(d.low,2)+", "+fmt(d.high,2)+"]");
      return card("4 × "+r+" = "+4*r+" "+tr("行","rows"),
        band(distribution(4*r),tr("逐行抽","Resample rows"))+
        band(distribution(4),tr("按司机抽","Resample drivers")),
        tr("独立司机仍是 4 位","Still just 4 independent drivers"));
    },{stops:[1,4,8]}),
    residuals:lab(tr("弯曲比例","Curvature"),0,4,0,(x,mode)=>{
      const t=x/4,signal=[1,-2,1];
      const fitted=signal.map(v=>v*t);
      const obs=mode?[[1,-1],[2,-2],[1,-1]]:[[1,1],[-2,-2],[1,1]];
      const errors=obs.map((vals,i)=>vals.map(y=>y-fitted[i])).flat();
      const mse=mean(errors.map(e=>e**2));
      const view=svg(186,txt(165,14,tr("残差 = 实际 − 预测","Residual = observed − fitted"))+
        [4,2,0,-2,-4].map(v=>line(28,93-16*v,302,93-16*v,v?"grid":"faint")+
        txt(14,97-16*v,v)).join("")+
        signal.map((_,i)=>txt(75+90*i,180,"x = "+(i+1))).join("")+
        errors.map((v,i)=>{
          const a=75+90*Math.floor(i/2)+(i%2?10:-10),b=93-16*v;
          return line(a,93,a,b,"teal",2)+dot(a,b,v<0?"tan":"line",5);
        }).join(""));
      return card(mode?tr("乙 · 同位置一高一低","B · opposite at the same x"):tr("甲 · 同位置同向","A · same sign at each x"),
        view+row("MAE",fmt(mean(errors.map(Math.abs)),3))+row("MSE",fmt(mse,3)),
        tr("中间位置的平均残差","Mean residual at x = 2")+" · "+fmt((errors[2]+errors[3])/2,2));
    },{display:x=>x*25+"%",choice:tr("数据","Data"),choices:opts([tr("甲","A"),tr("乙","B")])}),
    logodds:lab(tr("权重 w","Weight w"),0,8,2,w=>{
      const sigmoid=x=>1/(1+Math.exp(-x));
      const loss=t=>Math.log1p(Math.exp(-t)),total=t=>loss(t)+.05*t*t;
      const plot=(f,c)=>path(range(101).map(i=>[28+2.7*i,151-40*f(i*.08)]),c)+dot(28+w*33.75,151-40*f(w),c,4.5);
      return card(tr("紫色为交叉熵，青色含惩罚","Cross-entropy in purple · penalized in teal"),
        svg(178,[0,1,2,3].map(v=>line(28,151-v*40,298,151-v*40)+txt(13,155-v*40,v)).join("")+
        line(28+w*33.75,12,28+w*33.75,151,"faint",1,"3 3")+plot(total,"teal")+plot(loss,"line")+
        [0,2,4,6,8].map(v=>txt(28+v*33.75,170,v)).join("")+txt(312,170,"w"))+
        row("P(Y = 1 | x = 1)",fmt(sigmoid(w),4))+row(tr("交叉熵","Cross-entropy"),fmt(loss(w),5))+
        row(tr("加惩罚后","With penalty"),fmt(total(w),5)),tr("答对","Correct")+" · "+(w===0?"1 / 2":"2 / 2"));
    },{stops:[1,2,8]}),
    ridgepath:lab("δ",0,6,0,x=>{
      const d=gaps[x]/100;
      const solve=l=>{
        if(!l)return d?[2-.1/d,.1/d]:[1,1];
        const det=(1+l)*(1+d*d+l)-1;
        return [(2*(1+d*d+l)-(2+.1*d))/det,((1+l)*(2+.1*d)-2)/det];
      };
      const ols=solve(0),ridge=solve(.01);
      const bars=(pair,c)=>pair.map((v,i)=>row("w"+(i?"₂":"₁"),signed(v))+
        `<div class="ml-track"><i style="left:${50+Math.min(0,v)*5}%;width:${Math.abs(v)*5}%;background:var(--a-${c})"></i></div>`).join("");
      return card(tr("同一组样本 · 横轴 −10 到 10","Same data · scale −10 to 10"),
        row(tr("最小二乘","Least squares"),"λ = 0")+bars(ols,"line")+
        row(tr("岭回归","Ridge"),"λ = 0.01")+bars(ridge,"teal"),
        d?tr("新输入 (1, 0) 的最小二乘预测","OLS prediction at (1, 0)")+" · "+fmt(ols[0],2):tr("解不唯一 · 图取最小范数解","Nonunique · minimum-norm fit shown"));
    },{display:x=>fmt(gaps[x]/100,2),stops:[0,4,6],seconds:2.6}),
    nesting:lab(handoff,1,3,1,x=>{
      const train=folds.filter((_,i)=>i!==x-1);
      const score=[0,1].map(j=>mean(train.map(f=>f[j])));
      const winner=score[0]<score[1]?0:1;
      return card(handoff+" "+x,table([tr("组","Group"),"A","B"],
        folds.map(([a,b],i)=>[i===x-1?"tan":"teal",i+1,a,b]))+
        row(tr("内部平均误差 A","Inner MAE A"),fmt(score[0],1))+
        row(tr("内部平均误差 B","Inner MAE B"),fmt(score[1],1))+
        row(tr("只按青色行选","Select on teal rows"),winner?"B":"A"),
        tr("橙色行的误差","Held-out MAE")+" · "+folds[x-1][winner]);
    },{seconds:3.2}),
    linkage:lab(tr("切割高度","Cut height"),0,9,2,x=>{
      const points=[0,2,5,9];
      function tree(complete) {
        const X=i=>31+i*85,Y=h=>135-13*h;
        let nodes=points.map((p,i)=>({ids:[i],center:X(i),h:0,groups:["ABCD"[i]]}));
        let lines="";
        while(nodes.length>1){
          let best=Infinity,a,b;
          for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
            const ds=nodes[i].ids.flatMap(u=>nodes[j].ids.map(v=>Math.abs(points[u]-points[v])));
            const dist=complete?Math.max(...ds):Math.min(...ds);
            if(dist<best){best=dist;a=i;b=j;}
          }
          const u=nodes[a],v=nodes[b],c=best<=x?"teal":"faint";
          lines+=line(u.center,Y(u.h),u.center,Y(best),c,2.5)+line(v.center,Y(v.h),v.center,Y(best),c,2.5)+
            line(u.center,Y(best),v.center,Y(best),c,2.5)+`<text class="ml-cut" x="${v.center+6}" y="${Y(best)+4}">${best}</text>`;
          const groups=[...u.groups,...v.groups];
          nodes[a]={ids:[...u.ids,...v.ids],center:(u.center+v.center)/2,h:best,
            groups:best<=x?[groups.join("")]:groups};
          nodes.splice(b,1);
        }
        return row(complete?tr("全链接","Complete"):tr("单链接","Single"),nodes[0].groups.join(" / "))+
          svg(163,line(7,Y(x)-2,310,Y(x)-2,"tan",1.6,"4 4")+lines+
          points.map((p,i)=>dot(X(i),135)+txt(X(i),155,"ABCD"[i]+" · "+p)).join(""));
      }
      return card(tr("橙线及以下的合并生效","Include merges at or below orange"),tree(false)+tree(true),
        tr("叶子标原坐标，高度为合并距离","Leaf labels show positions. Height is merge distance."));
    },{stops:[2,3,4,9]}),
    geodesic:lab(tr("连边半径","Edge radius"),0,5,1,x=>{
      const pos=[[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],[2,1],[2,2],[2,3]];
      const coords=pos.map(([a,b])=>[108+52*a,184-52*b]);
      const ds=pos.map(([a,b])=>pos.map(([u,v])=>Math.hypot(a-u,b-v)));
      const edges=ds.map(r=>r.map(d=>d<=radii[x]+1e-9?d:Infinity));
      const dist=range(9).map(i=>i===0?0:Infinity),parent=[],done=new Set();
      for(let step=0;step<9;step++){
        const u=range(9).filter(i=>!done.has(i)).sort((i,j)=>dist[i]-dist[j])[0];
        if(!Number.isFinite(dist[u]))break;
        done.add(u);
        for(let v=0;v<9;v++) if(dist[u]+edges[u][v]<dist[v]){
          dist[v]=dist[u]+edges[u][v];
          parent[v]=u;
        }
      }
      let links="",route="";
      for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)if(Number.isFinite(edges[i][j]))
        links+=line(...coords[i],...coords[j],"faint",1.5);
      for(let v=8;parent[v]!==undefined;v=parent[v])
        route+=line(...coords[v],...coords[parent[v]],"teal",4);
      const d=Number.isFinite(dist[8])?fmt(dist[8],2):tr("不连通","Disconnected");
      return card(tr("A 到 I · 青色为最短路","A to I · shortest path in teal"),
        svg(215,links+route+coords.map(([a,b],i)=>dot(a,b,i===0||i===8?"tan":"line",5)+
        txt(a+(i===4?0:i<4?-16:16),b+(i===4?21:4),"ABCDEFGHI"[i])).join(""))+
        row(tr("直线距离","Direct distance"),"2"),tr("沿图距离","Graph distance")+" · "+d);
    },{display:x=>["0.9","1","√2","2","√5","3"][x],stops:[0,1,3]}),
    dispatch:lab(tr("短途占比","Short trips"),0,20,10,x=>{
      const q=x/20,drivers=[-3,-1,-1,1].map(v=>v+4*q),gain=mean(drivers);
      const chart=svg(153,line(160,7,160,135,"faint")+
        drivers.map((v,i)=>txt(19,25+30*i,"ABCD"[i])+
          line(160,21+30*i,160+22*v,21+30*i,v>=0?"teal":"tan",6)+
          dot(160+22*v,21+30*i,v>=0?"teal":"tan")+
          txt(160+22*v+(v>=0?21:-21),25+30*i,signed(v,1))).join("")+
        txt(160,148,"0"));
      return card(tr("每位司机的加权节省分钟数","Weighted minutes saved per driver"),chart+
        row(tr("旧模型 MAE","Old MAE"),"6.00")+row(tr("新模型 MAE","New MAE"),fmt(6-gain,2)),
        (x===5?tr("相同","Tie"):x>5?tr("新模型占优","New wins"):tr("旧模型占优","Old wins"))+" · Δ "+signed(gain));
    },{display:x=>x*5+"%",stops:[2,5,10],seconds:1.25})
  };
}
if(typeof module!=="undefined")module.exports=mlLabs;
