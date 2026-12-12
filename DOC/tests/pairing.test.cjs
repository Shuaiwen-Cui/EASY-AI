const test = require("node:test");
const assert = require("node:assert/strict");
const {pairing,draw} = require("../docs/javascripts/intro.js")(
  { tr: (_,en)=>en, fmt:(x,n=3)=>x.toFixed(n) }, {}
).b02a;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);

test("a full-table loss shrinks as every individual prediction gets worse",()=>{
  let prior = null;
  for (let p=0;p<=100;p++) {
    const a=p/100, results=pairing(p,0);
    const variance=26/3;
    close(results.paired,a*a*variance);
    close(results.crossed,(1+(1-a)**2)*variance);
    if (prior) {
      assert.ok(results.paired>prior.paired);
      assert.ok(results.crossed<prior.crossed);
    }
    prior=results;
  }
  const start=pairing(0,0);
  assert.deepEqual(start.cells,[[0,4,49],[4,0,25],[49,25,0]]);
  assert.deepEqual(pairing(50,0).predictions,[2.5,3.5,6]);
  assert.deepEqual(prior.predictions,[4,4,4]);
});

test("permuting labels preserves every row total but changes the pairing",()=>{
  for (let step=0;step<=100;step+=5) {
    const x=pairing(step,0), y=pairing(step,1);
    x.cells.forEach(([a,b,c],i)=>assert.deepEqual(y.cells[i],[b,c,a]));
    close(x.crossed,y.crossed);
    close(y.paired-x.paired,26*(1-step/100));
    const single=pairing(step,2);
    assert.equal(single.n,1);
    close(single.crossed,single.paired);
    for (let mode=0;mode<3;mode++) {
      const svg=draw(step,mode,255);
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
      assert.match(svg,mode===2?/1 \/ 1/:/3 \/ 9/);
    }
  }
});

test("random batches retain just one copy of a fixed observation",()=>{
  for(const fixed of [1,3,8]){
    const partners=[2,4,9];
    const rebatched=partners.flatMap(a=>partners.map(b=>(fixed+a+b)/3));
    close(rebatched.reduce((a,b)=>a+b)/9,(fixed+2*5)/3);
  }
});

test("rotating the labels leaves the entire dashed path at the same pixel coordinates",()=>{
  const path=mode=>draw(25,mode,265).match(/<polyline stroke-dasharray="5 4" points="([^"]+)"/)[1];
  const numbers=mode=>path(mode).split(/[ ,]+/).map(Number);
  const first=numbers(0), second=numbers(1);
  first.forEach((v,i)=>close(v,second[i]));
});
