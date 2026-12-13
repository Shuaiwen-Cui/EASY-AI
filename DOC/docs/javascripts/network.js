// All panels on a page share the same frame and the standard bilingual player.
const NetworkMath=(()=>{
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]));
  function attend(q,flat){
    const k=[-1,0,1],v=flat?[1,1,1]:[0,2,1];
    const e=k.map(a=>Math.exp(a*q)),p=e.map(x=>x/sum(e)),y=dot(p,v);
    const ds=p.map((x,i)=>x*(v[i]-y));
    return {p,k,v,y,ds,dq:dot(ds,k),dk:ds.map(d=>d*q)};
  }
  function cnn(w,x,label){
    // PyTorch parameter order: 36 kernels, 4 biases, 36 readout weights, 1 bias.
    const input=(i,j)=>8*(Math.floor(i/6)+Math.floor(j/3))+i%6+j%3;
    const conv=seq(4,c=>seq(36,i=>w[36+c]+sum(seq(9,j=>x[input(i,j)]*w[c*9+j]))));
    const block=i=>3*Math.floor(i/12)+Math.floor(i%6/2);
    const pool=conv.map(row=>{
      const a=Array(9).fill(0);
      row.forEach((v,i)=>a[block(i)]+=Math.max(0,v)/4);return a;
    });
    const z=w[76]+dot(pool.flat(),w.slice(40,76)),p=1/(1+Math.exp(-z));
    const dx=Array(64).fill(0),dw=Array(36).fill(0);
    const grad=conv.map((a,c)=>a.map((v,i)=>{
      const g=v>0?(p-label)*w[40+c*9+block(i)]/4:0;
      for(let j=0;j<9;j++){
        dx[input(i,j)]+=g*w[9*c+j];dw[9*c+j]+=g*x[input(i,j)];
      }
      return g;
    }));
    return {conv,pool,dx,dw,p,grad,z,loss:Math.max(z,0)-label*z+Math.log1p(Math.exp(-Math.abs(z)))};
  }
  function depth(mode){
    // One realization shared by all depths and initializations.
    let seed=7;
    function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const n=64,x=[seq(n,()=>Math.sqrt(3)*(2*rand()-1))],mat=[],g=[];
    for(let l=0;l<16;l++){
      const a=seq(n,()=>seq(n,()=>Math.sqrt(3*mode/n)*(2*rand()-1)));
      mat.push(a);x.push(a.map(row=>Math.max(0,dot(row,x[l]))));
    }
    g[16]=seq(n,()=>rand()<.5?-1:1);
    for(let l=15;l>=0;l--)g[l]=seq(n,j=>sum(mat[l].map((row,i)=>x[l+1][i]>0?row[j]*g[l+1][i]:0)));
    const rms=a=>Math.sqrt(dot(a,a)/n);
    return {x,g,a:x.map(rms),b:g.map(rms)};
  }
  function landscape(t,k){
    const rate=.16;
    let x=1.6,y=k<0?.15:.68;
    const points=[];
    for(let j=0;j<=t;j++){
      const z=(x*x+k*y*y)/2;
      points.push({x,y,z});x*=1-rate;y*=1-rate*k;
    }
    return points;
  }
  function instance(cut,swap){
    function labels(c,s){
      return seq(100,i=>{
        const x=i%10,y=Math.floor(i/10);
        if(x<1||x>8||y<2||y>7)return 0;
        return (x<=c)!==Boolean(s)?1:2;
      });
    }
    const truth=labels(4,0),pred=labels(cut,swap);
    const matrix=seq(4,i=>{
      const a=1+Math.floor(i/2),b=1+i%2;
      return truth.filter((v,j)=>v===a&&pred[j]===b).length/truth.filter((v,j)=>v===a||pred[j]===b).length;
    });
    const byID=(matrix[0]+matrix[3])/2,other=(matrix[1]+matrix[2])/2;
    return {truth,pred,matrix,byID,direct:byID>=other,best:Math.max(byID,other)};
  }
  function flow(step,rho){
    const t=step/20,v=1-2*(1-rho)*t*(1-t);
    return {cx:2*t,sd:Math.sqrt(v),peak:1/(2*Math.PI*v),mass:1-Math.exp(-.5)};
  }
  return {instance,flow,attend,cnn,depth,landscape};
})();
if(typeof module!=="undefined")module.exports={...NetworkMath,views:networkViews};

