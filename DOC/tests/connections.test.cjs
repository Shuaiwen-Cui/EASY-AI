const test=require("node:test"),assert=require("node:assert/strict");
const W=require("../docs/javascripts/geometry"),C=require("../docs/javascripts/connections");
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
    for(const [key,data] of Object.entries(require("../guides/connections.json"))){
      const {draw,options:o}=labs[key];
      assert.notEqual(...data.frames.map(([x,m])=>draw(x,o.choices[m][1],246)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step)
        assert.doesNotMatch(draw(t,k,246),/NaN|undefined|Infinity/);
    }
  }
});
