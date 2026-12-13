const test=require("node:test"),assert=require("node:assert/strict");
const W=require("../docs/javascripts/geometry"),C=require("../docs/javascripts/connections");
globalThis.DigitTrace=require("../docs/javascripts/digittrace");
globalThis.NetworkMath=require("../docs/javascripts/network");
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+" != "+b);
test("Huber caps influence and each location solves its problem",()=>{
  for(const k of [0,1,2]){
    const m=C.location(15,k);
    near(W.sum(m.values),(m.total(.50001)-m.total(.49999))/.00002);
    for(let i=-10;i<=50;i++)assert.ok(m.total(m.opt)<=m.total(i/10));
  }
});
test("paired evaluation preserves both models and conditions",()=>{
  for(const n of [200,2000])for(let i=0;i<=20;i++){
    const m=C.paired(W,i,n);near(m.mean,3.75-.75*i);
    assert.equal(W.sum(m.bins),n);assert.ok(m.lo<=m.hi);
  }
});
test("linked experiments render finite bilingual comparison frames",()=>{
  for(const tr of [(a,b)=>a,(a,b)=>b]){
    const labs=W.labs({tr,fmt:(x,n)=>x.toFixed(n),extension:C.views});
    for(const [key,data] of Object.entries({...require("../guides/connections.json"),...require("../guides/connectionsdl.json")})){
      const {draw,options:o}=labs[key];
      assert.notEqual(...data.frames.map(([x,m])=>draw(x,o.choices[m][1],246)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step)
        assert.doesNotMatch(draw(t,k,246),/NaN|undefined|Infinity/);
    }
  }
});
test("differentiate all six inputs and shared query scale through the entire block",()=>{
  const h=1e-5;
  for(const causal of [true,false]){
    const X=[[1,0,-1],[0,1,.5]],m=C.block(causal,X);
    for(const [i,r] of X.entries())for(const [j,v] of r.entries()){
      r[j]=v+h;const a=C.block(causal,X).loss;
      r[j]=v-h;const b=C.block(causal,X).loss;
      r[j]=v;
      near((a-b)/(2*h),m.matrices[0][i][j].g);
    }
    near((C.block(causal,X,1+h).loss-C.block(causal,X,1-h).loss)/(2*h),m.df);
    near(m.matrices[0][1][2].g,causal?0:1.82063243);
  }
});
test("interpolation, aggregation and pathwise differentiation",()=>{
  for(const m of [1,3,7]){
    const a=C.implicit(24,m);
    near(a.sum,a.w*(m+1));
    near(a.norm,Math.sqrt(m+1)*a.w);
  }
  for(let t=0;t<12;t++)near(C.scales(t,2).pred[t^1],.2);
  for(const x of [-3,3,1])for(let t=0;t<=20;t++){
    const a=C.variational(t,x),s=Math.sqrt(.2),h=1e-5;
    const loss=v=>(2*(a.mu+a.e*v)-x)**2/2;
    near((loss(s+h)-loss(s-h))/(2*h),a.ds);
  }
});
