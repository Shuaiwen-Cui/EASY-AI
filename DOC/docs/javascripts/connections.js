// Small deterministic experiments. The browser and numerical tests use the same functions.
const Connections=(()=>{
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]));
  function location(t,k){
    const mu=(t-10)/10;
    const loss=r=>k===0?r*r/2:k===1?Math.abs(r):Math.abs(r)<=1?r*r/2:Math.abs(r)-.5;
    const psi=r=>k===0?r:k===1?Math.sign(r):Math.min(1,Math.max(-1,r));
    const total=x=>2*loss(x)+loss(x-9);
    const opt=[3,0,.5][k];
    return {mu,opt,total,values:[psi(mu),psi(mu),psi(mu-9)]};
  }
  const cache=new Map();
  function paired(W,t,k){
    if(!cache.has(k)){
      const changes=[0,2].map(n=>{
        const a=W.audit(n,0).rows,b=W.audit(n,2).rows;
        return a.map((v,i)=>Number(b[i].hit)-Number(v.hit));
      });
      let seed=427;
      const draws=seq(2000,()=>{
        const d=[0,0];
        for(let i=0;i<80;i++){
          seed=(Math.imul(1664525,seed)+1013904223)>>>0;
          const j=Math.floor(seed/4294967296*80);
          d[0]+=changes[0][j];d[1]+=changes[1][j];
        }
        return d;
      });
      cache.set(k,{draws,changes});
    }
    const {draws,changes}=cache.get(k),p=t/20;
    const combine=(a,b)=>1.25*((1-p)*a+p*b);
    const scores=draws.slice(0,k).map(a=>combine(...a)).sort((a,b)=>a-b);
    const bins=Array(41).fill(0);
    for(const x of scores)bins[Math.min(40,Math.max(0,Math.round(x)+25))]++;
    return {p,bins,mean:combine(...changes.map(sum)),lo:scores[Math.floor(.025*k)],hi:scores[Math.ceil(.975*k)-1]};
  }
  // Reverse-mode scalar tape. No framework or precomputed gradients in the browser.
  function block(causal=false,input=[[1,0,-1],[0,1,.5]],factor=1){
    const tape=[];
    function node(x,parents=[]){
      const v={x,g:0,parents};tape.push(v);return v;
    }
    const add=(a,b)=>node(a.x+b.x,[[a,1],[b,1]]);
    const mul=(a,b)=>node(a.x*b.x,[[a,b.x],[b,a.x]]);
    const scale=(a,c)=>node(c*a.x,[[a,c]]);
    const power=(a,p)=>node(a.x**p,[[a,p*a.x**(p-1)]]);
    const total=a=>a.reduce(add);
    const norm=a=>{
      const m=scale(total(a),-1/a.length),z=a.map(v=>add(v,m));
      const iv=power(add(node(1e-5),scale(total(z.map(v=>mul(v,v))),1/a.length)),-.5);
      return z.map(v=>mul(v,iv));
    };
    const vec=a=>a.map(x=>node(x));
    const X=input.map(vec),H=X.map(norm),slope=node(factor);
    const heads=[0,1].map(h=>{
      const q=H.map(r=>mul(r[h],slope)),k=H.map(r=>r[(h+1)%3]),v=H.map(r=>r[(h+2)%3]);
      const p=q.map((u,i)=>{
        const e=k.map((w,j)=>{
          if(causal&&j>i)return node(0);
          const s=mul(u,w),z=Math.exp(s.x);
          return node(z,[[s,z]]);
        });
        const inv=power(total(e),-1);
        return e.map(a=>mul(a,inv));
      });
      const o=p.map(row=>total(row.map((a,i)=>mul(a,v[i]))));
      return {p,o};
    });
    const A=X.map((_,i)=>{
      const a=heads[0].o[i],b=heads[1].o[i];
      return [a,b,scale(add(a,b),.5)];
    });
    const residual=(x,y)=>x.map((r,i)=>r.map((u,j)=>add(u,y[i][j])));
    const U=residual(X,A),B=U.map(norm);
    const F=B.map(r=>{
      const h=r.map((v,i)=>add(v,scale(r[(i+1)%3],.25)));
      return h.map(a=>node(Math.max(0,a.x)/2,[[a,a.x>0 ? .5 : 0]]));
    });
    const Z=residual(U,F),L=scale(mul(Z[0][0],Z[0][0]),.5);
    L.g=1;
    for(let j=tape.length-1;j>=0;j--)for(const [p,d] of tape[j].parents)p.g+=tape[j].g*d;
    const matrices=[X,H,heads[0].p,heads[1].p,A,U,B,F,Z];
    return {out:Z[0][0].x,loss:L.x,df:slope.g,matrices:matrices.map(m=>m.map(r=>r.map(({x,g})=>({x,g}))))};
  }
  function implicit(t,m){
    const residual=(1-(1+m)/8)**t,w=(1-residual)/(m+1);
    return {w,train:.5*residual**2,test:.5*(1-w)**2,norm:w*Math.sqrt(m+1),sum:w*(m+1)};
  }
  function scales(t,k){
    // An aligned feature profile through an encoder and a coarse decoder.
    const fine=seq(12,i=>i===t?1:0),low=seq(6,i=>Math.max(fine[2*i],fine[2*i+1]));
    const coarse=fine.map((_,i)=>low[Math.floor(i/2)]);
    const pred=fine.map((x,i)=>k===0?coarse[i]:k===1?(x+coarse[i])/2:.8*x+.2*coarse[i]);
    return {fine,coarse,pred};
  }
  function variational(t,x){
    const e=(t-10)/5,mu=.4*x,s=Math.sqrt(.2),z=mu+s*e,b=2;
    const sample=b*z,loss=(sample-x)**2/2,dmu=b*(sample-x);
    return {e,mu,z,sample,loss,dmu,ds:dmu*e};
  }
  return {location,paired,block,implicit,scales,variational};
})();
function connectionViews({tr,W,seq,P,T,O,G,f,line,text,dot,path,rect,join,render,lab,grid,chart}){
  const C=Connections;
  function robust(t,k,w){
    const m=C.location(t,k),{X,Y,g,curve}=chart(w,[-1,5],[0,k===0?55:16]);
    let svg=g+text(w/2,17,tr("总损失 · 位置参数 μ","Total loss · location μ"))+curve(m.total,P)+dot(X(m.opt),Y(m.total(m.opt)),T,6)+line(X(m.mu),Y(0),X(m.mu),Y(m.total(m.mu)),O)+dot(X(m.mu),Y(m.total(m.mu)),O);
    svg+=text(w/2,224,tr("各样本对导数的贡献","Derivative contributions"));
    m.values.forEach((v,i)=>{
      const y=244+i*22,len=v*(w-99)/(k===0?20:2);
      svg+=text(5,y+4,"y="+[0,0,9][i],"start")+rect(w/2+Math.min(len,0),y-5,Math.abs(len),10,v<0?O:T,.8)+text(w-4,y+4,f(v,1),"end");
    });
    svg+=line(w/2,232,w/2,299);
    return render(w,304,tr("三个观测的损失与梯度","Loss and gradients for three observations"),svg,[["L",f(m.total(m.mu))],[k===1?tr("次梯度","Subgradient"):"L′",f(W.sum(m.values))],["μ*",m.opt]]);
  }
  function uncertainty(t,k,w){
    const m=C.paired(W,t,k),d=(w-26)/41,x=v=>13+(v+25.5)*d;
    let svg=text(w/2,18,tr("准确率差 · 百分点","Accuracy gap · points"));
    m.bins.forEach((b,i)=>{
      const h=115*b/Math.max(...m.bins);
      svg+=rect(13+i*d,155-h,d-.6,h,i<25?O:T,.75);
    });
    svg+=line(x(0),31,x(0),191,P,1.5);
    for(const v of [-25,-15,-5,0,10])svg+=text(x(v),173,v);
    svg+=line(x(m.lo),192,x(m.hi),192,P,3)+dot(x(m.mean),192,P,5);
    return render(w,206,tr("配对重抽样分布与区间","Paired bootstrap distribution and interval"),svg,[
      [tr("样本差","Estimate"),f(m.mean,2)],["2.5%",f(m.lo)],["97.5%",f(m.hi)]]);
  }
  function trace(t,k,w){
    const m=C.block(k),back=t>=9,j=back?17-t:t;
    const names=["X","LN₁","P₁","P₂","MHA","U","LN₂","FFN","Z"];
    const a=m.matrices[j],n=a[0].length,d=Math.min(78,(w-34)/n);
    let svg=text(w/2,16,(back?tr("反向","Backward"):tr("前向","Forward"))+" · "+names[j]);
    names.forEach((v,i)=>{
      const y=39+Math.floor(i/3)*26,x=(i%3+.5)*w/3;
      svg+=rect(x-w/6+4,y-14,w/3-8,22,i===j?P:G,i===j ? .35 : .3)+text(x,y+1,v);
    });
    const run=(name,field,y)=>{
      svg+=text(w/2,y,name);
      a.forEach((row,i)=>row.forEach((v,l)=>{
        const x=(w-n*d)/2+l*d,h=y+10+i*33,xv=v[field];
        svg+=rect(x,h,d-2,31,xv<0?O:T,.055+.33*Math.min(1,Math.abs(xv)))+text(x+d/2,h+20,f(xv,3));
      }));
    };
    run(names[j],"x",122);
    if(back)run("∂L/∂"+names[j],"g",225);
    else svg+=text(w/2,251,tr("第 9 步开始反传","Backward starts at step 9"));
    return render(w,312,tr("完整模块的激活与伴随梯度","Block activations and gradients"),svg,[
      ["Z₁₁",t>=8?f(m.out,3):"—"],["L",t>=8?f(m.loss,3):"—"],["∂L/∂X₂₃",t===17?f(m.matrices[0][1][2].g,3):"—"]]);
  }
  function redundant(t,k,w){
    const z=C.implicit(t,k),{X,Y,curve,g}=chart(w,[0,24],[0,.5]);
    let svg=g+text(w/2,17,tr("训练损失与探针损失","Training and probe losses"))+curve(i=>C.implicit(i,k).train,T)+curve(i=>C.implicit(i,k).test,O);
    svg+=line(X(t),36,X(t),Y(0),P)+dot(X(t),Y(z.train),T)+dot(X(t),Y(z.test),O);
    const s=(w-34)/(k+1);
    for(let i=0;i<=k;i++){
      const x=17+s*i;
      svg+=rect(x+2,255-z.w*80,s-4,z.w*80,i?P:T,.75)+text(x+s/2,272,i?"y":"x");
    }
    return render(w,282,tr("复制特征与隐式偏置","Repeated features and implicit bias"),svg,[
      [tr("训练输出","Fit"),f(z.sum,3)],[tr("探针输出","Probe"),f(z.w,3)],["‖w‖",f(z.norm,3)]]);
  }
  function fusion(t,k,w){
    const {fine,coarse,pred}=C.scales(t,k),s=(w-18)/12;
    let svg="";
    [fine,coarse,pred].forEach((row,j)=>{
      const y=22+77*j;
      svg+=text(w/2,y,[tr("细尺度","Fine"),tr("上采样","Upsampled"),tr("融合读出","Readout")][j]);
      row.forEach((v,i)=>{svg+=rect(9+i*s,y+10,s-1,39,j===2?P:T,.06+.77*v)});
      for(let i=2;i<12;i+=2)svg+=line(8+i*s,y+6,8+i*s,y+52,G,1.5);
    });
    return render(w,236,tr("空间特征的跨尺度融合","Cross-scale spatial fusion"),svg,[
      [tr("峰值","Peak"),f(pred[t])],[tr("相邻位置","Neighbor"),f(pred[t^1])],[tr("差值","Contrast"),f(pred[t]-pred[t^1])]]);
  }
  function vae(t,k,w){
    const z=C.variational(t,k),{X,Y,g,curve}=chart(w,[-2,2],[0,4]);
    let svg=g+text(w/2,17,tr("重构损失 · 噪声 ε","Reconstruction loss · ε"))+
      curve(x=>C.variational(10+x*5,k).loss,P)+dot(X(z.e),Y(z.loss),P);
    svg+=text(w/2,218,tr("均值梯度 · 尺度梯度","Mean and scale gradients"));
    [z.dmu,z.ds].forEach((v,j)=>{
      const d=v*(w-56)/22,y=237+j*24;
      svg+=text(12,y+5,j?"s":"μ")+rect(w/2+Math.min(d,0),y-6,Math.abs(d),12,v>=0?T:O,.8);
    });
    svg+=line(w/2,226,w/2,276);
    return render(w,280,tr("共享噪声下的重参数化","Pathwise reparameterization"),svg,[["z",f(z.z,3)],["∂R/∂μ",f(z.dmu,3)],["∂R/∂s",f(z.ds,3)]]);
  }
  function weights(t,h,w){
    const row=DigitTrace.frames[t],r=W.digits[163],m=NetworkMath.cnn(row.weights,r.x,r.y);
    const maps=[row.weights.slice(9*h,9*h+9),m.conv[h].map(v=>Math.max(v,0)),m.dw.slice(9*h,9*h+9),row.weights.slice(9*h,9*h+9).map((v,i)=>DigitTrace.frames[t+1].weights[h*9+i]-v)];
    const cols=w<470?2:4,d=w/cols,s=Math.min(136,d-16),end=(s+38)*(4/cols);
    let svg="";
    maps.forEach((a,j)=>{
      const x=d*(j%cols+.5),y=24+Math.floor(j/cols)*(s+38);
      svg+=text(x,y-9,["K",tr("激活","ReLU"),"∂L/∂K","ΔK"][j])+grid(x-s/2,y,s,a,Math.sqrt(a.length),Math.max(...a.map(Math.abs),1e-8));
    });
    const norm=a=>{const v=Math.hypot(...a);return v>0 && v<.001?v.toExponential(2):f(v,3);};
    return render(w,end,tr("同一通道的卷积核和梯度","Weights and gradients by channel"),svg,[
      ["‖K‖",norm(maps[0])],["‖∇K L‖",norm(maps[2])],["‖ΔK‖",norm(maps[3])]]);
  }
  return {
    influence:lab("μ",0,60,0,[0,10,15,40,60],tr("损失","Loss"),[[tr("平方","Squared"),0],[tr("绝对","Absolute"),1],["Huber",2]],.19,robust,i=>f((i-10)/10,1)),
    pairedgap:lab("p",0,20,0,[0,5,10,15,20],tr("重抽样次数","Resamples"),[["2000",2000],["200",200]],.63,uncertainty,i=>f(i/20)),    adjointblock:lab(tr("步骤","Step"),0,17,0,[0,4,8,9,13,17],tr("掩码","Mask"),[[tr("双向","Full"),0],[tr("因果","Causal"),1]],1.25,trace),
    copies:lab(tr("更新","Step"),0,24,0,[0,1,4,12,24],"m",[["1",1],["3",3],["7",7]],.5,redundant),
    fusionpath:lab(tr("位置","Position"),0,11,0,[0,1,2,5,8,11],tr("融合","Fusion"),[[tr("仅粗图","Coarse"),0],[tr("等权相加","Add"),1],[tr("拼接投影","Concat"),2]],1,fusion),
    vaepath:lab("ε",0,20,0,[0,5,10,15,20],"x",[["3",3],["−3",-3],["1",1]],.69,vae,i=>f((i-10)/5,1)),
    kernelstep:lab(tr("轮次","Epoch"),0,19,0,[0,1,5,10,19],tr("通道","Channel"),[["3",2],["4",3],["1",0],["2",1]],.95,weights),
  };
}
if(typeof module!=="undefined")module.exports={...Connections,views:connectionViews};
