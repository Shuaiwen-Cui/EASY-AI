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
  return {location,paired};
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
  return {
    influence:lab("μ",0,60,0,[0,10,15,40,60],tr("损失","Loss"),[[tr("平方","Squared"),0],[tr("绝对","Absolute"),1],["Huber",2]],.19,robust,i=>f((i-10)/10,1)),
    pairedgap:lab("p",0,20,0,[0,5,10,15,20],tr("重抽样次数","Resamples"),[["2000",2000],["200",200]],.63,uncertainty,i=>f(i/20)),
  };
}
if(typeof module!=="undefined")module.exports={...Connections,views:connectionViews};
