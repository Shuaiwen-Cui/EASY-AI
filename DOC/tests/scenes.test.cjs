const test = require("node:test");
const assert = require("node:assert/strict");
const {encode, decode} = require("../docs/javascripts/scenes.js");
const cases = require("./scene_cases.json");

const url = "https://example.org/manual/zh/TOPICS/example/?book=2#old-heading";

test("all authored cases round-trip without changing the deployment path or unrelated settings",()=>{
  for (const [key,values] of Object.entries(cases)) {
    const adapter={read:()=>values,valid:arr=>arr.every((n,i)=>values[i]===n)};
    const href=encode(url,key,adapter);
    const out=new URL(href);
    assert.equal(out.pathname,new URL(url).pathname);
    assert.equal(out.searchParams.get("book"),"2");
    assert.equal(out.hash,"#figure-"+key);
    assert.deepEqual(decode(href,key,adapter),values);
    assert.equal(decode(href,key+"-other",adapter),null);
    assert.equal(decode(href.split("#")[0],key,adapter),null);
    assert.equal(decode(href.replace("#","&scene=1#"),key,adapter),null);
  }
});

test("the state format is a short integer tuple for one explicitly selected figure",()=>{
  const adapter = {read:()=>[1,0], valid:([n,i])=>n>=-2 && n<=3 && [0,1].includes(i)};
  const restore = s=>decode(url.split("#")[0]+"&scene=demo-4."+s+"#figure-demo-4","demo-4",adapter);
  for (const bad of ["","0","1.0.0","1.-0","1.01",".0","1.","-3.1","2.2","+1.0","1e0.0","000.0","false.1",
                     "NaN.0","1 .0","10.0","2.-1","100000001.0","%2B1.1","%3Ctest%3E.0","1".repeat(240)+".1"]) {
    assert.equal(restore(bad),null,bad);
  }
  assert.deepEqual(restore("-2.1"),[-2,1]);
  assert.deepEqual(restore("3.0"),[3,0]);
  for (const bad of [[],[1.2],["2"],[undefined],[Infinity],[-100000001],Array(17).fill(1)]) {
    assert.equal(encode(url,"demo-4",{read:()=>bad,valid:()=>true}),null);
  }
  const other=encode(url.replace("book=2","book=2&lab=activation&x=3&mode=1"),"demo-4",adapter);
  assert.equal(other,"https://example.org/manual/zh/TOPICS/example/?book=2&scene=demo-4.1.0#figure-demo-4");
});


test("every standalone diagram has a paired prediction changing one parameter",()=>{
  const fs = require("node:fs");
  const path = require("node:path");
  const folder = path.join(__dirname, "../guides/scenes");
  const seen = new Set();
  for(const file of fs.readdirSync(folder).filter(f=>f.endsWith(".json"))) {
    const items=require(path.join(folder,file));
    for(const [key,item] of Object.entries(items)) {
      assert.ok(cases[key] && !seen.has(key),key);
      seen.add(key);
      assert.equal(item.frames.length,2);
      const [[a],[b]]=item.frames;
      assert.equal(a.filter((n,i)=>n!==b[i]).length,1,key);
      for(const [state,...labels] of item.frames) {
        assert.equal(labels.length,4);
        assert.ok([...item.insight,...item.question,...labels].every(s=>s.trim()),key);
        assert.equal(state.length,cases[key].length,key);
        const adapter={read:()=>cases[key],valid:()=>true};
        const href=encode(url,key,{...adapter,read:()=>state});
        assert.deepEqual(decode(href,key,adapter),state,key);
      }
    }
  }
  assert.deepEqual([...seen].sort(),Object.keys(cases).sort());
});
