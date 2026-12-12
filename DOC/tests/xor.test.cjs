const test = require("node:test");
const assert = require("node:assert/strict");
const {initial,infer,learn,snapshot,evaluate,corners,center,grid} = require("../docs/javascripts/xor.js");
const close=(x,y,eps=1e-10)=>assert.ok(Math.abs(x-y)<eps,`${x} differs from ${y}`);

test("the first step changes only the readout, using the old parameters for every derivative",()=>{
  const net=initial("A"), copy=JSON.stringify(net);
  const {mean,next,dz,loss,hits,batch}=learn(net,corners);
  assert.equal(JSON.stringify(net),copy);
  close(dz,0);
  close(loss,Math.log(2));
  assert.equal(hits,2);
  for (const b of batch) {
    close(b.p,.5);
    for (const u of b.g) for (const v of u.slice(0,3)) close(v,0);
  }
  for(const u of mean) close(u[3],(Math.tanh(1.5)-3*Math.tanh(.5))/8);
  close(next.units[0][3],.0601504022669);
  close(learn(next,corners).next.units[0][0],.5046151272967573);
  close(snapshot("A",4,7).loss,.63495261117645);
  close(snapshot("A",4,8).loss,.62109168440565);
  close(snapshot("A",4,60).loss,.07478034475253412);
  for(let i=0;i<=60;i++) assert.equal(snapshot("A",4,i).hits,i>=8?4:2);
});

test("each hidden, bias and output derivative agrees with a central difference off symmetry",()=>{
  const data=corners.concat([[.3,-.6,1],[.8,.45,0],[.23,.9,1]]);
  // Separate loss written directly in probabilities.
  const cost=net=>data.reduce((s,[x,y,t])=>{
    const z=net.c+net.units.reduce((v,[a,b,d,w])=>v+w*Math.tanh(x*a+y*b+d),0);
    const trueProb=1/(1+Math.exp((1-2*t)*z));
    return s-Math.log(trueProb);
  },0)/data.length;
  const h=1e-5;
  for (const key of ["A","B","AB"]) {
    const n=structuredClone(snapshot(key,8,12).net);
    n.c-=.16;n.units[0][1]+=.27;
    const {loss,mean,dz,next}=learn(n,data,.2);
    close(loss,cost(n));
    const diff=(object,k)=>{
      const v=object[k];
      object[k]=v+h;const f=cost(n);
      object[k]=v-h;const g=cost(n);
      object[k]=v;
      return (f-g)/(2*h);
    };
    close(dz,diff(n,"c"));
    close(next.c,n.c-.2*dz);
    n.units.forEach((u,j)=>u.forEach((v,i)=>{
      close(mean[j][i],diff(u,i),1e-8);
      close(next.units[j][i],v-.2*mean[j][i]);
    }));
  }
});

test("all-zero units stay silent, and an imbalanced batch can move the common bias",()=>{
  assert.deepEqual(snapshot("zero",4,500).net,initial("zero"));
  const net=initial("zero");
  const {next}=learn(net,[[1,1,1],...corners.slice(1)]);
  close(next.c,.25);
  assert.deepEqual(next.units,net.units);
  assert.throws(()=>snapshot("A",4,501));
  assert.throws(()=>snapshot("missing",4,0));
});

test("symmetry survives full-batch updates on both training sets",()=>{
  for(const size of [4,8]) for(const step of [0,1,2,8,17,30,60,123,500]) {
    const a=snapshot("A",size,step),b=snapshot("B",size,step);
    close(a.loss,b.loss);
    for(const u of a.net.units) close(u[0],u[1]);
    for(const u of b.net.units) close(u[0],-u[1]);
    close(infer(a.net,.1,.1).p,infer(a.net,-.3,.5).p);
    for(const [x,y] of grid) close(infer(a.net,x,y).p+infer(b.net,x,-y).p,1);
  }
});

test("the 100 disjoint probes reveal errors hidden by the training set",()=>{
  assert.equal(new Set(grid.map(p=>String(p))).size,100);
  for(const [x,y] of grid) {
    assert.ok(x*y!==0);
    assert.ok(!corners.concat(center).some(([a,b])=>x===a&&y===b));
  }
  for (const size of [4,8]) {
    const [a,b,both]=["A","B","AB"].map(k=>{
      const s=snapshot(k,size,500);
      assert.equal(s.hits,size);
      return s.net;
    });
    for (const n of [a,b]) assert.equal(evaluate(n).hits,size===4?80:74);
    assert.equal(evaluate(both).hits,100);
    assert.equal(grid.filter(([x,y])=>(infer(a,x,y).p>=.5)!==(infer(b,x,y).p>=.5)).length,size===4?40:52);
    close(infer(a,.25,.25).p,size===4?.987464651094:.018042,1e-6);
    close(infer(b,.25,.25).p,size===4?.004303:.006777,1e-6);
    assert.equal(infer(a,.9,-.1).p>=.5,size===4);
    const [a0,,d,v]=both.units[0];
    const F=u=>Math.tanh(d+a0*u)+Math.tanh(d-a0*u);
    for (const [x,y] of grid) close(infer(both,x,y).z,v*(F(x+y)-F(x-y)));
  }
});
