const {test} = require("node:test");
const assert = require("node:assert/strict");
const labs = require("../docs/javascripts/classical.js");
const build = tr => labs({tr,fmt:(x,n)=>x.toFixed(n)}).b18a;
const model = build((_,en)=>en);
const close = (x,y) => assert.ok(Math.abs(x-y)<1e-12, x+" vs "+y);

test("PCA uses all four points whereas optimal color recovery uses a pair",()=>{
  for (let deg=45; deg<=135; deg++) {
    const rad = deg*Math.PI/180;
    const zs = [[2,2],[-2,-2],[-1,1],[1,-1]].map(([x,y])=>x*Math.cos(rad)+y*Math.sin(rad));
    const V = zs.reduce((s,z)=>s+z*z,0)/4;
    for (const radius of [0,1,2]) {
      const {d,variance,overlap,accuracy}=model.experiment(deg,radius);
      close(variance,V);
      close(d,zs[2]);close(-d,zs[3]);
      const [red,blue] = zs.slice(2).map(z=>[z-radius,z+radius]);
      close(overlap,Math.max(0,Math.min(red[1],blue[1])-Math.max(red[0],blue[0])));
      if (radius===0) {
        close(accuracy,deg===45 ? 0.5 : 1); continue;
      }
      // Independently integrate accuracy over disjoint pieces with constant class likelihoods.
      const boundaries = [...red,...blue,0].sort((a,b)=>a-b);
      let sign=0,optimal=0;
      for(let i=1;i<boundaries.length;i++){
        const lo=boundaries[i-1],hi=boundaries[i],mid=(lo+hi)/2;
        const mass = ([a,b])=>a<=mid && mid<=b ? (hi-lo)/(4*radius) : 0;
        sign+=mass(mid<0?blue:red);
        optimal+=Math.max(mass(red),mass(blue));
      }
      close(sign,optimal);close(optimal,accuracy);
    }
  }
});

test("both captions and the two frame readings agree, including near coincidence and touching",()=>{
  for(const tr of [(zh)=>zh,(_,en)=>en]) {
    const b=build(tr);
    for(let angle=45;angle<=135;angle++) for(const [,r] of b.options.choices) {
      const html=b.draw(angle,r);
      assert.doesNotMatch(html,/NaN|Infinity|undefined|(?:width|height)="-/);
      assert.equal(html.match(/role="img"/g).length,2);
    }
    const read=(angle,r)=>b.draw(angle,r);
    assert.match(read(45,0),/50\.0%/);
    assert.match(read(46,0),/100\.0%/);
    assert.match(read(75,1),/65\.0%.*85\.4%/s);
    assert.match(read(90,1),/50\.0%.*100\.0%/s);
    assert.match(read(135,2),/20\.0%.*85\.4%/s);
    close(b.experiment(90,1).overlap,0);
  }
});
