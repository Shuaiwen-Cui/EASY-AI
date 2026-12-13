// Pure calculations shared between the bilingual diagrams and their numerical tests.
const CourseMath=(()=>{
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=a=>a.reduce((s,x)=>s+x,0);
  function mask(t,first){
    const p=[.2,.4,.8,.6,.9],n=p.length-first;
    const terms=p.map((v,i)=>i<first?0:-Math.log(v)/n);
    return {p,terms,n,loss:sum(terms),grad:t<first?0:(p[t]-1)/n};
  }
  function preference(t,beta){
    const inc=[0,.5,-.3,.8];
    const path=seq(5,i=>sum(inc.slice(0,i))),d=path[t];
    const loss=Math.log1p(Math.exp(-beta*d)),grad=-beta/(1+Math.exp(beta*d));
    return {path,d,loss,grad};
  }
  function sensor(n,rho){
    const r=rho+(1-rho)/n;
    return {r,effective:1/r,variance:r/(1+r),naive:1/(n+1)};
  }
  // Enumerate 3^H plans. Resolve exact ties in action order 0, -1, +1.
  function plan(x,v,h){
    if(!h)return {cost:0,actions:[]};
    let best={cost:Infinity};
    for(const u of [0,-1,1]){
      const next=plan(x+v,v+u,h-1);
      const cost=(x+v-6)**2+.25*u*u+next.cost;
      if(cost<best.cost)best={cost,actions:[u,...next.actions]};
    }
    return best;
  }
  function roll(t,feedback){
    let x=0,v=0;
    const initial=plan(0,0,6),actual=[x],nominal=[x],actions=[];
    let y=0,z=0,forecast=[],pending=[];
    for(let i=0;i<=6;i++){
      const a=feedback?plan(x,v,6-i).actions:initial.actions.slice(i);
      if(i===t){
        pending=a;
        let pos=x,speed=v;
        forecast=[x,...a.map(u=>{pos+=speed;speed+=u;return pos})];
      }
      if(i===6)break;
      y+=z;z+=initial.actions[i];nominal.push(y);
      x+=v+(i===1?2:0);v+=a[0];actual.push(x);actions.push(a[0]);
    }
    return {actual,nominal,forecast,pending,actions};
  }
  function buckets(i,startup){
    const b=2**i,span=startup+.4*b;
    let end=0;
    const bars=seq(8/b,j=>{
      const ready=(j+1)*b,start=Math.max(end,ready);
      end=start+span;
      return {ready,start,end};
    });
    return {b,bars,work:span*bars.length,end,tail:end-8};
  }
  function checkpoint(i,n){
    const d=2**i,stored=n/d,extra=d-1;
    return {d,stored,extra,peak:stored+extra,replay:n-stored};
  }
  return {mask,preference,sensor,plan,roll,buckets,checkpoint};
})();
function courseViews({tr,seq,P,T,O,G,f,line,text,dot,path,rect,join,render,lab,chart}){
  const C=CourseMath;
  function mask(t,k,w){
    const m=C.mask(t,k),d=Math.min(31,(w-108)/5),x=(w-5*d-86)/2;
    const names=["BOS","P₁","P₂","A₁","A₂","EOS"];
    let g=text(w/2,16,tr("可见前缀 → 监督目标","Visible prefix → target"));
    for(let i=0;i<5;i++){
      const y=47+31*i;
      g+=text(x+d*(i+.5),38,names[i]);
      if(i===t)g+=rect(x-3,y-2,5*d+94,33,P,.1);
      for(let j=0;j<5;j++)g+=rect(x+j*d,y,d-2,27,j<=i?P:G,j<=i?(i===t?.92:.33):.25);
      g+=text(x+d*5+21,y+18,names[i+1]);
      if(i>=k)g+=rect(x+d*5+43,y+6,42*m.terms[i]/.322,15,T);
      else g+=text(x+d*5+51,y+18,"×");
    }
    g+=text(w/2,224,"p("+names[t+1]+") = "+f(m.p[t])+"     ∂L/∂z = "+f(m.grad,3));
    return render(w,236,tr("因果掩码与损失","Causal mask and loss"),g,[["Σ m",m.n],["L",f(m.loss,3)],["Lᵢ",f(m.terms[t],3)]]);
  }
  function odds(t,k,w){
    const m=C.preference(t,k),{g,X,Y}=chart(w,[0,4],[0,1],196);
    let svg=g+text(w/2,16,tr("累计对数比差 d","Cumulative margin d"));
    const points=m.path.slice(0,t+1).map((v,i)=>[X(i),Y(v)]);
    svg+=path(points,P)+join(points.map(p=>dot(...p,P,3)))+dot(...points[t],O,5);
    const a=x=>w/2+(w-52)*x/4;
    svg+=line(a(-1),237,a(1),237)+text(w/2,218,"σ(βd) = "+f(Math.exp(-m.loss),3));
    for(let j=-1;j<=1;j++)svg+=text(a(j),256,j);
    svg+=path(seq(61,i=>[a((i-30)/30),237-25*Math.tanh(k*(i-30)/60)]),T);
    svg+=dot(a(m.d),237-25*Math.tanh(k*m.d/2),O);
    return render(w,264,tr("偏好差与损失","Margin and loss"),svg,[["d",f(m.d)],["L",f(m.loss,3)],["∂L/∂d",f(m.grad,3)]]);
  }
  function sensor(t,k,w){
    const m=C.sensor(t,k),{g,X,Y,curve}=chart(w,[0,16],[0,.5]);
    let svg=g+text(w/2,16,tr("后验方差 · 观测数","Posterior variance vs count"));
    svg+=curve(x=>1/(1+x),O,1,16)+curve(x=>C.sensor(x,k).variance,P,1,16);
    svg+=line(X(t),Y(0),X(t),Y(.5),T)+dot(X(t),Y(m.naive),O,5)+dot(X(t),Y(m.variance),P);
    svg+=text(w/2,222,"Var(mean) = "+f(k)+" + "+f(1-k)+" / "+t);
    return render(w,234,tr("相关观测的信息量","Information in correlated readings"),svg,[["n eff",f(m.effective)],["P⁺",f(m.variance,3)],["ρ = 0",f(m.naive,3)]]);
  }
  function roll(t,k,w){
    const m=C.roll(t,k),{g,X,Y}=chart(w,[0,6],[0,8]);
    const pts=(a,b=0)=>a.map((v,i)=>[X(i+b),Y(v)]);
    let svg=g+text(w/2,16,tr("位置 · 离散时间","Position vs step"))+line(X(0),Y(6),X(6),Y(6),T);
    for(const p of pts(m.nominal))svg+=dot(...p,T,3);
    svg+=path(pts(m.forecast,t),O,2)+path(pts(m.actual.slice(0,t+1)),P,3);
    svg+=dot(X(t),Y(m.actual[t]),P,5);
    for(let i=t;i<6;i++)svg+=dot(X(i+1),Y(m.forecast[i-t+1]),O,2.6);
    for(let i=0;i<6;i++)svg+=rect(X(i)+1,211,X(1)-X(0)-2,22,i<t?P:O,.2)+text(X(i+.5),227,i<t?m.actions[i]:m.pending[i-t]);
    return render(w,242,tr("扰动后的动作序列","Actions after a disturbance"),svg,[["x",m.actual[t]],["u",m.actions[t]??"—"],["x̂₆",m.forecast.at(-1)]]);
  }
  function buckets(t,k,w){
    const m=C.buckets(t,k),X=v=>12+(w-29)*v/12;
    let g=text(w/2,16,tr("反向计算与通信 · ms","Backward and transfer · ms"));
    for(let i=0;i<=12;i+=2)g+=line(X(i),40,X(i),168)+text(X(i),185,i);
    for(let i=0;i<8;i++)g+=rect(X(i),52,X(1)-X(0)-1,30,P,.8);
    for(const {ready,start,end} of m.bars){
      g+=path([[X(ready),82],[X(ready),96],[X(start),112]],T,1.5);
      g+=rect(X(start),112,X(end)-X(start)-1,30,T,.82);
    }
    g+=line(X(8),42,X(8),168,O,1.5)+line(X(8),157,X(m.end),157,O,3);
    return render(w,196,tr("通信队列与尾部等待","Transfer queue and tail"),g,[[tr("通信","Transfer"),f(m.work,1)], [tr("等待","Tail"),f(m.tail,1)], [tr("总时长","Total"),f(m.end,1)]]);
  }
  function checkpoint(t,n,w){
    const m=C.checkpoint(t,n),d=(w-20)/16;
    let g=text(w/2,18,tr("最后一段反传前的层输入","Inputs before last segment backward"));
    for(let i=0;i<n;i++){
      const x=10+i%16*d,y=32+Math.floor(i/16)*26;
      g+=rect(x,y,d-1,22,i%m.d===0?P:i>n-m.d?O:G);
    }
    g+=text(w/2,102,tr("峰值 · 分段长度","Peak vs segment length"));
    const y=v=>220-99*v/n;
    for(let j=0;j<5;j++){
      const q=C.checkpoint(j,n),x=w*(j+.5)/5,b=w/9;
      g+=rect(x-b/2,y(q.stored),b,220-y(q.stored),P,j===t?1:.35);
      g+=rect(x-b/2,y(q.peak),b,y(q.stored)-y(q.peak),O,j===t?1:.35);
      g+=text(x,y(q.peak)-5,q.peak)+text(x,238,q.d);
    }
    return render(w,248,tr("检查点与局部重算","Saved inputs and replay"),g,[[tr("常驻","Saved"),m.stored],[tr("峰值","Peak"),m.peak],[tr("重算","Replay"),m.replay]]);
  }
  const powers=i=>String(2**i);
  return {
    targetmask:lab(tr("行","Row"),0,4,0,[0,1,2,4],tr("监督","Targets"),[[tr("全部","All"),0],[tr("回答","Response"),2]],1.6,mask,i=>String(i+1)),
    prefpath:lab(tr("词元数","Tokens"),0,4,0,[0,1,2,3,4],"β",[["1",1],["0.25",.25]],1.5,odds),
    corrstate:lab("n",1,16,1,[1,2,4,8,16],"ρ",[["0.5",.5],["0",0],["1",1]],.65,sensor),
    horizon:lab("t",0,6,0,[0,2,3,4,6],tr("控制","Control"),[[tr("重规划","Replan"),1],[tr("开环","Open loop"),0]],1.4,roll),
    overlapgrad:lab("b",0,3,0,[0,1,2,3],"α (ms)",[["0.8",.8],["0.2",.2]],1.8,buckets,powers),
    replaymem:lab("d",0,4,0,[0,1,2,3,4],"N",[["16",16],["32",32]],1.6,checkpoint,powers)
  };
}
if(typeof module!=="undefined")module.exports={...CourseMath,views:courseViews};
