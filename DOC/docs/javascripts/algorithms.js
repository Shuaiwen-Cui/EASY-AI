// Additional animated comparisons embedded in chapters 05, 07, 09 and 13–16.
function algorithmLabs({tr, fmt}) {
  const A="var(--a-line)", B="var(--a-teal)", Q="var(--a-tan)", ink="currentColor",
    bg="var(--md-default-bg-color)", grid="var(--a-grid)", palette=[A,B,Q];
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const d2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
  const rows=[[4.2,3.6],[3.15,2.4],[4.5,4.4],[2.3,2.2],[3.1,4.5],
    [1.5,5.2],[1.2,3.75],[5.65,5.65],[1.45,1.12],[2.2,4.03],
    [5.8,2.4],[6.8,1.05],[7.8,3.9],[8.45,4.85],[9.1,3.75],
    [9.35,2.1],[8.5,1.7],[4.45,.55],[7.4,2.4],[8.1,.7]];
  const ids=seq(rows.length), cls=i=>+(i>=10), letter=v=>"AB"[v];
  const X=x=>25+x*26, Y=y=>168-y*26, xy=p=>[X(p[0]),Y(p[1])];
  const line=(x,y,u,v,c=grid,w=1,dash="")=>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash||"none"}"/>`;
  const segment=(p,q,...a)=>line(...xy(p),...xy(q),...a);
  const dot=(x,y,c,r=4,stroke=bg)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="1.45"/>`;
  const box=(x,y,w,h,c,alpha=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity="${alpha}"/>`;
  const label=(x,y,s,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" fill="currentColor">${s}</text>`;
  const curve=(p,c=A)=>`<polyline points="${p.map(v=>v.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const panel=(title,drawing,status)=>`<div><strong>${title}</strong><svg viewBox="0 0 300 196" role="img" aria-label="${title} · ${status}">${drawing}</svg><b>${status}</b></div>`;
  const duo=(one,two,note)=>`<div class="algo-pair">${one+two}</div><div class="algo-caption">${note}</div>`;
  const step=(max,label,initial=0)=>({min:0,max,step:1,initial,seconds:1.65,label});
  const timeline=label=>({min:0,max:6,step:.025,initial:0,timeline:true,label,speed:1.2,
    display:x=>Number.isInteger(x)?String(x):Math.floor(x)+" → "+Math.ceil(x)});
  const point=(p,i)=> {
    const [x,y]=xy(p);
    return cls(i)?`<rect x="${x-4}" y="${y-4}" width="8" height="8" fill="${B}" stroke="${bg}" stroke-width="1.2"/>`:dot(x,y,A,4.5);
  };
  const samples=rows.map(point).join("");
  const probe=([x,y])=>`<path transform="translate(${X(x)},${Y(y)})" d="M0 -7L7 0L0 7L-7 0Z" fill="${Q}" stroke="${bg}" stroke-width="1.7"/>`;
  const axes=[0,2,4,6,8,10].map(x=>segment([x,0],[x,6])+label(X(x),184,x)).join("")+
    [0,3,6].map(y=>segment([0,y],[10,y])+label(16,Y(y)+4,y,"end")).join("")+label(259,184,"x")+label(10,43,"y");
  const legend=tr("紫圆 A · 青方块 B · 橙菱形是待判断的点。","Purple circles A · teal squares B · orange diamond query.");
  const rect=[[0,0],[10,0],[10,6],[0,6]];
  // Convex clipping by a linear inequality. Squared-distance differences are affine.
  function clip(poly,f) {
    const result=[];
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length],a=f(p),b=f(q);
      if(a<=0)result.push(p);
      if((a<=0)!==(b<=0))result.push(p.map((v,j)=>v+a/(a-b)*(q[j]-v)));
    });
    return result;
  }
  const polygon=(p,c,opacity=.13)=>p.length?`<polygon points="${p.map(xy).map(v=>v.join(",")).join(" ")}" fill="${c}" fill-opacity="${opacity}"/>`:"";
  const side=([x,y])=>.8*(x-5)-.6*(y-3);
  const separator=(level,c=ink,dash="")=>segment([5+(level-1.8)/.8,0],[5+(level+1.8)/.8,6],c,dash?1.3:2,dash);
  const plane=level=>polygon(clip(rect,p=>side(p)-level),A)+polygon(clip(rect,p=>level-side(p)),B)+axes+separator(level);
  function neighbors(x,k) {
    const q=[x,3], near=ids.slice().sort((i,j)=>d2(q,rows[i])-d2(q,rows[j])||i-j).slice(0,k);
    return {q,near,b:sum(near.map(cls)),distance:side(q)};
  }
  const maps=new Map();
  // Build each order-k Voronoi cell once. A border is visible only where a
  // swap across the bisector changes which class has the majority.
  function neighborMap(k) {
    if(maps.has(k))return maps.get(k);
    const cells=[[],[]],edges=[];
    function visit(group,start) {
      if(group.length<k){
        for(let i=start;i<=ids.length-k+group.length;i++)visit([...group,i],i+1);
        return;
      }
      const rest=ids.filter(i=>!group.includes(i));
      let poly=rect;
      for(const i of group)for(const j of rest){
        poly=clip(poly,p=>d2(p,rows[i])-d2(p,rows[j]));
        if(poly.length<3)return;
      }
      const b=sum(group.map(cls));
      cells[+(b>k/2)].push(poly);
      if(2*b!==k-1)return;
      poly.forEach((p,n)=>{
        const q=poly[(n+1)%poly.length];
        if(d2(p,q)<1e-12)return;
        if(group.some(i=>!cls(i)&&rest.some(j=>cls(j)&&[p,q].every(
          v=>Math.abs(d2(v,rows[i])-d2(v,rows[j]))<1e-7))))edges.push([p,q]);
      });
    }
    visit([],0);
    const html=cells.map((list,i)=>`<path fill="${palette[i]}" fill-opacity=".13" d="${list.map(poly=>"M"+poly.map(xy).map(p=>p.map(n=>n.toFixed(3)).join(",")).join("L")+"Z").join("")}"/>`).join("")+
      axes+edges.map(([p,q])=>segment(p,q,ink,1.8)).join("");
    const map={cells,edges,html};
    maps.set(k,map);
    return map;
  }
  const b13b={
    rows,neighbors,neighborMap,side,
    options:{min:.5,max:9.5,step:.05,initial:5.4,label:"x",speed:1.15,stops:[3,5,5.4,8],
      display:x=>fmt(x,2),choice:tr("邻居数","Neighbors"),choices:[["K = 3",3],["K = 1",1]]},
    draw(x,k){
      const {q,near,b,distance:d}=neighbors(x,k),knn=letter(+(b>k/2));
      const left=neighborMap(k).html+near.map(i=>segment(q,rows[i],palette[cls(i)],2.4)+
        dot(...xy(rows[i]),"none",7.7,palette[cls(i)])).join("")+samples+probe(q);
      const right=plane(0)+separator(-1,A,"5 4")+separator(1,B,"5 4")+
        [0,10].map(i=>dot(...xy(rows[i]),"none",8,ink)).join("")+
        segment(q,[x-.8*d,3+.6*d],Q,2.6)+samples+probe(q);
      return duo(panel(tr("KNN · 近邻投票","KNN · local vote"),left,`A ${k-b} ∶ ${b} B → ${knn}`),
        panel(tr("SVM · 最大间隔","SVM · maximum margin"),right,
          d===0?tr("恰在分界上","On the boundary"):letter(+(d>0))+" · "+tr("距分界 ","distance ")+fmt(Math.abs(d),2)),
        legend+" "+tr("左圈标邻居，右圈标支持向量。","Rings mark neighbors on the left and support vectors on the right."));
    }
  };
  // CART splits minimize the weighted Gini impurity, retaining bootstrap multiplicities.
  function grow(bag,depth,rng) {
    const n=bag.length,b=sum(bag.map(cls)),node={n,b,pred:+(2*b>n)};
    if(!depth||!b||b===n)return node;
    const features=[0,1].filter(f=>bag.some(i=>rows[i][f]!==rows[bag[0]][f]));
    const axes=rng&&features.length?[features[Math.floor(rng()*features.length)]]:features;
    let best=Infinity;
    for(const axis of axes){
      const values=[...new Set(bag.map(i=>rows[i][axis]))].sort((a,b)=>a-b);
      for(let j=1;j<values.length;j++){
        const cut=(values[j]+values[j-1])/2;
        const parts=[[],[]];
        for(const i of bag)parts[+(rows[i][axis]>cut)].push(i);
        const cost=sum(parts.map(a=>{const r=sum(a.map(cls));return 2*r*(a.length-r)/a.length}));
        if(cost<best-1e-10){best=cost;Object.assign(node,{axis,cut,parts})}
      }
    }
    if(node.parts){
      node.children=node.parts.map(a=>grow(a,depth-1,rng));
      delete node.parts;
    }
    return node;
  }
  const tree=grow(ids,2);
  const query=[5.4,3];
  function route(node,q,depth=Infinity){
    const path=[node];
    while(node.children&&path.length<=depth){
      node=node.children[+(q[node.axis]>node.cut)];
      path.push(node);
    }
    return path;
  }
  function splits(node,depth,visit,bounds=[0,0,10,6]){
    if(!depth||!node.children)return visit(node,bounds,true);
    const {axis,cut,children}=node,left=bounds.slice(),right=bounds.slice();
    left[axis+2]=right[axis]=cut;
    return splits(children[0],depth-1,visit,left)+splits(children[1],depth-1,visit,right)+visit(node,bounds,false);
  }
  const region=([x,y,u,v],c,a)=>box(X(x),Y(v),26*(u-x),26*(v-y),c,a);
  function treeMap(root,depth,points=samples){
    return splits(root,depth,(node,bounds,leaf)=>{
      if(leaf)return region(bounds,palette[node.pred],.15);
      const [x,y,u,v]=bounds,t=node.cut;
      return node.axis?segment([x,t],[u,t],ink,1.6):segment([t,y],[t,v],ink,1.6);
    })+axes+points+probe(query);
  }
  function forestSample(seed) {
    const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    return seq(9).map(()=>{
      const bag=ids.map(()=>Math.floor(rng()*rows.length));
      return {...grow(bag,4,rng),bag};
    });
  }
  const forest=forestSample(11);
  const vote=(trees,p)=>sum(trees.map(t=>route(t,p).at(-1).pred));
  const accuracy=predict=>ids.filter(i=>predict(rows[i])===cls(i)).length;
  const b14b={
    tree,route,
    options:step(2,tr("深度","Depth")),
    draw(depth){
      const path=route(tree,query,depth),leaf=path.at(-1);
      const diagram=path.map((n,i)=>{
        const y=25+58*i,c=palette[n.pred];
        const branch=i===path.length-1?tr("停在这里","Stop here"):
          ("xy"[n.axis]+(query[n.axis]>n.cut?" > ":" ≤ ")+Number(n.cut.toFixed(3)));
        return (i?line(24,y-23,24,y+6,Q,2):"")+dot(24,y+15,c,9)+
          label(42,y+19,branch,"start")+box(157,y+12,116,6,B)+box(157,y+12,116*(n.n-n.b)/n.n,6,A)+
          label(215,y+33,"A "+(n.n-n.b)+"  ·  B "+n.b);
      }).join("");
      return duo(panel(tr("决策树 · 切分平面","Decision tree · regions"),treeMap(tree,depth),tr("训练集答对 ","Training hits ")+accuracy(p=>route(tree,p,depth).at(-1).pred)+"/20"),
        panel(tr("沿着橙点问问题","Path of the orange point"),diagram,tr("叶子投票 → ","Leaf vote → ")+letter(leaf.pred)),
        legend+" "+tr("票数相同时约定选 A。","Ties go to A."));
    }
  };
  // A forest is constant on every rectangle of the common refinement.
  function forestMap(trees){
    const cuts=[[0,10],[0,6]];
    trees.forEach(t=>splits(t,Infinity,(n,_,leaf)=>{if(!leaf)cuts[n.axis].push(n.cut);return ""}));
    const [xs,ys]=cuts.map(a=>[...new Set(a)].sort((a,b)=>a-b));
    let s="";
    for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
      const b=vote(trees,[(xs[i-1]+xs[i])/2,(ys[j-1]+ys[j])/2]);
      s+=region([xs[i-1],ys[j-1],xs[i],ys[j]],palette[+(2*b>trees.length)],.09+.18*Math.abs(2*b/trees.length-1));
    }
    return s+axes+samples+probe(query);
  }
  const b15b={
    forest,vote,
    options:{...step(9,tr("树的数量","Trees"),1),min:1},
    draw(n){
      const trees=forest.slice(0,n),t=trees.at(-1),b=vote(trees,query);
      const chosen=rows.map((p,i)=>t.bag.includes(i)?point(p,i):"").join("");
      return duo(panel(tr("新加入的树","Newest tree")+" · "+n,treeMap(t,4,chosen),tr("本树投 ","This tree votes ")+letter(route(t,query).at(-1).pred)),
        panel(tr("随机森林 · 累计投票","Random forest · votes"),forestMap(trees),`A ${n-b} ∶ ${b} B → ${letter(+(2*b>n))}`),
        tr("左图只画本树抽中的样本，重复抽中只画一次。右图颜色越深，投票越一致。平票选 A。","Left: samples drawn for this tree, shown once each. Right: darker means more agreement. Ties go to A."));
    }
  };
  function lloyd(seeds) {
    let centers=seeds.map(i=>rows[i]),group=[];
    const frames=[];
    function record(phase) {
      frames.push({centers,group,phase,sse:sum(rows.map((p,i)=>d2(p,centers[group[i]])))});
    }
    for(let pass=0;pass<20;pass++){
      const assigned=rows.map(p=>centers.reduce((j,c,i)=>d2(p,c)<d2(p,centers[j])?i:j,0));
      if(assigned.every((j,i)=>group[i]===j)) {record("done");break}
      group=assigned;
      record("assign");
      centers=centers.map((c,i)=>{
        const members=rows.filter((_,j)=>group[j]===i);
        return members.length?[0,1].map(k=>sum(members.map(p=>p[k]))/members.length):c;
      });
      record("move");
    }
    return frames;
  }
  const clusterRuns=[lloyd([0,1,2]),lloyd([0,1,4])];
  function clusterFrame(frames,time) {
    const n=Math.floor(time),next=frames[n+1];
    if(n===time||next.phase!=="move")return frames[n];
    const {group,centers:old}=frames[n];
    const centers=old.map((c,i)=>c.map((x,j)=>x+(next.centers[i][j]-x)*(time-n)));
    return {phase:"move",centers,group,sse:sum(rows.map((p,i)=>d2(p,centers[group[i]])))};
  }
  const b16b={
    clusterRuns,clusterFrame,
    options:timeline(tr("步骤","Step")),
    draw(time){
      const views=clusterRuns.map((frames,i)=>{
        const {group,centers,sse,phase}=clusterFrame(frames,time);
        const old=phase==="move"?frames[Math.ceil(time)-1].centers:centers;
        // On a move, keep the old assignments until the next reassignment.
        const regions=old.map((c,k)=>polygon(old.reduce((poly,t)=>
          clip(poly,p=>d2(p,c)-d2(p,t)),rect),palette[k])).join("");
        const links=rows.map((p,j)=>segment(p,centers[group[j]],palette[group[j]],1)).join("");
        const points=rows.map((p,j)=>dot(...xy(p),palette[group[j]],3.8)).join("");
        const rings=centers.map((c,k)=>{
          const [x,y]=xy(c);
          return (phase==="move"?dot(...xy(old[k]),"none",7,ink)+segment(old[k],c,ink,1.8,"3 3"):"")+
            dot(x,y,bg,7,palette[k])+line(x-3.6,y,x+3.6,y,palette[k],2)+line(x,y-3.6,x,y+3.6,palette[k],2);
        }).join("");
        return panel(tr("第 3 个起点","Third seed")+(i?" (3.1, 4.5)":" (4.5, 4.4)"),regions+axes+links+points+rings,
          (phase==="done"?tr("稳定","Stable"):phase==="move"?tr("移中心","Move"):tr("选组","Assign"))+" · SSE "+fmt(sse,2));
      });
      return duo(...views,tr("十字圈是中心。移中心时暂时保留旧分组，虚线连接旧圈与新圈。","Rings with crosses mark centers. Dashed paths show a move with assignments held fixed."));
    }
  };
  const percent=p=>fmt(100*p,1)+"%";
  function bayes(n,independent) {
    const factor=9**(independent?n:Math.min(n,1));
    return factor/(99+factor);
  }
  const b05b={
    bayes,
    options:step(4,tr("阳性次数","Positive calls"),1),
    draw(n){
      const panels=[true,false].map(naive=>{
        const p=bayes(n,naive),x=i=>42+58*i,y=v=>162-138*v;
        const gridLines=[0,.5,1].map(v=>line(42,y(v),274,y(v))+label(37,y(v)+4,100*v+"%","end")).join("");
        const path=seq(n+1).map(i=>[x(i),y(bayes(i,naive))]);
        const plot=gridLines+seq(5).map(i=>label(x(i),181,i)).join("")+
          curve(path,naive?A:B)+path.map((p,i)=>dot(...p,i===n?Q:naive?A:B,i===n?5:3.7)).join("");
        return panel(naive?tr("朴素贝叶斯 · 每次都算","Naive Bayes · count every call"):
          tr("同一结果 · 只算一次","Copied calls · count once"),plot,tr("有猫概率 ","Cat probability ")+percent(p));
      });
      return duo(...panels,tr("横轴是报“有猫”的次数。第 1 次之后，每一次都照抄，照片和证据都没有变。","The horizontal axis counts positive calls. Every call after the first is a copy of the same evidence."));
    }
  };
  const minutes=[2,5,5,9,11,11],avg=sum(minutes)/6;
  const mse=w=>sum(minutes.map((v,i)=>(avg+(i-2.5)*w-v)**2))/6;
  function fit(n){
    let w=0;
    for(let t=0;t<n;t++){
      const slope=sum(minutes.map((v,i)=>2*(avg+(i-2.5)*w-v)*(i-2.5)))/6;
      // Interpolate the line, then evaluate its actual error during the move.
      w-=Math.min(1,n-t)*.1*slope;
    }
    return {w,b:avg-3.5*w,loss:mse(w)};
  }
  const b07b={
    fit,
    options:timeline(tr("更新次数","Updates")),
    draw(n){
      const {w,b,loss}=fit(n),x=i=>33+40*i,y=v=>166-11*v;
      let left=[0,4,8,12].map(v=>line(33,y(v),283,y(v))+label(26,y(v)+4,v,"end")).join("")+
        line(x(.15),y(.15*w+b),x(6.2),y(6.2*w+b),A,2.5);
      minutes.forEach((v,j)=>{
        const i=j+1;
        left+=line(x(i),y(v),x(i),y(w*i+b),Q,2.5)+dot(x(i),y(v),B,4.7)+label(x(i),183,i);
      });
      const u=z=>35+80*z,h=v=>166-v*12;
      const lossPlot=[0,4,8,12].map(v=>line(35,h(v),275,h(v))+label(28,h(v)+4,v,"end")).join("")+
        [0,1,2,3].map(z=>label(u(z),183,z)).join("")+
        curve(seq(121).map(i=>[u(i/40),h(mse(i/40))]))+seq(Math.ceil(n)).map(i=>{
          const f=fit(i);
          return dot(u(f.w),h(f.loss),B,3.5);
        }).join("")+dot(u(w),h(loss),Q,5.5);
      return duo(panel(tr("街区数 → 分钟","Blocks → minutes"),left,"w = "+fmt(w,3)+" · b = "+fmt(b,3)),
        panel(tr("斜率 w → 均方误差","Slope w → mean squared error"),lossPlot,"MSE = "+fmt(loss,3)),
        tr("直线绕样本中心旋转。橙点沿损失曲线移动，橙线是每个观测的残差。","The line pivots at the sample mean. Orange segments show residuals and the orange dot tracks the loss."));
    }
  };
  const sigmoid=z=>1/(1+Math.exp(-z));
  const b09b={
    options:{min:10,max:90,initial:50,step:1,speed:10,stops:[20,50,80],label:tr("阈值","Cutoff"),display:x=>x+"%"},
    draw(n){
      const p=n/100,t=Math.log(p/(1-p)),x=z=>156+30*z,y=v=>165-143*v;
      const plot=[0,.5,1].map(v=>line(36,y(v),276,y(v))+label(34,y(v)+4,100*v+"%","end")).join("")+
        [-4,-2,0,2,4].map(z=>label(x(z),183,z)).join("")+
        line(36,y(p),276,y(p),Q,1.7,"4 3")+line(x(t),y(p),x(t),165,Q,1.8)+
        curve(seq(161).map(i=>[x(i/20-4),y(sigmoid(i/20-4))]),B)+dot(x(t),y(p),Q,5);
      const b=rows.filter(r=>side(r)>=t).length;
      return duo(panel(tr("分数 z → B 的概率","Score z → probability of B"),plot,tr("临界分数 ","Cutoff score ")+fmt(t,3)),
        panel(tr("逻辑回归 · 分类区域","Logistic regression · regions"),plane(t)+samples+probe(query),tr("判为 B 的样本 ","Predicted B ")+b+"/20"),
        tr("青色区域判为 B。橙点的概率固定为 ","Teal predicts B. The orange point stays at ")+percent(sigmoid(side(query)))+
          tr("，当前判为 "," and is classified as ")+letter(+(side(query)>=t))+tr("。","."));
    }
  };
  return {b05b,b07b,b09b,b13b,b14b,b15b,b16b};
}
if(typeof module!=="undefined")module.exports=algorithmLabs;
