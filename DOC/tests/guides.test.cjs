const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const model = require("../docs/javascripts/models.js");

const guides = {};
for (const filename of fs.readdirSync(path.join(__dirname, "../guides")).filter(f=>f.endsWith(".json"))) {
  const packet = require("../guides/"+filename);
  for(const [name, example] of Object.entries(packet)) {
    assert.ok(!(name in guides), name+" appears twice");
    guides[name] = example;
  }
}
const numbers = s => s.match(/\d+(?:\.\d+)?/g) || [];
test("both languages show the same numbers and change one control per pair", () => {
  for (const [name, {frames,question,insight}] of Object.entries(guides)) {
    assert.equal(frames.length,2,name);
    const [left,right] = frames;
    assert.notEqual(left[0]===right[0],left[1]===right[1],name);
    for(const [zh,en] of [question,insight,...frames.flatMap(f=>[f.slice(2,4),f.slice(4)])]) {
      assert.ok(zh.trim() && en.trim(),name);
      assert.deepEqual(numbers(zh),numbers(en),name+" · "+zh+" / "+en);
    }
  }
});
test("every numbered comparison draws two different, bookmarkable frames", () => {
  for(const tr of [(zh)=>zh,(_,en)=>en]) {
    const tools={tr, fmt:(v,d=3)=>v.toFixed(d)};
    const visited = new Set();
    for(const group of ["intro","classical","neural","systems","algorithms"]) {
      const registry = require("../docs/javascripts/"+group+".js");
      const entries = (registry.neuralLabs || registry)(tools,model);
      for(const [name,{draw,options:o}] of Object.entries(entries)) {
        visited.add(name);
        assert.ok(guides[name], name);
        const views = guides[name].frames.map(([x,mode])=>{
          const url = new URL(model.frames.url("https://example.org/course/",name,x,mode));
          assert.deepEqual(model.frames.read(url.search,name,o),{x,mode},name);
          const view = draw(x,o.choices?.[mode][1] ?? null,260,false);
          assert.doesNotMatch(view,/\bNaN\b|>undefined</,name);
          return view;
        });
        assert.notEqual(views[0],views[1],name);
      }
    }
    assert.deepEqual([...visited].sort(),Object.keys(guides).filter(n=>/^b\d/.test(n)).sort());
  }
});
test("a lower threshold trades two misses for two false picks at the same accuracy",()=>{
  const {frames}=guides.classification;
  const [a,b]=frames.map(([x])=>model.classification(x));
  assert.equal(a.accuracy,b.accuracy);
  assert.deepEqual([a.fn,b.fp,a.cost,b.cost],[2,2,20,2]);
});
test("attention and SiLU presets reverse signs, projection presets preserve the cosine",()=>{
  const changes=guides.activation.frames.map(([x])=>model.activations[3][2](x)*-2);
  assert.ok(changes[0]>0&&changes[1]<0);
  const [a,b]=guides.attention.frames.map(([,mode])=>model.attention(mode<2,mode%2?-9:9));
  assert.deepEqual(a.weights,b.weights);
  assert.ok(a.output>0&&b.output<0);
  const [u,v]=guides.projection.frames.map(([x,m])=>model.projection(x,m?1:3));
  assert.equal(u.cos,v.cos);
  assert.equal(u.x,3*v.x);
});
