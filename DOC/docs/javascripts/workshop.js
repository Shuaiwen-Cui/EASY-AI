// Numerical models for the ML and DL workshops. Reconstruct from the
// selected frame so seeking backwards never trains a model twice.
const Workshop = (() => {
  const avg = a => a.reduce((s,x)=>s+x,0)/a.length;
  function median(a) {
    const sorted = [...a].sort((a,b)=>a-b), i = sorted.length >> 1;
    return a.length%2 ? sorted[i] : (sorted[i-1]+sorted[i])/2;
  }
  const dev = [[1,"A",6],[5,"B",25],[8,"A",19],[2,"B",19],[null,"A",12],
               [7,"B",29],[3,"A",10],[4,"B",22],[9,"A",21]];
  function fold(i,k) {
    const train = dev.filter((_,j)=>Math.floor(j/3)!==i);
    const seen = train.map(r=>r[0]).filter(x=>x!==null);
    const center = median(seen), span = Math.max(...seen)-Math.min(...seen);
    const rows = dev.slice(3*i,3*i+3).map(([x,r,y])=>{
      // Squared distance after one-hot encoding, scaled by span².
      const distance = ([u,v]) => ((x??center)-(u??center))**2 + (v===r ? 0 : 2*span**2);
      const picked = k ? [...train].sort((a,b)=>distance(a)-distance(b)).slice(0,k) : train;
      return {y, pred:median(picked.map(row=>row[2]))};
    });
    return {center,span,rows,mae:avg(rows.map(r=>Math.abs(r.pred-r.y)))};
  }
  const train = [[1,2,1],[.5,2,1],[-1,-2,0],[-.5,-2,0]];
  const valid = [[.9,-1.8,1],[.4,-1.8,1],[-.9,1.8,0],[-.4,1.8,0]];
  function run(augment) {
    const rows = augment ? train.concat(train.map(([x,b,y])=>[x,-b,y])) : train;
    // Antisymmetric pair of ReLUs. The paired parameters stay mirrored
    // under full-batch descent on sign-paired examples (ReLU'(0) = 0).
    let a=1,c=0,v=1;
    const z = (x,b)=>v*(a*x+c*b);
    const loss = data=>avg(data.map(([x,b,y])=>Math.log1p(Math.exp((1-2*y)*z(x,b)))));
    return Array.from({length:41},()=>{
      const frame = {a,c,v,train:loss(train),valid:loss(valid),
        hits:valid.filter(([x,b,y])=>Number(z(x,b)>=0)===y).length};
      let da=0,dc=0,dv=0;
      for(const [x,b,y] of rows) {
        const h = a*x+c*b;
        if(h<=0) continue;
        const d = (1/(1+Math.exp(-v*h))-y)/rows.length;
        da+=d*v*x; dc+=d*v*b; dv+=d*h;
      }
      a-=.4*da; c-=.4*dc; v-=.4*dv;
      return frame;
    });
  }
  const points = [0,6].flatMap(x=>Array.from({length:9},(_,i)=>[x+i%3,Math.floor(i/3)])).concat([[4,4]]);
  function cluster(radius,min) {
    const near = points.map(([x,y])=>points.flatMap(([a,b],i)=>
      Math.hypot(x-a,y-b)<=radius ? [i] : []));
    const core = near.map(row=>row.length>=min);
    const labels = points.map(()=>-1);
    let count=0;
    core.forEach((yes,i)=>{
      if(!yes || labels[i]>=0) return;
      const queue=[i];
      labels[i]=count;
      for (const j of queue) for(const k of near[j]) {
        if(labels[k]>=0) continue;
        labels[k]=count;
        if(core[k]) queue.push(k);
      }
      count++;
    });
    return {near,core,labels,count,noise:labels.filter(x=>x<0).length};
  }
  const planes = [[1,2,4,2,4,7,3,6,9],[5,4,1,4,3,2,1,1,0]];
  function convolve(i,mix) {
    const start=i+(i>>1);
    const [u,v]=planes.map(p=>p[start+1]-p[start]+p[start+4]-p[start+3]);
    return {start,u,v:v*mix,out:u+mix*v+1};
  }
  // Keep the same 4x4 response map and row-major peak positions as the CNN lesson.
  const patch = i => 2*Math.floor(i/8)+Math.floor(i%4/2);
  function features(peak, shape="point") {
    const cells=shape==="blank"?[]:shape==="corner"?[peak,peak^1,peak^4]:[peak];
    const fine=Array.from({length:16},(_,i)=>cells.includes(i)?9:1);
    const pooled=Array(4).fill(1);
    fine.forEach((v,i)=>{pooled[patch(i)]=Math.max(pooled[patch(i)],v);});
    return {fine,pooled};
  }
  function mix(peak,gain) {
    const {fine,pooled}=features(peak);
    const values=pooled.map(v=>(v-1)/8);
    const global=[.25,.25,.25,.25];
    // Fixed query at the upper left. Only the second head gets a positional bias.
    const local=[gain,1,1,1].map(x=>x/(gain+3));
    const read=w=>w.reduce((sum,a,i)=>sum+a*values[i],0);
    const g=read(global), l=read(local), delta=l-g;
    const hidden=[values[0]+g,delta];
    const out=[hidden[0],delta+Math.max(0,delta)];
    return {fine,values,global,local,g,l,hidden,out};
  }
  function bounds(mask) {
    const on=mask.flatMap((v,i)=>v?[i]:[]);
    if(!on.length)return null;
    const x=on.map(i=>i%4), y=on.map(i=>Math.floor(i/4));
    return [Math.min(...x), Math.min(...y), Math.max(...x)+1, Math.max(...y)+1];
  }
  function readout(peak,mode) {
    const [shape,rule]=mode.split("-");
    const {fine,pooled}=features(peak,shape);
    const truth=fine.map(x=>x>5);
    const mask=fine.map((x,i)=>pooled[patch(i)]>5 && (rule==="coarse" || x>5));
    const a=bounds(truth), b=bounds(mask);
    function area(box) {return (box[2]-box[0])*(box[3]-box[1]);}
    let boxIoU=null;
    if(a && b) {
      const overlap=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),
                     Math.min(a[2],b[2]),Math.min(a[3],b[3])];
      const shared=Math.max(0,overlap[2]-overlap[0])*Math.max(0,overlap[3]-overlap[1]);
      boxIoU=shared/(area(a)+area(b)-shared);
    }
    const hits=mask.filter((v,i)=>v && truth[i]).length;
    const union=mask.filter((v,i)=>v || truth[i]).length;
    return {fine,pooled,truth,mask,a,b,hits,union,dice:union?2*hits/(union+hits):null,present:pooled.some(v=>v>5),
            boxIoU,maskIoU:union?hits/union:null,accuracy:1-(union-hits)/16};
  }
  // Differentiate the first input plane and its kernel, keeping the other plane fixed.
  function convgrad(count,mode) {
    const g=mode==="single"?[1,0,0,0]:[1,1,1,1], kernel=[-1,1,-1,1];
    const dx=Array(9).fill(0), dk=Array(4).fill(0);
    let window=[];
    for(let i=0;i<count;i++) {
      const {start}=convolve(i,1);
      window=[0,1,3,4].map(k=>start+k);
      window.forEach((p,j)=>{
        dx[p]+=g[i]*kernel[j];
        dk[j]+=g[i]*planes[0][p];
      });
    }
    return {g,dx,dk,window};
  }
  // Fixed noise realization across the alpha sweep. Fine values are scores, not probabilities.
  function multiscale(percent,amplitude) {
    const truth=[], fine=[], sums=Array(16).fill(0), blocks=[], small=[];
    let seed=121;
    for(let y=0;y<12;y++) for(let x=0;x<12;x++) {
      const isSmall=x>=9 && x<=10 && y>=5 && y<=6;
      const v=Number(isSmall || (x>=1 && x<=6 && y>=2 && y<=9));
      if(isSmall) small.push(fine.length);
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const f=v+amplitude*(seed/2147483648-1);
      const block=Math.floor(y/3)*4+Math.floor(x/3);
      truth.push(v); fine.push(f); sums[block]+=f; blocks.push(block);
    }
    const coarse=blocks.map(b=>sums[b]/9), a=percent/100;
    const score=fine.map((v,i)=>a*v+(1-a)*coarse[i]);
    const mask=score.map(v=>Number(v>=.5));
    const missed=mask.filter((v,i)=>v<truth[i]).length;
    const extra=mask.filter((v,i)=>v>truth[i]).length;
    const total=truth.reduce((s,v)=>s+v,0);
    const hits=small.filter(p=>mask[p]).length;
    return {truth,fine,coarse,score,mask,missed,extra,hits,iou:(total-missed)/(total+extra)};
  }
  return {convgrad,multiscale,features,mix,readout,dev,fold,run,train,valid,points,cluster,planes,convolve};
})();
if (typeof module!=="undefined") module.exports = {...Workshop, labs:workshopLabs};

