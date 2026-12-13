const test=require("node:test"),assert=require("node:assert/strict");
const W=require("../docs/javascripts/geometry.js"),N=require("../docs/javascripts/network.js");
globalThis.DigitTrace=require("../docs/javascripts/digittrace.js");
globalThis.XorGeometry=require("../docs/javascripts/xor.js");
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+" != "+b);
test("each snapshot agrees with PyTorch predictions and dataset losses",()=>{
  assert.equal(DigitTrace.frames.length,21);
  for(const m of DigitTrace.frames){
    const all=W.digits.slice(0,208).map(r=>N.cnn(m.weights,r.x,r.y));
    m.p.forEach((p,i)=>near(p,all[128+i].p,1e-6));
    near(W.sum(all.slice(0,128).map(v=>v.loss))/128,m.train,1e-6);
    near(W.sum(all.slice(128).map(v=>v.loss))/80,m.val,1e-6);
  }
  assert.ok(DigitTrace.runs[0].every(a=>a[2]===0));
  near(DigitTrace.runs[1][12][2],.51873,.00001);
});
test("CNN gradients match finite differences at all pixels and kernel weights",()=>{
  const w=DigitTrace.frames[10].weights.slice(), x=W.digits[163].x.slice();
  const {dx,dw}=N.cnn(w,x,1),h=1e-6;
  for (const [values,g] of [[w,dw],[x,dx]])g.forEach((v,i)=>{
    const saved=values[i];
    values[i]=saved+h;const a=N.cnn(w,x,1).loss;
    values[i]=saved-h;const b=N.cnn(w,x,1).loss;
    values[i]=saved;near((a-b)/(2*h),v);
  });
});
test("query gradients, ReLU homogeneity and curvature",()=>{
  for (const flat of [0,1])for(let q=-5;q<=5;q+=.5){
    const m=N.attend(q,flat);
    near(W.sum(m.ds),0);
    near(m.dq,(N.attend(q+.00001,flat).y-N.attend(q-.00001,flat).y)/.00002);
  }
  const a=N.depth(1),b=N.depth(2);
  near(b.a[16]/a.a[16],256);near(b.b[0]/a.b[0],256);
  near(N.landscape(1,10)[1].y,-.408);
});
test("new lessons render distinct comparisons in both languages",()=>{
  const guide=require("../guides/network.json");
  for(const tr of [(a,b)=>a,(a,b)=>b]){
    const labs=W.labs({tr,fmt:(x,n)=>x.toFixed(n),extension:N.views});
    for(const [key,data] of Object.entries(guide)){
      const {draw,options:o}=labs[key];
      assert.notEqual(...data.frames.map(([x,m])=>draw(x,o.choices[m][1],246)));
      for(const [,k] of o.choices)for(let t=o.min;t<=o.max;t+=o.step)
        assert.doesNotMatch(draw(t,k,246),/NaN|undefined|Infinity/);
    }
  }
});

test("permutation invariant masks and transported probability",()=>{
  for(let i=1;i<=8;i++){
    const m=N.instance(i,0);
    near(m.best,N.instance(i,1).best);
    assert.deepEqual(m.truth.map(Boolean),m.pred.map(Boolean));
  }
  near(N.instance(4,1).best,1);near(N.instance(4,1).byID,0);
  near(N.instance(8,0).best,.25);
  for(const rho of [0,-.8,1])for(let t=0;t<=20;t++){
    const a=N.flow(t,rho);
    near(a.peak*a.sd**2,1/(2*Math.PI));
    let prob=0;
    for(let i=0;i<1000;i++){
      const r=a.sd*(i+.5)/1000;
      prob+=a.peak*Math.exp(-.5*(r/a.sd)**2)*2*Math.PI*r*a.sd/1000;
    }
    near(a.mass,prob);
  }
});
