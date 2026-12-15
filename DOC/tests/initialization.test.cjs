const test=require("node:test"),assert=require("node:assert/strict");
const M=require("../docs/javascripts/initialization"),W=require("../docs/javascripts/geometry");
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t, a+" != "+b);
test("ReLU shared directions give the predicted forward and adjoint ratios",()=>{
  const [zero,small,large,xavier,he]=M.atlas("relu");
  for(let l=0;l<=20;l++){
    near(he[l].rms/xavier[l].rms,2**(l/2));
    near(he[l].grad/xavier[l].grad,2**((20-l)/2));
    assert.equal(small[l].zero,large[l].zero);
    if(l>0)assert.equal(zero[l].rms,0);
    if(l<20)assert.equal(zero[l].grad,0);
  }
  near(he[20].rms,1.59,.005);
});
test("orthogonal linear maps preserve forward and backward lengths",()=>{
  const q=M.atlas("linear")[5];
  for(const row of q){near(row.rms,q[0].rms);near(row.grad,q[20].grad)}
  near(q[20].rms,.982,.0005);
  near(M.atlas("relu")[5][20].rms,.00063,.000005);
});
test("zero weights can give nonzero RMS with no variation",()=>{
  const a=M.atlas("sigmoid")[0][10];
  near(a.rms,.5);near(a.mean,.5);near(a.sd,0);near(a.grad,0);
});
test("backward gates match central differences away from kinks",()=>{
  for(const mode of ["sigmoid","linear","tanh","gelu","relu"]){
    for(const z of [-4,-1,-.1,.3,2,6]){
      const F=x=>M.activate(x,mode)[0];
      near(M.activate(z,mode)[1],(F(z+1e-5)-F(z-1e-5))/2e-5);
    }
    for(const rows of M.atlas(mode))for(const r of rows){
      assert.equal(r.bins.reduce((a,b)=>a+b,0),M.batch*M.n);
      near((r.sd**2+r.mean**2)/(r.rms**2||1),r.rms?1:0);
    }
  }
});
test("asymmetric widths, linear compromise and gated moment gains",()=>{
  for(let m=16;m<=256;m+=16){
    const [lecun,x]=M.fan(m,1),[,,a,b]=M.fan(m,.5);
    near(lecun.h,1);near(x.g+x.h,2);
    near(a.h,1);near(a.g,m/64);near(b.g,1);near(b.h,64/m);
  }
});
test("fixed mean squared gain need not bound smallest singular value",()=>{
  for(let k=0;k<3;k++){
    let gain=0;
    for(let i=0;i<360;i++)gain+=M.axes(k,i*Math.PI/180).r**2;
    near(gain/360,1);
  }
  near(M.axes(2,Math.PI/2).r,0);
});
test("all settings and bilingual contrasts render finite diagrams",()=>{
  for(const tr of [(a,b)=>a,(a,b)=>b]){
    const labs=W.labs({tr,fmt:(x,n)=>x.toFixed(n),extension:M.views});
    for(const [key,data] of Object.entries(require("../guides/initialization.json"))){
      const {draw,options:o}=labs[key];
      assert.notEqual(...data.frames.map(([x,m])=>draw(x,o.choices[m][1],246)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step){
        const html=draw(t,k,246);
        assert.doesNotMatch(html,/NaN|undefined|Infinity/);
        if(key==="initatlas")assert.equal(html.match(/<svg/g).length,6);
      }
    }
  }
});