function workshopLabs({tr,fmt}) {
  const W=Workshop, V="var(--a-line)", T="var(--a-teal)", O="var(--a-tan)", G="var(--a-grid)";
  const line=(x,y,u,v,c=G,b=1)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${b}" stroke-linecap="round"/>`;
  const label=(x,y,v,align="middle")=>`<text x="${x}" y="${y}" text-anchor="${align}">${v}</text>`;
  const box=(x,y,w,h,c,alpha=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" opacity="${alpha}"/>`;
  const dot=(x,y,c,r=5,open=false)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${open?"var(--md-default-bg-color)":c}" stroke="${c}" stroke-width="2"/>`;
  function plot(w,h,desc,svg,stats) {
    return `<svg role="img" aria-label="${desc}" viewBox="0 0 ${w} ${h}">${svg}</svg><div class="readings">${stats.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join("")}</div>`;
  }
  function pipeline(i,k,w) {
    const {rows,mae,center}=W.fold(i,k), d=(w-12)/9;
    let g=label(w/2,17,tr("深色三张留作验证 · 其余六张拟合","Three held out · six for fitting"));
    W.dev.forEach(([x,r],j)=>{
      const on=Math.floor(j/3)===i, left=6+j*d;
      g+=box(left,28,d-3,45,on?V:T,on ? .26 : .08)+label(left+d/2-1,45,r)+label(left+d/2-1,63,x??"?");
      if(on) g+=line(left+2,72,left+d-5,72,V,3);
    });
    const X=x=>35+x*(w-85)/32;
    g+=dot(17,98,T,4)+label(28,102,tr("实测","Actual"),"start")+dot(w/2,98,V,4,true)+label(w/2+11,102,tr("预测","Predicted"),"start");
    for(const v of [0,10,20,30]) g+=line(X(v),116,X(v),212)+label(X(v),230,v);
    rows.forEach(({y,pred},j)=>{
      const h=130+j*34;
      g+=label(15,h+4,3*i+j+1)+line(X(y),h,X(pred),h,O,4)+dot(X(y),h,T)+dot(X(pred),h,V,4,true)+label(w-7,h+4,"|"+Math.abs(y-pred)+"|","end");
    });
    return plot(w,242,tr("验证误差，单位为分钟","Held-out errors in minutes"),g,[
      [tr("填补距离","Impute"),center],[tr("本折 MAE","Fold MAE"),fmt(mae,2)],
      [tr("三折均值","CV MAE"),fmt([0,1,2].reduce((s,j)=>s+W.fold(j,k).mae,0)/3,2)]]);
  }
  const traces=[W.run(false),W.run(true)];
  function fitnet(step,mode,w) {
    const frames=traces[mode], z=frames[step], h=w<465?168:187, side=w<465, pw=side?w:w/2;
    const X=x=>pw/2+x*(pw-42)/3.6, Y=b=>h/2+13-b*(h-54)/4;
    let g=label(pw/2,16,tr("圆为训练 · 菱形为验证","Train ●   Validation ◆"));
    g+=line(12,Y(0),pw-10,Y(0))+line(X(0),27,X(0),h-6);
    g+=label(9,37,"b","start")+label(pw-7,Y(0)-6,"x","end");
    g+=line(X(-2*z.c/z.a),Y(2),X(2*z.c/z.a),Y(-2),V,3);
    for(const [x,b,y] of W.train) {
      g+=dot(X(x),Y(b),y?T:O,4);
      if(mode) g+=dot(X(x),Y(-b),y?T:O,4,true);
    }
    for(const [x,b,y] of W.valid) {
      const u=X(x),v=Y(b), wrong=Number(z.a*x+z.c*b>=0)!==y;
      g+=`<path d="M${u} ${v-5}l5 5-5 5-5-5Z" fill="${y?T:O}"/>`;
      if(wrong) g+=`<circle cx="${u}" cy="${v}" r="9" stroke="var(--a-red)" fill="none"/>`;
    }
    const left=side?0:pw, top=side?h+6:0;
    const U=i=>left+30+i*(pw-45)/40, L=v=>top+h-25-v*(h-62)/2;
    g+=line(left+12,top+13,left+26,top+13,T,3)+label(left+31,top+17,tr("训练损失","Training"),"start");
    g+=line(left+pw/2,top+13,left+pw/2+14,top+13,O,3)+label(left+pw/2+19,top+17,tr("验证损失","Validation"),"start");
    for(const v of [0,1,2]) g+=line(U(0),L(v),U(40),L(v))+label(left+14,L(v)+4,v);
    for(const i of [0,20,40]) g+=label(U(i),top+h-7,i);
    for(const [key,c] of [["train",T],["valid",O]]) {
      for(let i=1;i<=step;i++) g+=line(U(i-1),L(frames[i-1][key]),U(i),L(frames[i][key]),c,2.6);
      g+=dot(U(step),L(z[key]),c,4);
    }
    return plot(w,top+h+4,tr("决策边界与两条损失曲线","Boundary and two loss curves"),g,[
      [tr("原训练集","Original train"),fmt(z.train,4)],[tr("验证集","Validation"),fmt(z.valid,4)],[tr("验证答对","Correct"),z.hits+"/4"]]);
  }
  function density(radius,min,w) {
    const {labels,core,near,noise,count}=W.cluster(radius,min);
    // Keep the full probe circle on screen at every radius.
    const step=Math.min((w-28)/10.5,33);
    const X=x=>w/2+(x-2.75)*step, Y=y=>10+(6.5-y)*step;
    let g="";
    W.points.forEach(([x,y],i)=>{
      if(!core[i]) return;
      for(const j of near[i]) if(j>i && core[j])
        g+=line(X(x),Y(y),X(W.points[j][0]),Y(W.points[j][1]),G,2);
    });
    g+=`<circle cx="${X(2)}" cy="${Y(2)}" r="${step*radius}" stroke="${V}" stroke-dasharray="4 4" fill="${V}" fill-opacity=".05"/>`;
    W.points.forEach(([x,y],i)=>{
      const u=X(x),v=Y(y),c=labels[i]===0?T:O;
      g+=labels[i]<0 ? line(u-4,v-4,u+4,v+4,"currentColor",2)+line(u-4,v+4,u+4,v-4,"currentColor",2):dot(u,v,c,5,!core[i]);
    });
    g+=label(X(2),Y(2)-11,"P")+label(w/2,Y(-2.5)+22,tr("实心 · 核心　空心 · 边界　× 噪声","● Core    ○ Border    × Noise"));
    return plot(w,Y(-2.5)+34,tr("密度连接的两片点云","Density connectivity"),g,[
      [tr("P 附近含自身","Near P incl. P"),near[8].length],[tr("簇数","Clusters"),count],[tr("噪声数","Noise"),noise]]);
  }
  function channels(i,mix,w) {
    const {start,u,v,out}=W.convolve(i,mix), d=Math.min(42,(w-34)/7);
    let g="";
    W.planes.forEach((p,c)=>{
      const x=w/2+(c ? .45 : -3.45)*d, color=c?T:V;
      g+=label(x+1.5*d,18,"C"+(c+1)+" · "+(c&&mix<0?"−K":"K"));
      p.forEach((n,j)=>{
        const a=x+j%3*d,b=29+Math.floor(j/3)*d,on=[0,1,3,4].includes(j-start);
        g+=box(a,b,d-2,d-2,on?color:G,on ? .18 : .35)+label(a+d/2,b+d/2+3,n);
      });
      const l=x+start%3*d, t=29+Math.floor(start/3)*d;
      g+=`<rect x="${l}" y="${t}" width="${2*d-2}" height="${2*d-2}" rx="5" stroke="${color}" stroke-width="2" fill="none"/>`;
      g+=line(x+1.5*d,32+3*d,w/2,59+3*d,color,2);
    });
    g+=label(w/2,78+3*d,u+" + ("+v+") + 1 = "+out);
    for(let j=0;j<4;j++) {
      const x=w/2+(j%2-1)*d,y=88+3*d+Math.floor(j/2)*d;
      g+=box(x,y,d-2,d-2,i===j?O:G,i===j ? .28 : .6)+label(x+d/2,y+d/2+3,j<=i?W.convolve(j,mix).out:"·");
    }
    return plot(w,95+5*d,tr("两路响应相加后只加一次偏置","Sum two responses then add one bias"),g,
      [["C1",u],["C2",v],[tr("输出","Output"),out]]);
  }
  // In every panel a filled dot marks the active cell even without color.
  function grid(data,n,cx,y,d,color,text,on) {
    let g="";
    data.forEach((v,i)=>{
      const x=cx+(i%n-n/2)*d, top=y+Math.floor(i/n)*d;
      const active=on(v,i);
      g+=box(x+1,top+1,d-2,d-2,active?color:G,active ? .23 : .52);
      const value=text(v,i);
      if (value!=="") g+=label(x+d/2,top+d/2+4,value);
      if(active && value==="")g+=dot(x+d/2,top+d/2,color,Math.min(4,d*.2));
    });
    return g;
  }
  function patchmix(i,gain,w) {
    const m=W.mix(i,gain), d=Math.min(34,(w-22)/8);
    const y=29, x1=w*.25,x2=w*.75;
    let g=label(x1,17,tr("响应","Features"))+label(x2,17,tr("块值","Values"));
    g+=grid(m.fine,4,x1,y,d,V,String,v=>v===9);
    g+=grid(m.values,2,x2,y,d*2,V,String,Boolean);
    const mid=y+4*d+29;
    g+=label(x1,mid,tr("头 A · 等权","Head A · uniform"))+label(x2,mid,tr("头 B · 位置","Head B · position"));
    const z=mid+10;
    for (const [x,weights,c] of [[x1,m.global,V],[x2,m.local,T]]) {
      weights.forEach((a,j)=>{
        const left=x+(j%2-1)*d*2, top=z+Math.floor(j/2)*d*1.42;
        g+=box(left+1,top+1,2*d-2,1.42*d-2,c,.06+.32*a);
        g+=label(left+d,top+.7*d+3,String(Math.round(a*8))+"/8");
        if(m.values[j])g+=dot(left+d,top+1.42*d-5,O,3);
      });
    }
    const bottom=z+2.84*d;
    g+=label(x1,bottom+19,"A = "+m.g)+label(x2,bottom+19,"B = "+m.l);
    g+=label(w/2,bottom+45,tr("橙点 · 唯一非零块","Dot · only nonzero value"));
    return plot(w,bottom+56,tr("两个头读取同一张特征图","Two heads reading the same map"),g,[
      ["B − A",fmt(m.hidden[1],3)], [tr("前馈增量","FFN adds"),fmt(Math.max(0,m.hidden[1]),3)],
      [tr("输出通道 2","Output 2"),fmt(m.out[1],3)]]);
  }
  function pixelhead(i,mode,w) {
    const m=W.readout(i,mode), d=Math.min(40,(w-28)/8), x1=w*.25,x2=w*.75, y=32;
    let g=label(x1,18,tr("真实前景","Truth"))+label(x2,18,tr("预测前景","Prediction"));
    for (const [x,mask,rect,c] of [[x1,m.truth,m.a,T],[x2,m.mask,m.b,V]]) {
      g+=grid(mask,4,x,y,d,c,()=>"",Boolean);
      if (rect) {
        const [l,t,r,b]=rect;
        g+='<rect x="'+(x+(l-2)*d)+'" y="'+(y+t*d)+'" width="'+((r-l)*d)+'" height="'+((b-t)*d)+'" fill="none" stroke="'+c+'" stroke-width="2"/>';
      }
    }
    const foot=y+d*4+25;
    g+=label(w/2,foot,tr("前景交集 / 并集","Shared / union")+"  "+m.hits+" / "+m.union);
    g+=label(w/2,foot+23,tr("像素准确率","Pixel accuracy")+"  "+(16*m.accuracy)+" / 16");
    const show=n=>n===null?"—":fmt(n,2);
    return plot(w,foot+38,tr("同一张图的包围框与掩码","Boxes and masks on the same image"),g,[
      [tr("有目标吗","Object?"),m.present?tr("有","Yes"):tr("无","No")],
      [tr("框 IoU","Box IoU"),show(m.boxIoU)],[tr("前景 IoU","Mask IoU"),show(m.maskIoU)],["Dice",show(m.dice)]]);
  }
  function panelGrid(w,n) {
    const cols=w<510?2:4, span=w/cols, size=Math.min(span-18,n===3?123:162);
    const origin=i=>[span*(i%cols+.5)-size/2,32+Math.floor(i/cols)*(size+43)];
    return {size,cell:size/n,origin,end:Math.ceil(4/cols)*(size+43)};
  }
  const outline=(x,y,size,c)=>`<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="none" stroke="${c}" stroke-width="2" rx="3"/>`;
  function convgrad(count,mode,w) {
    const {g,dx,dk,window}=W.convgrad(count,mode);
    const {size,origin,end}=panelGrid(w,3);
    let svg="";
    [g,W.planes[0],dx,dk].forEach((a,j)=>{
      const [x,y]=origin(j), n=Math.sqrt(a.length), d=size/n;
      svg+=label(x+size/2,y-12,["G","X","∂L/∂X","∂L/∂K"][j]);
      a.forEach((v,k)=>{
        const xp=x+(k%n)*d, yp=y+Math.floor(k/n)*d;
        const c=j===1?V:v<0?O:T, max=[1,9,2,26][j];
        svg+=box(xp+1,yp+1,d-2,d-2,c,.055+.27*Math.abs(v)/max);
        if(j===0 && k<count) svg+=line(xp+5,yp+d-5,xp+d-5,yp+d-5,V,2);
        svg+=label(xp+d/2,yp+d/2+4,v);
      });
      if(count>0) {
        const k=[count-1,window[0],window[0],0][j];
        svg+=outline(x+k%n*d,y+Math.floor(k/n)*d,j?2*d:d,V);
      }
    });
    svg+=label(w/2,end+10,tr("紫框为当前窗口 · 下划线表示已累加","Box: current · underline: added"));
    return plot(w,end+24,tr("逐窗口累加输入梯度与共享核梯度","Input and shared kernel gradients by window"),svg,[
      [tr("已累加","Added"),count+" / 4"],[tr("输入中心","Center ∂X"),dx[4]],[tr("核左上","First ∂K"),dk[0]]]);
  }
  function multiscale(percent,amplitude,w) {
    const m=W.multiscale(percent,amplitude), {size,cell:d,origin,end}=panelGrid(w,12);
    let svg="";
    const names=[tr("细图 F","Fine F"),tr("粗图 C","Coarse C"),tr("融合 S","Blend S"),tr("预测与误差","Mask errors")];
    [m.fine,m.coarse,m.score,m.mask].forEach((a,j)=>{
      const [x,y]=origin(j);
      svg+=label(x+size/2,y-12,names[j]);
      a.forEach((v,k)=>{
        const xp=x+k%12*d, yp=y+Math.floor(k/12)*d, err=j===3?v-m.truth[k]:0;
        const c=err<0?O:err>0?V:T;
        const alpha=err?1:.055+.84*Math.min(1,Math.max(0,v));
        svg+=`<rect x="${xp}" y="${yp}" width="${d-.45}" height="${d-.45}" fill="${c}" opacity="${alpha}"/>`;
      });
      if(j===1) for(let k=3;k<12;k+=3)
        svg+=line(x+k*d,y,x+k*d,y+size)+line(x,y+k*d,x+size,y+k*d);
      if(j>1) svg+=outline(x+9*d,y+5*d,2*d,"currentColor");
    });
    [[T,tr("命中","Hit")],[O,tr("漏检","Miss")],[V,tr("误检","Extra")]].forEach(([c,t],j)=>{
      const x=w*(j+.5)/3;
      svg+=box(x-28,end+3,11,11,c)+label(x+6,end+13,t);
    });
    const X=p=>42+(w-64)*p/100, Y=i=>end+104-72*i;
    svg+=label(3,end+32,"IoU","start");
    for(const v of [0,.5,1]) svg+=line(X(0),Y(v),X(100),Y(v))+label(33,Y(v)+4,v,"end");
    for(const p of [0,25,50,75,100]) svg+=label(X(p),end+122,p+"%");
    const pts=[];
    for(let p=0;p<=100;p+=5) pts.push(X(p)+","+Y(W.multiscale(p,amplitude).iou));
    svg+=`<polyline points="${pts.join(" ")}" stroke="${T}" stroke-width="2" fill="none"/>`;
    svg+=line(X(percent),Y(0),X(percent),Y(m.iou),V,2)+dot(X(percent),Y(m.iou),V,4);
    return plot(w,end+136,tr("多尺度融合对小目标召回和前景交并比的影响","Fine-scale weight versus small-object recall and foreground IoU"),svg,[
      [tr("前景 IoU","Mask IoU"),fmt(m.iou,3)],[tr("小目标命中","Small hits"),m.hits+" / 4"],
      [tr("漏检","Missed"),m.missed],[tr("误检","Extra"),m.extra]]);
  }
  const vision=(choice,choices,draw)=>({options:{label:tr("峰位置","Peak"),min:0,max:15,
    initial:0,step:1,seconds:1.25,stops:[0,1,2,5,10,15],choice,choices},draw});
  function steps(label,max,seconds,choice,choices,draw) {
    return {options:{label,min:0,max,initial:0,step:1,seconds,choice,choices,display:i=>String(i+1)},draw};
  }
  return {
    convgrad:{options:{label:tr("窗口数","Windows"),min:0,max:4,initial:0,step:1,seconds:1.6,stops:[0,1,2,3,4],
      choice:tr("上游梯度 G","Upstream G"),choices:[[tr("全为 1","All ones"),"all"],[tr("仅左上为 1","Top left only"),"single"]]},draw:convgrad},
    multiscale:{options:{label:tr("细图权重 α","Fine weight α"),min:0,max:100,initial:0,step:5,seconds:.55,display:p=>p+"%",stops:[0,25,50,75,100],
      choice:tr("噪声幅度","Noise"),choices:[["0.65",.65],["0",0],["0.80",.8]]},draw:multiscale},
    patchmix:vision(tr("头 B","Head B"),[[tr("偏向左上","Favor top left"),5],[tr("等权","Uniform"),1]],patchmix),
    pixelhead:vision(tr("形状与读法","Shape & rule"),[
      [tr("单点 · 粗图","Point · coarse"),"point-coarse"],
      [tr("单点 · 融合","Point · fusion"),"point-fine"],
      [tr("L 形 · 粗图","L · coarse"),"corner-coarse"],
      [tr("L 形 · 融合","L · fusion"),"corner-fine"],
      [tr("空图","Empty"),"blank-coarse"]
    ],pixelhead),
    pipeline:steps(tr("验证折","Fold"),2,2.4,tr("候选模型","Model"),
      [["K = 1",1],["K = 3",3],["K = 5",5],[tr("中位数基线","Median baseline"),0]],pipeline),
    fitnet:{options:{label:tr("更新次数","Updates"),min:0,max:40,initial:0,step:1,speed:3,stops:[0,1,10,40],
      choice:tr("训练数据","Training set"),choices:[[tr("原样","Original"),0],[tr("加入反色背景","Add reversed backgrounds"),1]]},draw:fitnet},
    density:{options:{label:"ε",min:.5,max:4.5,initial:1,step:.1,speed:.38,stops:[.9,1,1.5,3,4],
      choice:"MinPts",choices:[["4",4],["3",3],["5",5]]},draw:density},
    channels:steps(tr("窗口位置","Window"),3,1.75,tr("第二通道卷积核","Second kernel"),[["K",1],["−K",-1]],channels)
  };
}
