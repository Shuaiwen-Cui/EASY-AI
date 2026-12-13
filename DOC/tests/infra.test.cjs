const test = require("node:test");
const assert = require("node:assert/strict");
const {frames} = require("../docs/javascripts/models.js");
const guides = require("../guides/infra.json");
const factory = require("../docs/javascripts/infra.js");
const build = lang => factory({
  tr:(cn,en)=>lang==="zh"?cn:en,
  fmt:(n,p=3)=>n.toFixed(p)
});
const labs = build("en");
const draw = (name,x) => labs[name].draw(x);
const plain = (name,x) => draw(name,x).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();

for(const lang of ["en","zh"]){
  test(lang+" infra labs render each valid frame and round-trip presets",()=>{
    const all = build(lang);
    assert.deepEqual(Object.keys(all).sort(),Object.keys(guides).sort());
    for(const [name,{options:o,draw}] of Object.entries(all)){
      const views=guides[name].frames.map(([x,mode])=>{
        const u=new URL(frames.url("https://example.org/",name,x,mode));
        assert.deepEqual(frames.read(u.search,name,o),{x,mode});
        return draw(x);
      });
      assert.notEqual(...views,name);
      for(let x=o.min;x<=o.max;x+=o.step){
        const html=draw(x);
        assert.doesNotMatch(html,/NaN|undefined|Infinity/,name);
        for(const [,start,width] of html.matchAll(/left:([\d.-]+)%;width:([\d.-]+)%/g)){
          assert.ok(+start>=0 && +width>=0 && +start + +width<=100.00001,name);
        }
      }
    }
  });
}

test("profile speedup, Roofline bounds and the critical point",()=>{
  assert.match(plain("profile",4),/70.0 ms.*1.43×/);
  for (let b=1;b<=64;b++){
    const ceiling=8*b/Math.max(4+b/10,b/5);
    assert.ok(plain("roofline",b).endsWith(ceiling.toFixed(2)+" TFLOP/s"));
  }
  assert.match(plain("roofline",40),/Knee/);
});
test("prefetch timeline matches the closed-form pipeline duration",()=>{
  for(let x=1;x<=10;x++){
    const t=x+5+3*Math.max(x,5);
    assert.ok(plain("prefetch",x).endsWith(t+" ms"));
  }
});
test("every ring round preserves the expected partial sums, then distributes them",()=>{
  for(let t=0;t<=6;t++){
    const grid=[...draw("collective",t).matchAll(/<b class="if-chip \w+">(\d+)<\/b>/g)].map(m=>+m[1]);
    assert.equal(grid.length,16);
    for(let i=0;i<4;i++) for(let j=0;j<4;j++){
      const distance=(i-j+4)%4;
      const reduced=distance<=t;
      const gathered=t>=4+distance;
      const expected=gathered?10:reduced?
        Array.from({length:distance+1},(_,k)=>(j+k)%4+1).reduce((a,b)=>a+b,0):i+1;
      assert.equal(grid[i*4+j],expected,"step "+t+" rank "+i+" block "+j);
    }
  }
});
test("memory includes gathers, pipeline bubbles are excluded from useful work",()=>{
  [20,11,9.5,8.5].forEach((n,i)=>assert.ok(plain("sharding",i).endsWith(n+" GB")));
  for(let m=1;m<=8;m++){
    assert.ok(plain("pipelinepp",m).endsWith((100*m/(m+3)).toFixed(1)+"%"));
    assert.equal((draw("pipelinepp",m).match(/style="left:/g)||[]).length,m*4);
  }
});
test("recovery optimum and KV page conservation",()=>{
  const costs=[];
  for(let j=1;j<=12;j++)costs.push(+plain("recovery",j).match(/([\d.]+)%$/)[1]);
  assert.equal(Math.min(...costs),10);
  assert.equal(costs.indexOf(10),3);
  [1,2,4,8].forEach((b,i)=>{
    const html=draw("paging",i);
    const free=(html.match(/<i>·<\/i>/g)||[]).length;
    const slack=(html.match(/<i>×<\/i>/g)||[]).length;
    assert.equal(14+free+slack,24);
    assert.equal(free%b,0);
    assert.equal(html.includes("D admitted"),i<3);
  });
});
test("prompt chunks and service objectives reflect both requests",()=>{
  [1,2,4,8].forEach((k,i)=>{
    assert.ok(plain("prefilling",i).includes("first token "+(7+16/k)+" ms"));
    assert.ok(plain("prefilling",i).includes("longest gap "+(k+2)+" ms"));
  });
  assert.match(plain("goodput",1),/P99 80 ms.*Goodput 9.9 req\/s/);
  assert.match(plain("goodput",2),/P99 180 ms.*Goodput 8.4 req\/s/);
});
