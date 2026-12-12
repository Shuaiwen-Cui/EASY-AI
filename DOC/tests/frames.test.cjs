const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../docs/javascripts/models.js");
const {frames} = model;

test("a frame link keeps the deployed site prefix and omits unrelated location state", () => {
  const address = new URL(frames.url("https://example.org/courses/zh/LLM/?q=abc#else", "attention", 3, 3));
  assert.equal(address.href, "https://example.org/courses/zh/LLM/?lab=attention&x=3&mode=3#figure-attention");
  const opts={min:0,max:3,step:1,choices:[1,2,3,4]};
  assert.deepEqual(frames.read(address.search,"attention",opts), {x:3,mode:3});
  assert.equal(frames.read(address.search,"chain",opts), null);
});

test("a malformed frame is ignored rather than changing the diagram's default", () => {
  const opts={min:-4,max:4,step:.01,choices:[1,-2,0]};
  for (const q of ["", "foo", "2e4", "1.251", "-4.1", "4.2", "NaN", "1&mode=3", "0&mode=.5", "-1&mode=-1"])
    assert.equal(frames.read("?lab=activation&x="+q,"activation",opts),null);
  assert.deepEqual(frames.read("?lab=activation&x=-1.28&mode=1","activation",opts),{x:-1.28,mode:1});
  assert.deepEqual(frames.read("?lab=activation&x=0","activation",opts),{x:0,mode:0});
});

test("every registered numbered scene and setting can be bookmarked", () => {
  const t = { tr: (_,e) => e, fmt: (v,n=3) => v.toFixed(n) };
  for (const group of ["intro","classical","neural","systems"]) {
    const registry = require("../docs/javascripts/"+group+".js");
    const scenes=(registry.neuralLabs || registry)(t,model);
    for(const [name,{options:o}] of Object.entries(scenes)) {
      for(const x of [o.min,o.max,o.initial,...(o.stops || [])]) {
        for(const mode of (o.choices || [null]).keys()) {
          const link=new URL(frames.url("https://example.org/",name,x,mode));
          assert.deepEqual(frames.read(link.search,name,o),{x,mode},name);
        }
      }
    }
  }
});