function networkViews({tr,W,seq,P,T,O,G,f,line,text,dot,path,rect,join,render,lab,grid,chart}){
  const N=NetworkMath;
  function panels(w,n){
    const cols=w<480?2:n,span=w/cols,s=Math.min(span-18,130);
    return {s,pos:i=>[span*(i%cols+.5)-s/2,26+Math.floor(i/cols)*(s+39)],end:Math.ceil(n/cols)*(s+39)};
  }
  function space(t,key,w){
    const {net,data,hits,loss}=globalThis.XorGeometry.snapshot(key,4,t);
    const {infer}=globalThis.XorGeometry;
    const s=Math.min((w-32)/2,225),pos=(i,x,y)=>[(i+.5)*w/2+s*x/2,34+s*(1-y)/2];
    let g=text(w/4,18,tr("输入 x, y","Input x, y"))+text(3*w/4,18,tr("隐层 h₁, h₂","Hidden h₁, h₂"));
    const project=(i,x,y)=>i?pos(i,...infer(net,x,y).h):pos(i,x,y);
    for(let i=0;i<=1;i++){
      for(let j=-4;j<=4;j++){
        const a=j/4;
        for(let axis=0;axis<2;axis++)g+=path(seq(41,b=>project(i,...(axis?[a,b/20-1]:[b/20-1,a]))),i?P:G,1);
      }
      const v=net.units.map(u=>u[3]);
      if(v[1]!==0){
        const pts=seq(201,b=>{const x=b/100-1;return [x,-(net.c+x*v[0])/v[1]]}).filter(p=>Math.abs(p[1])<=1);
        if(i&&pts.length)g+=path(pts.map(p=>pos(1,...p)),O,2);
      }
      data.forEach(([x,y,l])=>{
        const [a,b]=project(i,x,y);
        g+=l?dot(a,b,T,5):rect(a-5,b-5,10,10,O);
      });
    }
    g+=text(w/2,s+58,tr("● 正类   ■ 负类","● Positive   ■ Negative"));
    return render(w,s+72,tr("同一训练步的特征空间","Hidden geometry at the same step"),g,[[tr("正确","Correct"),hits+"/4"],[tr("损失","Loss"),f(loss,4)],["v₁",f(net.units[0][3])]]);
  }
  function terrain(t,k,w){
    const pts=N.landscape(t,k),m=pts[t],s=Math.min(w/5,110);
    const project=(x,y,z)=>
      [w/2+s*(x-.56*y),32+s*(1.42+.22*x+.38*y-.14*z)];
    let g=text(w/2,17,k>0?tr("正定曲面","Positive definite"):tr("鞍点曲面","Saddle surface"));
    const surface=(x,y)=>project(x,y,(x*x+k*y*y)/2);
    for(let j=-8;j<=8;j++){
      g+=path(seq(41,b=>surface((b-20)*.09,j/10)),j===0?T:G,j===0?2:1.25);
      g+=path(seq(41,b=>surface(j*.225,(b-20)*.04)),j===0?P:G,j===0?2:1.25);
    }
    const xy=pts.map(({x,y,z})=>project(x,y,z));
    g+=path(xy,O,2.5)+join(xy.map(p=>dot(...p,O,2.3)))+dot(...xy[t],O,5)+dot(...surface(0,0),T);
    return render(w,48+s*2.25,tr("损失曲面上的更新","Descent on a loss surface"),g,[["x",f(m.x)],["y",f(m.y)],["L",f(m.z,3)]]);
  }
  const states=new Map();
  function signal(t,mode,w){
    if(!states.has(mode))states.set(mode,N.depth(mode));
    const m=states.get(mode),logs=[...m.a,...m.b].map(Math.log10);
    const {X,Y,g}=chart(w,[0,16],[Math.min(-1,Math.floor(Math.min(...logs))),Math.max(1,Math.ceil(Math.max(...logs)))]);
    let svg=g+text(w/2,16,tr("log₁₀ RMS · 层位置","log₁₀ RMS · layer"))+line(X(t),35,X(t),178,O);
    for(const [a,col] of [[m.a,T],[m.b,P]])svg+=path(a.map((v,i)=>[X(i),Y(Math.log10(v))]),col)+dot(X(t),Y(Math.log10(a[t])),col);
    const scale=w<385?38:48;
    for(const [j,r,c,name] of [[0,m.x[t],T,tr("激活","Signal")],[1,m.g[t],P,tr("梯度","Gradient")]]){
      const center=(j+.5)*w/2;
      svg+=text(center,222,name);
      const max=Math.max(...r.map(Math.abs));
      r.forEach((v,i)=>{const h=Math.abs(v)*scale/max;svg+=rect(center+(i-32)*(w/2-18)/64,277-(v>0?h:0),(w/2-18)/64,h,c,.85)});
      svg+=line(center-w/4+7,277,center+w/4-7,277);
    }
    return render(w,332,tr("逐层比较激活和梯度","Layerwise signals and gradients"),svg,[["RMS(x)",f(m.a[t],4)],["RMS(g)",f(m.b[t],4)],[tr("零激活","Zeros"),m.x[t].filter(v=>v===0).length+"/64"]]);
  }
  function attention(t,flat,w){
    const q=(t-10)/2,m=N.attend(q,flat);
    let g=text(w/2,17,tr("注意力权重","Attention weights"))+line(10,108,w-10,108)+text(w/2,137,tr("分数梯度","Score gradients"))+line(10,198,w-10,198);
    m.p.forEach((p,j)=>{
      const x=w*(j+.5)/3,d=Math.min(w/6,70),v=m.ds[j];
      g+=rect(x-d/2,107-65*p,d,65*p,T,.8)+text(x,101-65*p,f(p,3));
      g+=rect(x-d/2,Math.min(198,198-v*85),d,Math.abs(v*85),v<0?O:P,.82)+text(x,198-85*v+(v<0?15:-7),f(v,3))+text(x,266,"k="+m.k[j]);
    });
    return render(w,277,tr("注意力中权重与敏感度的区别","Attention weights and sensitivities"),g,[["y",f(m.y,3)],["∂y/∂q",f(m.dq,3)],["Σ ∂y/∂s",f(W.sum(m.ds),3)]]);
  }
  function convnet(t,mode,w){
    const {frames}=DigitTrace,frame=frames[t],r=W.digits[mode%1000],x=W.mask(r.x,mode>1000?2:0);
    const m=N.cnn(frame.weights,x,r.y),{s,pos,end}=panels(w,4);
    const names=[tr("输入","Input"),tr("卷积响应","Convolution"),tr("激活与池化","ReLU + pool"),tr("输入梯度","Input gradient")];
    let g="";
    const layers=[[x],m.conv,m.pool,[m.dx]];
    layers.forEach((maps,j)=>{
      const [u,v]=pos(j),size=maps.length===1?s:(s-4)/2;
      const limit=j===0?1:Math.max(.0000001,...maps.flat().map(Math.abs));
      g+=text(u+s/2,v-10,names[j]);
      maps.forEach((map,i)=>g+=grid(u+i%2*(size+4),v+Math.floor(i/2)*(size+4),size,map,Math.sqrt(map.length),limit));
    });
    const X=i=>22+(w-44)*i/20,Y=v=>end+158-v*125;
    g+=text(w/2,end+14,tr("分类概率","Probability"))+rect(22,end+22,w-44,9,O,.75)+rect(22,end+22,(w-44)*m.p,9,T)+text(22,end+47,"8","start")+text(w-22,end+47,"3","end");
    g+=text(w/2,end+70,tr("训练与验证损失","Train and validation loss"))+line(20,Y(0),w-20,Y(0))+line(X(t),end+75,X(t),Y(0),P);
    for(const [field,c] of [["train",T],["val",O]])g+=path(frames.map((a,j)=>[X(j),Y(a[field])]),c)+dot(X(t),Y(frame[field]),c);
    for(const i of [0,5,10,15,20])g+=text(X(i),end+174,i);
    return render(w,end+183,tr("手写数字的卷积、池化和反传","Digit convolution, pooling and backpropagation"),g,[
      ["P(8)",f(m.p,3)],[tr("训练","Train"),f(frame.train,3)],[tr("验证","Validation"),f(frame.val,3)],["‖∇x L‖",f(Math.hypot(...m.dx),3)]]);
  }
  function adaptation(t,k,w){
    const {X,Y,g}=chart(w,[0,12],[56,64]),r=DigitTrace.runs[k];
    let svg=g+text(w/2,17,tr("正确数 · 适配轮次","Correct · adaptation epoch"))+line(X(t),Y(56),X(t),Y(64),P);
    for(const [i,c] of [[0,T],[1,O]]){
      const pts=r.map((a,j)=>[X(j),Y(a[i])]);
      svg+=path(pts,c)+dot(...pts[t],c,4);
    }
    return render(w,205,tr("冻结与微调","Freeze versus fine-tune"),svg,[[tr("原图","Clean"),r[t][0]+"/64"],[tr("遮挡","Masked"),r[t][1]+"/64"],["‖ΔK‖",f(r[t][2],3)]]);
  }
  function objects(t,swap,w){
    const {s,pos,end}=panels(w,4),d=s/10;
    const m=N.instance(t,swap);
    let g="";
    const names=[tr("真实实例","Instances"),tr("预测","Prediction"),tr("语义前景","Foreground"),tr("匹配矩阵","Pairwise IoU")];
    names.forEach((name,j)=>{
      const [x,y]=pos(j);g+=text(x+s/2,y-10,name);
      if(j===3){
        m.matrix.forEach((v,i)=>{
          const u=x+i%2*s/2,b=y+Math.floor(i/2)*s/2;
          g+=rect(u,b,s/2-2,s/2-2,P,.055+.32*v)+text(u+s/4,b+s/4+4,f(v));
          if((i===0||i===3)===m.direct)g+=line(u+4,b+s/2-5,u+s/2-5,b+s/2-5,T,2);
        });
      }else for(let i=0;i<100;i++){
        const a=(j===1?m.pred:m.truth)[i];
        g+=rect(x+i%10*d,y+Math.floor(i/10)*d,d-1,d-1,!a?G:j===2?P:a===1?T:O,a ? .86 : .38);
      }
    });
    return render(w,end+2,tr("实例对应与前景交并比","Instance matching versus foreground IoU"),g,[
      [tr("前景 IoU","Mask IoU"),"1.00"],[tr("逐编号","By ID"),f(m.byID)],[tr("匹配后","Matched"),f(m.best)]]);
  }
  function mass(t,rho,w){
    const m=N.flow(t,rho),s=Math.min((w-32)/7,86);
    const xy=(x,y,z)=>[w/2+s*(x-1-.42*y),41+s*(2+.14*(x-1)+.4*y-1.05*z)];
    const ring=(r,z)=>seq(97,i=>xy(m.cx+r*Math.cos(i*Math.PI/48),r*Math.sin(i*Math.PI/48),z));
    let g=text(w/2,17,tr("二维密度 · 一倍标准差","Density · one standard deviation"));
    for(let j=-2;j<=2;j++)g+=path([xy(-2,j,0),xy(4,j,0)],G)+path([xy(j+1,-2,0),xy(j+1,2,0)],G);
    g+=path(ring(m.sd,0),O,2);
    for(let j=24;j>=0;j--){
      const a=j/10;
      g+=path(ring(a*m.sd,m.peak*Math.exp(-a*a/2)),j===10?O:P,j===10?2.4:1);
    }
    g+=line(...xy(m.cx,0,0),...xy(m.cx,0,m.peak),T,1.6)+dot(...xy(m.cx,0,m.peak),T);
    const y=55+s*3.35;
    g+=text(w/2,y,tr("圆内概率","Probability inside"))+rect(14,y+9,w-28,7,G)+rect(14,y+9,(w-28)*m.mass,7,O);
    return render(w,y+29,tr("高斯密度在缩放下的质量守恒","Mass conservation under Gaussian scaling"),g,[
      ["σ",f(m.sd,3)],[tr("峰值","Peak"),f(m.peak,3)],[tr("圆内概率","Mass"),f(m.mass*100,2)+"%"]]);
  }
  return {
    matchmask:lab(tr("切分列","Split"),1,8,1,[1,2,4,6,8],tr("实例编号","IDs"),[[tr("原顺序","Original"),0],[tr("交换","Swapped"),1]],1,objects),
    flowmass:lab("t",0,20,0,[0,5,10,15,20],"ρ",[["0",0],["−0.8",-.8],["1",1]],.56,mass,i=>f(i/20)),
    hiddenmap:lab(tr("更新","Step"),0,60,0,[0,1,7,8,30,60],tr("初始化","Init"),[["A","A"],["B","B"]],.25,space),
    surface:lab(tr("更新","Step"),0,16,0,[0,1,4,8,16],"κ",[["10",10],["2",2],["−0.5",-.5]],.61,terrain),
    depthflow:lab(tr("层位置","Layer"),0,16,0,[0,4,8,12,16],tr("权重方差","Variance"),[["1/d",1],["2/d",2],["3/d",3]],.79,signal),
    attngrad:lab("q",0,20,0,[0,6,10,14,20],"V",[["0, 2, 1",0],["1, 1, 1",1]],.65,attention,t=>f((t-10)/2,1)),
    digitnet:lab(tr("训练轮次","Epoch"),0,20,0,[0,5,10,15,20],tr("样本","Input"),[["3 · 128",128],["8 · 129",129],["8 · 163",163],[tr("遮挡 · 129","Mask · 129"),1129]],.95,convnet),
    adaptcnn:lab(tr("适配轮次","Epoch"),0,12,0,[0,2,4,8,12],tr("更新","Update"),[[tr("分类头","Head"),0],[tr("全网络","All"),1]],1,adaptation)
  };
}
