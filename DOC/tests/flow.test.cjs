const test = require("node:test");
const assert = require("node:assert/strict");
const {example,variance,sigma,velocity,exact,density,solve,crossing,field,numerical} =
  require("../docs/javascripts/flow.js");
const close=(x,y,t=1e-10)=>assert.ok(Math.abs(x-y)<t,x+" differs from "+y);
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const diff=(f,x,h=1e-5)=>(f(x+h)-f(x-h))/(2*h);
const times=Array.from({length:101},(_,i)=>i/100);
const correlations=[0,1,-.8];
test("the crossing fixes the least-squares target even though neither line has that velocity",()=>{
  assert.deepEqual(example(.5,2).positions,[1,1]);
  for(let i=-12;i<=12;i++)close(example(.5,i).error,16+(i-2)**2);
  for(const t of times) {
    close(diff(s=>example(s,2).positions[0],t),6);
    close(diff(s=>example(s,2).positions[1],t),-2);
  }
});
test("the marginal field is the least-squares affine fit to endpoint velocities",()=>{
  // These four deterministic points integrate moments up to degree two
  // exactly for independent standard Gaussians. No Monte Carlo tolerance.
  for(const r of correlations)for(const t of times){
    const data=[-1,1].flatMap(a=>[-1,1].map(b=>{
      const y=2+r*a+Math.sqrt(1-r*r)*b;
      return {x:(1-t)*a+t*y,v:y-a};
    }));
    close(mean(data.map(p=>p.x)),2*t);
    close(mean(data.map(p=>(p.x-2*t)**2)),variance(t,r));
    const residual=p=>p.v-velocity(t,p.x,r);
    close(mean(data.map(residual)),0);
    close(mean(data.map(p=>residual(p)*p.x)),0);
    assert.ok(variance(t,r)>.09999);
  }
  close(variance(.5,-1),0);
});
test("the analytic paths follow the field, preserve rank, and solve the continuity equation",()=>{
  for(const r of correlations)for(const t of times)for(const a of [-2,-1,0,1,2]) {
    const x=exact(t,a,r);
    close(diff(s=>exact(s,a,r),t),velocity(t,x,r),1e-7);
    close(exact(0,a,r),a);
    close(exact(1,a,r),a+2);
    assert.ok(x<exact(t,a+.1,r));
    const dp=diff(s=>density(s,x,r),t);
    const flux=diff(y=>velocity(t,y,r)*density(t,y,r),x);
    close(dp+flux,0,1e-6);
    close(density(t,x,r)*sigma(t,r),density(0,a,r));
  }
});
test("equal call count need not give equal error, and negative scales reverse order",()=>{
  for(const r of correlations) {
    close(solve(1,r).factor,r);
    for(const calls of [2,4,8,16,32]){
      const e=solve(calls,r), h=solve(calls/2,r,true);
      for(const [result,heun] of [[e,false],[h,true]]) {
        assert.equal(result.calls,calls);
        const n=calls/(heun?2:1);
        close(solve(n,r,heun,-1).points[n].x,2-result.factor);
        close(solve(n,r,heun,0).points[n].x,2);
        close(solve(n,r,heun,2).points[n].x,2+2*result.factor);
        if(r===1)close(result.factor,1);
      }
    }
  }
  close(solve(4,0).factor,.72);
  close(solve(2,0,true).factor,.9375);
  close(solve(2,-.8).factor,.1);
  close(solve(1,-.8,true).factor,-.62);
  assert.throws(()=>solve(0,0),RangeError);
});
test("every bilingual control combination has two labeled plots and finite visible coordinates",()=>{
  function check(scene) {
    assert.ok(scene.caption && scene.status);
    assert.doesNotMatch(scene.html+scene.status,/NaN|undefined|Infinity/);
    const plots=[...scene.html.matchAll(/<svg viewBox="0 0 292 (\d+)" role="img" aria-label="[^"]+">(.+?)<\/svg>/gs)];
    assert.equal(plots.length,2);
    for(const [,h,body] of plots){
      for(const [,x,y] of body.matchAll(/(?:M|L)([-\d.]+),([-\d.]+)/g))
        assert.ok(+x>=0&&+x<=292&&+y>=0&&+y<=+h,x+", "+y);
    }
  }
  for(const tr of [(c,e)=>c,(c,e)=>e]){
    for(const t of times)for(const u of [-2,0,2,4,6])check(crossing(t,u,tr));
    for(const r of correlations){
      for(const a of [-2,-1,0,1,2])for(const t of times)check(field(t,r,a,tr));
      for(const k of [1,2,4,8,16,32])check(numerical(k,r,tr));
    }
  }
});
