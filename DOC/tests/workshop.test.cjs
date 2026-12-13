const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("../docs/javascripts/workshop.js");
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+" != "+b);
test("Fit the imputer in each fold, rank neighbors stably and beat the median", () => {
  const folds=[0,1,2].map(i=>W.fold(i,1));
  assert.deepEqual(folds.map(f=>f.center),[4,4.5,5]);
  assert.deepEqual(folds.map(f=>f.rows.map(r=>r.pred)),[[10,22,21],[22,10,25],[6,25,19]]);
  for(const [k,total] of [[0,52],[1,27],[3,42],[5,50]])
    near([0,1,2].reduce((s,i)=>s+W.fold(i,k).mae*3,0),total);
});
test("Every optimization step matches backprop through two independent ReLUs", () => {
  for(const augment of [false,true]) {
    const rows=augment ? W.train.concat(W.train.map(([x,b,y])=>[x,-b,y])) : W.train;
    let net=[[1,0,1],[-1,0,-1]];
    const frames=W.run(augment);
    for(const frame of frames) {
      const logit=(x,b)=>net.reduce((z,[a,c,v])=>z+v*Math.max(0,a*x+c*b),0);
      const loss=group=>group.reduce((sum,[x,b,y])=>sum+Math.log1p(Math.exp((1-2*y)*logit(x,b))),0)/group.length;
      near(loss(W.train),frame.train);
      near(loss(W.valid),frame.valid);
      net=net.map(([a,c,v])=>{
        const next=[a,c,v];
        for(const [x,b,y] of rows) {
          const h=a*x+c*b;
          if(h<=0) continue;
          const d=.4*(1/(1+Math.exp(-logit(x,b)))-y)/rows.length;
          next[0]-=d*x*v; next[1]-=d*b*v; next[2]-=d*h;
        }
        return next;
      });
    }
    assert.equal(frames[40].hits,augment?4:0);
    assert.equal(frames[40].valid.toFixed(4),augment?"0.0906":"1.7555");
  }
});
test("DBSCAN includes the center and propagates only through cores",()=>{
  const z=W.cluster(1,4);
  assert.equal(z.core.filter(Boolean).length,10);
  assert.equal(z.near[8].length,3);
  assert.equal(z.noise,1);
  assert.equal(W.cluster(.9,4).noise,19);
  assert.equal(W.cluster(3,4).count,2);
  assert.equal(W.cluster(3,4).labels[18],0);
  assert.equal(W.cluster(3,3).count,1);
});
test("Each kernel covers the same spatial patch and adds one shared bias",()=>{
  assert.deepEqual([0,1,2,3].map(i=>W.convolve(i,1).out),[2,2,5,5]);
  assert.deepEqual([0,1,2,3].map(i=>W.convolve(i,-1).out),[6,10,7,9]);
});
test("Each bilingual workshop can draw and bookmark both presets",()=>{
  const {frames}=require("../docs/javascripts/models.js");
  const guide=require("../guides/workshop.json");
  for(const tr of [(a,b)=>a,(a,b)=>b]) {
    for(const [key,{draw,options:o}] of Object.entries(W.labs({tr,fmt:(a,n)=>a.toFixed(n)}))) {
      const views=guide[key].frames.map(([x,mode])=>{
        const url=new URL(frames.url("https://example.org/",key,x,mode));
        assert.deepEqual(frames.read(url.search,key,o),{x,mode});
        return draw(x,o.choices[mode][1],240);
      });
      assert.notEqual(...views);
      for(const w of [240,650]) for(const [,m] of o.choices)
        for(let i=0; i<=Math.round((o.max-o.min)/o.step);i++)
          assert.doesNotMatch(draw(o.min+i*o.step,m,w),/NaN|undefined|Infinity/);
    }
  }
});

test("position bias changes access to a block but cannot resolve sub-block positions",()=>{
  for(let i=0;i<16;i++){
    const block=2*Math.floor(i/8)+Math.floor((i%4)/2);
    const m=W.mix(i,5), equal=W.mix(i,1);
    assert.equal(m.values.indexOf(1),block);
    assert.equal(m.g,.25);
    assert.equal(m.l,block===0 ? .625 : .125);
    assert.deepEqual(m.out,block===0?[1.25,.75]:[.25,-.125]);
    assert.deepEqual(equal.out,[.25+Number(block===0),0]);
    assert.deepEqual(W.mix(i^1,5).out,m.out);
    assert.deepEqual(W.mix(i^4,5).out,m.out);
  }
});
test("one pooled map supports a perfect box with a wrong mask",()=>{
  for(let i=0;i<16;i++){
    const point=W.readout(i,"point-coarse");
    const corner=W.readout(i,"corner-coarse");
    assert.deepEqual(point.pooled,corner.pooled);
    assert.deepEqual(point.mask,corner.mask);
    assert.deepEqual([point.boxIoU,point.maskIoU,point.accuracy],[.25,.25,13/16]);
    assert.deepEqual([corner.boxIoU,corner.maskIoU,corner.accuracy],[1,.75,15/16]);
    near(point.dice,2/5);
    near(corner.dice,6/7);
    assert.equal(corner.truth[i^5],false);
    for(const shape of ["point","corner"]){
      const fused=W.readout(i,shape+"-fine");
      assert.deepEqual(fused.truth,fused.mask);
      assert.deepEqual([fused.boxIoU,fused.maskIoU,fused.accuracy],[1,1,1]);
    }
  }
  const empty=W.readout(0,"blank-coarse");
  assert.equal(empty.dice,null);
  assert.deepEqual([empty.present,empty.boxIoU,empty.maskIoU,empty.accuracy],[false,null,null,1]);
});

test("Convolution gradients match independent central differences for every running sum",()=>{
  const offsets=[0,1,3,4], h=1e-5;
  for(const mode of ["single","all"]) for(let n=0;n<=4;n++) {
    const {g,dx,dk}=W.convgrad(n,mode);
    const x=W.planes[0].slice(), k=[-1,1,-1,1];
    const loss=()=>offsets.slice(0,n).reduce((sum,b,i)=>
      sum+g[i]*offsets.reduce((s,d,j)=>s+x[b+d]*k[j],0),0);
    for(const [values,grads] of [[x,dx],[k,dk]]) values.forEach((v,i)=>{
      values[i]=v+h; const plus=loss();
      values[i]=v-h; const minus=loss();
      values[i]=v;
      near((plus-minus)/(2*h),grads[i]);
    });
  }
  assert.deepEqual(W.convgrad(4,"all").dx,[-1,0,1,-2,0,2,-1,0,1]);
  assert.deepEqual(W.convgrad(4,"all").dk,[9,17,15,26]);
});
test("Fusion holds the noise fixed and counts small-object hits independently of IoU",()=>{
  for(const [p,miss,extra,hits] of [[0,19,12,0],[50,8,3,1],[75,5,4,3],[100,7,12,3]]) {
    const m=W.multiscale(p,.65);
    assert.deepEqual(m.fine,W.multiscale(0,.65).fine);
    assert.deepEqual([m.missed,m.extra,m.hits],[miss,extra,hits]);
    near(m.iou,(52-miss)/(52+extra));
  }
  const clean=W.multiscale(100,0);
  assert.equal(clean.iou,1);
  near(clean.coarse[5*12+9],2/9);
  assert.equal(W.multiscale(0,0).hits,0);
});
