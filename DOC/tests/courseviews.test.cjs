const test=require("node:test"),assert=require("node:assert/strict");
const W=require("../docs/javascripts/geometry"),C=require("../docs/javascripts/courseviews");
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+" != "+b);
test("mask changes the normalization and direct logit gradients",()=>{
  for(const first of [0,2])for(let t=0;t<5;t++){
    const m=C.mask(t,first),p=m.p[t];
    const loss=x=>t<first?0:Math.log1p((1-p)/p*Math.exp(-x))/m.n;
    near(m.terms[t],loss(0));
    near(m.grad,(loss(.00001)-loss(-.00001))/.00002);
  }
  near(C.mask(1,2).loss,-Math.log(.8*.6*.9)/3);
});
test("margin gradient includes both beta factors",()=>{
  for(const k of [1,.25])for(let t=0;t<=4;t++){
    const {loss,d,grad}=C.preference(t,k);
    const L=x=>-Math.log(1/(1+Math.exp(-k*x)));
    near(loss,L(d));near(grad,(L(d+.00001)-L(d-.00001))/.00002);
  }
});
test("variance of the mean matches full covariance",()=>{
  for(let n=1;n<=16;n++)for(const r of [0,.5,1]){
    let v=0;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)v+=i===j?1:r;
    const m=C.sensor(n,r);
    near(v/n/n,m.r);near(m.variance,1/(1+m.effective));
  }
});
test("both controllers share a history and differ after observing the shift",()=>{
  const a=C.roll(2,0),b=C.roll(2,1);
  assert.deepEqual(a.actual,[0,0,3,5,7,8,8]);
  assert.deepEqual(b.actual,[0,0,3,5,6,6,6]);
  assert.deepEqual(a.pending,[0,-1,-1,0]);
  assert.deepEqual(b.pending,[-1,-1,0,0]);
  for(let t=0;t<=6;t++)for(const k of [0,1]){
    const m=C.roll(t,k);
    assert.deepEqual(m.forecast,(t<2?m.nominal:m.actual).slice(t));
  }
});
test("transfer cannot start before readiness or previous finish",()=>{
  for(const a of [.8,.2])for(let t=0;t<4;t++){
    let end=0;
    const m=C.buckets(t,a);
    for(const b of m.bars){
      assert.equal(b.start,Math.max(b.ready,end));end=b.end;
    }
    near(end,m.b+8*a/m.b+3.2+Math.max(0,m.b-a-.4*m.b)*(8/m.b-1));
  }
});
test("checkpoint peak equals largest live set",()=>{
  for(const n of [16,32])for(let i=0;i<5;i++){
    const m=C.checkpoint(i,n),live=new Set();
    for(let j=0;j<n;j+=m.d)live.add(j);
    let peak=0,total=0;
    for(let j=n-m.d;j>=0;j-=m.d){
      for(let l=1;l<m.d;l++){live.add(j+l);total++}
      peak=Math.max(peak,live.size);
      for(let l=0;l<m.d;l++)live.delete(j+l);
    }
    assert.equal(peak,m.peak);assert.equal(total,m.replay);
  }
});
test("linked experiments render finite bilingual comparison frames",()=>{
  for(const tr of [(a,b)=>a,(a,b)=>b]){
    const labs=W.labs({tr,fmt:(x,n)=>x.toFixed(n),extension:C.views});
    for(const [key,data] of Object.entries(require("../guides/courselinks.json"))){
      const {draw,options:o}=labs[key];
      assert.notEqual(...data.frames.map(([x,m])=>draw(x,o.choices[m][1],246)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step)
        assert.doesNotMatch(draw(t,k,246),/NaN|undefined|Infinity/);
    }
  }
});
