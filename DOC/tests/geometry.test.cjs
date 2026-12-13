const test=require("node:test"),assert=require("node:assert/strict");
const W=require("../docs/javascripts/geometry.js");
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+" != "+b);
test("positive curvature and regularization paths",()=>{
  near(W.descent(1,9).y,-.6);
  near(W.descent(1,2).y,.45);
  for(const k of [0,1,2])near(W.risk(25,k).best,[.27,.34,.5][k]);
  near(W.shrink(10,0).y,0);near(W.shrink(10,.6).y,.1875);
  for(const rho of [-.6,0,.6])for(let t=0;t<=20;t++){
    const {x,y}=W.shrink(t,rho);
    near(2*(x-2+rho*(y-.5)),-t/10);
    const g=2*(y-.5+rho*(x-2));
    if(y>0)near(g,-t/10);else assert.ok(Math.abs(g)<=t/10+1e-8);
  }
  for(const a of [1,.5])for(let i=1;i<=20;i++){
    const m=W.dual(i,a);
    near(m.primal,m.objective(m.opt));near(m.slack*(m.C-m.opt),0);
  }
  near(W.complexity(10,100).eps/2,W.complexity(40,100).eps);
});
test("projected functional gradient is descent",()=>{
  for (let k=0;k<2;k++){
    const a=W.stump(12,k);
    assert.deepEqual(a.slice(0,2).map(m=>m.cut),[2,4]);
    a.forEach((m,j)=>{
      near(W.sum(m.h.map((v,i)=>v*(v-m.r[i]))),0);
      if(j)assert.ok(m.loss<a[j-1].loss);
    });
  }
});
test("matched queries under three evaluation protocols",()=>{
  assert.equal(W.digits.length,320);
  for(const t of [0,2,4,6]){
    const a=[0,1,2].map(k=>W.audit(t,k));
    if(t<=2)assert.deepEqual(a.map(v=>v.correct),t?[67,69,58]:[76,80,79]);
    assert.ok(a[0].rows.every(({nn})=>nn.id<128));
    assert.deepEqual(a[2].keep,W.audit(0,2).keep);
  }
});
test("bilingual plots have distinct comparison frames and finite geometry",()=>{
  const guide=require("../guides/geometry.json");
  for(const tr of [(a,b)=>a,(a,b)=>b]){
    for(const [key,{draw,options:o}] of Object.entries(W.labs({tr,fmt:(a,n)=>a.toFixed(n)}))){
      assert.notEqual(...guide[key].frames.map(([x,m])=>draw(x,o.choices[m][1],240)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step)
        assert.doesNotMatch(draw(t,k,240),/NaN|undefined|Infinity/);
    }
  }
});
