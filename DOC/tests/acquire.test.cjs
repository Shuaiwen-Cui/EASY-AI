const {test}=require("node:test");
const assert=require("node:assert/strict");
const {paths,pools,trace,snapshot,bits,risks,rank,evaluate,searchView,riskView,auditView}=require("../docs/javascripts/acquire.js");
const cuts=[0,1,2,3,4,5,6,7],levels=cuts.slice(1);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-11);
test("a tested bit eliminates exactly the incompatible cuts; only forced lights are inferred",()=>{
  for(const k of cuts)for(const first of cuts){
    const history=trace(k,first);
    assert.equal(history.at(-1).lo,k);
    assert.equal(history.at(-1).hi,k);
    assert.equal(history.length,new Set(history.map(x=>x.query)).size);
    for(const time of cuts){
      const view=snapshot(k,first,time);
      const consistent=cuts.filter(b=>view.tried.every(i=>(i>k)===(i>b)));
      assert.equal(view.lo,consistent[0]);assert.equal(view.hi,consistent.at(-1));
      assert.equal(view.count,consistent.length);
      for(const i of levels){
        const possible=new Set(consistent.map(b=>i>b?"on":"off"));
        assert.equal(view.states[i-1],possible.size===1?[...possible][0]:"unknown");
      }
    }
  }
  assert.deepEqual(cuts.map(k=>trace(k,4).length),Array(8).fill(3));
  assert.deepEqual(cuts.map(k=>trace(k,0).length),[1,2,3,4,5,6,7,7]);
  assert.deepEqual(trace(5,4).map(x=>x.query),[4,6,5]);
});
test("independently count classification mistakes in each possible world after grouping by answer",()=>{
  for(const [index,weights] of paths.entries()){
    const costs=levels.map(j=>{
      const r=risks(j,weights);
      const errors=levels.map(i=>{
        let count=0;
        for (const k of cuts) {
          const peers=cuts.filter(b=>(b<j)===(k<j));
          const guessed=peers.filter(b=>i>b).length*2>=peers.length;
          if(guessed!==(i>k))count+=weights[i-1];
        }
        return count;
      });
      assert.deepEqual(r.after,errors);
      assert.equal(r.post,errors.reduce((a,b)=>a+b));
      assert.equal(r.prior,index?34:16);
      assert.equal(r.denom,index?128:56);
      assert.ok(r.gain>=0);
      return r.post;
    });
    assert.deepEqual(rank(weights).losses,costs);
    assert.deepEqual(rank(weights).optimal,[[3,4,5],[6],[2]][index]);
  }
  assert.equal(bits(4),1);near(bits(6),0.8112781244591328);
  assert.deepEqual(rank(paths[1]).losses,[30,28,26,26,17,10,21]);
});
test("equal ticket averaging recovers the population rate under support, with distinct variances",()=>{
  for(const k of cuts)for(const [i,p] of pools.slice(0,3).entries()){
    const r=evaluate(p,k);
    assert.equal(r.tickets.length,14);
    near(r.truth,Math.abs(k-4)/7);
    near(r.adjusted,r.truth);
    if(k===6){
      near(r.raw,[2/7,3/7,9/14][i]);
      near(r.variance,[10/49,64/245,23/490][i]);
    }
  }
  const a=evaluate(pools[3],5),b=evaluate(pools[3],6);
  assert.deepEqual(a.tickets,b.tickets);
  assert.notEqual(a.truth,b.truth);
  assert.deepEqual(a.missing,[1,2,3,6,7]);
});
test("each control combination has a bilingual numerical explanation",()=>{
  function check(scene){
    assert.ok(scene.caption&&scene.status);
    assert.doesNotMatch(scene.html+scene.caption+scene.status,/NaN|undefined|Infinity/);
    assert.match(scene.html,/aq-stats/);
    for(const m of scene.html.matchAll(/height:([0-9.]+)%/g))assert.ok(+m[1]<=100);
  }
  for(const t of [(z,e)=>z,(z,e)=>e]){
    for(const n of cuts)for(const j of levels)for(const b of cuts)check(searchView(n,j,b,t));
    for(const j of levels)for(const mode of paths.keys())check(riskView(j,mode,t));
    for(let i=1;i<=14;i++)for(const mode of pools.keys())for(const k of [0,1])check(auditView(i,mode,k,t));
  }
});
