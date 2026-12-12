const {test} = require("node:test");
const assert = require("node:assert/strict");
const {step, scenarios} = require("../docs/javascripts/intro.js")({tr: a => a}, {}).b09a;
const close = (a, b, tol=1e-9) => assert.ok(Math.abs(a-b) < tol, `${a} vs ${b}`);
const sum = vs => vs.reduce((a,b) => a+b,0);

test("normalized labels give centered logit gradients and stable loss under translation", () => {
  for (const [z,y] of scenarios) {
    const {g, before, after} = step(z,y,1);
    close(sum(g), 0);
    const ce = x => -sum(y.map((v,i) => v*Math.log(Math.exp(x[i])/sum(x.map(Math.exp)))));
    close(ce(z), before.loss);
    const h = 1e-5;
    g.forEach((gi,i)=>{
      const change = d => ce(z.map((x,j)=> i===j ? x+d : x));
      close(gi, (change(h)-change(-h))/(2*h));
    });
    for (const d of [-1000,1000]) {
      const moved = step(z.map(v=>v+d),y,1);
      close(moved.before.loss,before.loss);
      close(moved.after.loss,after.loss);
      moved.g.forEach((v,i)=>close(v,g[i]));
    }
  }
});

test("C loses score but gains probability only in the coupled comparison", () => {
  const [z,y] = scenarios[1], {before,after,next}=step(z,y,1);
  assert.ok(next[2] < z[2] && after.p[2] > before.p[2]);
  close(after.p[2],0.0972647,1e-7);
  assert.ok(step([z[0],z[1],next[2]],y,0).before.p[2] < before.p[2]);
});

test("soft labels show a finite optimum along the fixed direction, one-hot labels keep improving", ()=>{
  for (const [j, [z,y,low,high]] of scenarios.entries()) {
    const curve = Array.from({length:81},(_,i)=>step(z,y,i/10).after.loss);
    assert.ok(curve.every(v=>v>low && v<high));
    if (j===2) {
      assert.equal(curve.indexOf(Math.min(...curve)),37);
      assert.ok(curve[80]>curve[0]);
    } else assert.ok(curve.slice(1).every((v,i)=>v<curve[i]));
    for (const eta of [0,1,3.7,8]) {
      const {g,after:{p}}=step(z,y,eta);
      const mean=sum(g.map((v,i)=>v*p[i]));
      const variance=sum(g.map((v,i)=>p[i]*(v-mean)**2));
      const h=0.001, L=t=>step(z,y,t).after.loss;
      close((L(eta+h)+L(eta-h)-2*L(eta))/(h*h),variance,2e-7);
    }
  }
});
