const test = require("node:test");
const assert = require("node:assert/strict");
const makeLabs = require("../docs/javascripts/principles.js");
const {frames} = require("../docs/javascripts/models.js");
const guides = require("../guides/principles.json");

function labsFor(lang) {
  return makeLabs({tr:(zh,en) => lang === "zh" ? zh : en, fmt:(x,n=3) => x.toFixed(n)});
}
for (const lang of ["en","zh"]) {
  const labs = labsFor(lang);
  test(lang + " · all principle frames are reachable and finite", () => {
    assert.deepEqual(Object.keys(labs).sort(), Object.keys(guides).sort());
    for (const [key,{options:o,draw}] of Object.entries(labs)) {
      const paired = guides[key].frames.map(([x,mode]) => {
        const u = new URL(frames.url("https://example.org/course/",key,x,mode));
        assert.deepEqual(frames.read(u.search,key,o),{x,mode},key);
        return draw(x,o.choices?.[mode][1] ?? null);
      });
      assert.notEqual(...paired,key);
      for(let x=o.min;x<=o.max;x+=o.step){
        for(const [,choice] of o.choices || [["",null]]){
          const html=draw(x,choice);
          assert.doesNotMatch(html,/NaN|Infinity|undefined|\[object Object\]/,key);
          assert.match(html,/class="pr-note"/,key);
          for (const [,v] of html.matchAll(/(?:height|width):([\d.-]+)%/g))
            assert.ok(+v>=0 && +v<=100,key);
        }
      }
    }
  });
}
const labs=labsFor("en");
function footer(key,x,choice=null) {
  return labs[key].draw(x,choice).match(/class="pr-note">([^<]+)/)[1];
}
test("rule filtering, minimizing opponent and chance nodes",()=>{
  [6,3,2,1].forEach((n,x)=>assert.equal(footer("constraints",x),"Remaining · "+n+" / 6"));
  for(let x=0;x<=6;x++)
    assert.equal(footer("game",x),"Minimax → "+(x<=4?"left":"right")+" · Uniform → right");
});
test("MLE and posterior prediction, base rates and explaining away",()=>{
  const four=labs.likelihood.draw(4);
  assert.match(four,/MLE<\/span><strong>1.000/);
  assert.match(four,/MAP<\/span><strong>0.833/);
  assert.equal(footer("likelihood",4),"Next head · 0.750");
  assert.equal(footer("shift",1),"PPV = 8 / 107 = 7.5%");
  assert.equal(footer("shift",10),"PPV = 80 / 170 = 47.1%");
  assert.equal(footer("evidence",5),"P(R | W) = 0.2 / 0.60 = 0.333");
});
test("same net wins, exact probability from a separate binomial recursion",()=>{
  for(let t=0;t<=14;t++){
    let pmf=[1];
    for(let i=0;i<2*t+6;i++){
      const prior=pmf;
      pmf=Array.from({length:i+2},(_,k)=>((prior[k]||0)+(prior[k-1]||0))/2);
    }
    const p=pmf.reduce((s,m,k)=>s+(Math.abs(2*k-(2*t+6))>=6?m:0),0);
    assert.ok(footer("compare",t).endsWith(p.toFixed(5)));
  }
});
test("column reliance and a frozen representation can be misleading",()=>{
  [0,2,0,2,0].forEach((n,x)=>assert.ok(footer("reliance",x).endsWith(n+"/4")));
  for (const [t,a,b] of [[0,4,2],[5,3,3],[10,2,4]]) {
    const html=labs.transfer.draw(t);
    assert.ok(html.includes("Old task x</span><strong>"+a+"/4"));
    assert.ok(html.includes("New task y</span><strong>"+b+"/4"));
  }
});
test("mask removes a term from the denominator, GAN best responses reverse",()=>{
  for(let x=0;x<=3;x++){
    assert.equal(footer("routing",x,1),"Weighted sum = 3.000");
    for(const [mode,prefix,last] of [[0,6,10],[2,14,12]])
      assert.ok(footer("routing",x,mode).endsWith(((prefix+last*2**x)/(2+2**x)).toFixed(3)));
  }
  for(const [q,best] of [[0,"A"],[5,"tie"],[10,"B"]])
    assert.ok(footer("adversary",q).endsWith(best));
});
