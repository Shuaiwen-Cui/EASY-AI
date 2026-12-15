// The experiments share directions, inputs and output cotangents across all settings.
const InitMath=(()=>{
  const n=64, depth=20, batch=32, array=(length,f)=>Array.from({length},(_,i)=>f(i));
  function normals(seed){
    const uniform=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)+.5)/4294967296;
    return ()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
  }
  function orthonormal(a,d){
    const q=a.slice();
    for(let r=0;r<d;r++){
      const row=q.subarray(r*d,(r+1)*d);
      for(let j=0;j<r;j++){
        let v=0;
        for(let k=0;k<d;k++)v+=q[j*d+k]*row[k];
        for(let k=0;k<d;k++)row[k]-=v*q[j*d+k];
      }
      const size=Math.hypot(...row);
      for(let k=0;k<d;k++)row[k]/=size;
    }
    return q;
  }
  function activate(z,mode){
    if(mode==="linear")return [z,1];
    if(mode==="relu")return z>0?[z,1]:[0,0];
    if(mode==="sigmoid"){
      const y=1/(1+Math.exp(-z));
      return [y,y*(1-y)];
    }
    if(mode==="tanh"){
      const y=Math.tanh(z);
      return [y,1-y*y];
    }
    // Tanh approximation of GELU and its analytic derivative.
    const c=Math.sqrt(2/Math.PI),y=Math.tanh(c*(z+.044715*z**3));
    return [.5*z*(1+y),.5*(1+y)+.5*z*(1-y*y)*c*(1+.134145*z*z)];
  }
  function describe(x){
    let mean=0,s=0,zeros=0;
    for(const v of x){mean+=v;s+=v*v;if(v===0)zeros++}
    mean/=x.length;
    const rms=Math.sqrt(s/x.length),bins=Array(21).fill(0);
    let variance=0;
    for(const v of x){
      variance+=(v-mean)**2;
      const b=rms?Math.floor(10.5+3.5*v/rms):10;
      bins[Math.min(20,Math.max(0,b))]++;
    }
    return {rms,mean,sd:Math.sqrt(variance/x.length),zero:zeros/x.length,bins};
  }
  function weights(){
    const rand=normals(71),sample=length=>Float64Array.from({length},rand);
    const input=sample(batch*n),last=sample(batch*n),gaussian=array(depth,()=>sample(n*n));
    return {input,last,gaussian,orthogonal:gaussian.map(w=>orthonormal(w,n))};
  }
  function trace(data,scale,mode){
    const matrices=scale===null?data.orthogonal:data.gaussian;
    const gain=scale??1, rows=[describe(data.input)], gates=[];
    let x=data.input;
    for(const w of matrices){
      const next=new Float64Array(x.length),gate=new Float64Array(x.length);
      for(let b=0;b<x.length;b+=n)for(let i=0;i<n;i++){
        let z=0;
        for(let j=0;j<n;j++)z+=w[i*n+j]*x[b+j];
        const [y,d]=activate(gain*z,mode);
        next[b+i]=y;gate[b+i]=d;
      }
      x=next;gates.push(gate);rows.push(describe(x));
    }
    let g=data.last;
    rows[depth].grad=describe(g).rms;
    for(let l=depth-1;l>=0;l--){
      const prev=new Float64Array(g.length),w=matrices[l];
      for(let b=0;b<g.length;b+=n)for(let i=0;i<n;i++){
        const a=g[b+i]*gates[l][b+i]*gain;
        for(let j=0;j<n;j++)prev[b+j]+=w[i*n+j]*a;
      }
      g=prev;rows[l].grad=describe(g).rms;
    }
    return rows;
  }
  const results=new Map();
  let data;
  function atlas(mode){
    data??=weights();
    if(!results.has(mode))results.set(mode,[0,.01,1,1/Math.sqrt(n),Math.sqrt(2/n),null].map(v=>trace(data,v,mode)));
    return results.get(mode);
  }
  function fan(m,c){
    return [1/n,2/(n+m),2/n,2/m].map(v=>({v,h:n*v*c,g:m*v*c}));
  }
  function axes(k,angle){
    const [a,b]=[[1,1],[1.4,.2],[Math.SQRT2,0]][k];
    const x=a*Math.cos(angle),y=b*Math.sin(angle);
    return {x,y,a,b,r:Math.hypot(x,y)};
  }
  return {n,depth,batch,activate,describe,orthonormal,atlas,fan,axes};
})();
function initializationViews({tr,seq,P,T,O,G,f,line,text,dot,path,rect,join,render,lab}){
  const M=InitMath;
  const num=x=>x===0?"0":Math.abs(x)>=1e4||Math.abs(x)<.0001
    ? x.toExponential(2).replace("e+","e") : String(+x.toPrecision(3));
  function atlas(t,mode,w){
    const series=M.atlas(mode),names=[tr("全零","Zero"),tr("小随机","Small"),tr("大随机","Large"),"Xavier","He","Q · "+tr("正交","Orthogonal")];
    const labels=["W = 0","σ = 0.01","σ = 1","v = 1/64","v = 2/64","QᵀQ = I"];
    const cols=w>=510?2:1,width=w/cols;
    const header='<div class="init-key"><b>→ '+tr("激活","Signal")+'</b><b>← '+tr("梯度","Gradient")+'</b><span>'+tr("左 · log₁₀ RMS　右 · 激活分布","Left · log₁₀ RMS　Right · activations")+'</span></div>';
    const cells=series.map((rows,i)=>{
      const a=rows[t],s=width-20,L=25,R=s*.59,X=j=>L+j*(R-L)/20;
      // Compare the last three curves on a common tighter axis when they fit.
      const zoom=i>=3 && (mode==="relu"||mode==="linear");
      const top=zoom?4:20,bottom=zoom?-4:-36;
      const Y=v=>v===0?80:10+(top-Math.log10(v))*62/(top-bottom);
      let g="";
      for(const power of [top,0,bottom]){
        const y=Y(10**power);
        g+=text(L-4,y+4,power,"end")+line(L,y,R,y,G,power===0?2:1);
      }
      const left=R+13,h=(s-left)/21,peak=Math.max(...a.bins);
      g+=line(X(t),4,X(t),81,O,1.3)+line(left,73,s,73,G)+line(left+10.5*h,6,left+10.5*h,73,G);
      for(const [key,color] of [["rms",T],["grad",P]]){
        const pts=rows.map((row,j)=>[X(j),Y(row[key])]);
        // Log zero is undefined. Break the line and mark zeros below the scale.
        const valid=pts.filter(p=>p[1]!==80);
        if(valid.length===1)g+=dot(...valid[0],color,2.2);
        else if(valid.length)g+=path(valid,color,2);
        for(const [px,py] of pts)if(py===80)g+=dot(px,py,color,1.3);
        g+=dot(...pts[t],color,3.2);
      }
      a.bins.forEach((count,j)=>{
        const height=65*count/peak;
        if(count)g+=rect(left+j*h,73-height,Math.max(1,h-.9),height,T,.8);
      });
      g+=text(L,95,"0")+text(R,95,20)+text((L+R)/2,95,tr("层","Layer"));
      g+=text(left,95,"−3","start")+text(left+10.5*h,95,0)+text(s,95,"+3","end");
      const state=tr("激活","Signal")+" "+num(a.rms)+" · "+tr("梯度","Gradient")+" "+num(a.grad);
      return '<section><div class="init-label"><strong>'+names[i]+'</strong><span>'+labels[i]+'</span></div>'+
        '<svg viewBox="0 0 '+s+' 102" role="img" aria-label="'+names[i]+' · '+state+'">'+g+'</svg>'+
        '<div class="init-numbers"><b>→ '+num(a.rms)+'</b><b>← '+num(a.grad)+'</b></div>'+
        '<div class="init-stats"><span>μ '+num(a.mean)+'</span><span>SD '+num(a.sd)+'</span><span>'+tr("零","Zero")+' '+f(a.zero*100,1)+'%</span></div></section>';
    });
    return header+'<div class="init-grid" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+cells.join("")+'</div>';
  }
  function fan(t,c,w){
    const m=t*16,rows=M.fan(m,c),names=["LeCun","Xavier","He · in","He · out"];
    const x=v=>79+Math.log2(v*8)*(w-121)/6;
    let g=text(w/2,17,tr("二阶矩倍率 · 64 → ","Moment gain · 64 → ")+m);
    for(const v of [.125,.5,1,2,8])g+=line(x(v),30,x(v),221,v===1?O:G)+text(x(v),238,v);
    for(const [i,a] of rows.entries()){
      const y=52+47*i;
      g+=text(4,y+4,names[i],"start");
      for(const [v,color,offset] of [[a.h,T,-9],[a.g,P,9]]){
        const b=y+offset;
        g+=line(x(.125),b,x(v),b,color,3)+dot(x(v),b,color,4)+text(w-3,b+4,num(v),"end");
      }
    }
    g+=text(w/2,261,tr("上 · 前向      下 · 反向","Top · forward    Bottom · backward"));
    return render(w,272,tr("宽度与二阶矩","Width and second moments"),g,[["fan in",64],["fan out",m],[tr("保留比例","Fraction"),c]]);
  }
  function directions(t,k,w){
    const theta=t*Math.PI/180,p=M.axes(k,theta),cx=w/2,s=Math.min((w-46)/3,88);
    const X=x=>cx+x*s,Y=y=>129-y*s;
    let g=text(cx,18,tr("单位圆经过雅可比矩阵 J","Unit circle mapped by J"));
    g+=line(X(-1.5),129,X(1.5),129)+line(cx,Y(-1.1),cx,Y(1.1));
    for(const [a,b,color] of [[1,1,G],[p.a,p.b,P]]){
      g+=path(seq(121,i=>[X(a*Math.cos(i*Math.PI/60)),Y(b*Math.sin(i*Math.PI/60))]),color,2.4);
    }
    const u=[X(Math.cos(theta)),Y(Math.sin(theta))],v=[X(p.x),Y(p.y)];
    g+=line(cx,129,...u,T,2.6)+dot(...u,T,5)+line(cx,129,...v,O,2)+dot(...v,O,3.5);
    g+=text(cx,250,tr("输入长度 1   →   输出 ","Input length 1   →   output ")+f(p.r,3));
    return render(w,264,tr("方向与增益","Directional gain"),g,[["σ₁",f(p.a,3)],["σ₂",f(p.b,3)],["(σ₁²+σ₂²)/2",f((p.a**2+p.b**2)/2,1)]]);
  }
  return {
    initatlas:lab(tr("层","Layer"),0,20,0,[0,5,10,15,20],tr("激活","Activation"),[["ReLU","relu"],["Linear","linear"],["Sigmoid","sigmoid"],["Tanh","tanh"],["GELU","gelu"]],.8,atlas),
    fangain:lab("fan out",1,16,4,[1,2,4,8,16],tr("激活","Activation"),[["Linear",1],["ReLU",.5]],.8,fan,i=>String(i*16)),
    initaxes:lab("θ",0,180,0,[0,45,90,135,180],"J",[[tr("各向异性","Anisotropic"),1],[tr("正交","Orthogonal"),0],[tr("ReLU 门控","ReLU gate"),2]],.14,directions,i=>i+"°",3)
  };
}
if(typeof module!=="undefined")module.exports={...InitMath,views:initializationViews};
