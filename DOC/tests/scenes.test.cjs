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
