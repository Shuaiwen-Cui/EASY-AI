const test=require("node:test");
const assert=require("node:assert/strict");
const {canonical,matching}=require("../docs/javascripts/terms.js");
const groups=["intro","classical","neural","systems"];
const terms=groups.flatMap(group=>require("../glossary/"+group+".json").map(t=>({
  ...t,group,keys:[t.zh,t.en,...t.aliases].map(canonical),
  body:[...t.definition,...t.pitfall,...t.example].map(canonical).join(" ")
})));
const best=q=>matching(terms,q)[0]?.id;

test("all terms contain a bilingual explanation, example, misconception and deep link",()=>{
  assert.equal(new Set(terms.map(t=>t.id)).size,terms.length);
  assert.ok(terms.length>=192);
  for(const t of terms) {
    assert.ok(t.zh&&t.en);
    assert.match(t.link,/^[\w-]+\/[\w-]+\.md#[a-z0-9-]+$/);
    for(const segment of [t.definition,t.example,t.pitfall]) {
      assert.equal(segment.length,2);
      assert.match(segment[0],/[\u3400-\u9fff]/);
      assert.match(segment[1],/[a-z]/);
      for(const value of segment)assert.ok(!value.includes("<script")&&!value.includes("$"));
    }
    for(const query of [t.zh,t.en,...t.aliases]) {
      assert.ok(matching(terms,query).some(w=>w.id===t.id),query+" should include "+t.id);
    }
  }
});
test("exact names and abbreviations rank ahead of incidental substrings",()=>{
  for(const [query,id] of [
    ["召回率","recall"],["Recall","recall"],["精确率","precision"],["ＧＱＡ","gqa"],
    ["g q a","gqa"],["batch norm","batchnorm"],["LoRA","lora"],["pass@K","pass-at-k"],
    ["matrix-RANK","rank"],["KV_cache","kv-cache"],["gradient","gradient"],
    ["Simpson’s paradox","simpsons-paradox"],["Simpson's paradox","simpsons-paradox"],
  ]) assert.equal(best(query),id,query);
});
test("filter by course group and fall back to examples when there is no name match",()=>{
  assert.equal(matching(terms,"").length,terms.length);
  for (const g of groups) {
    const subset=matching(terms,"",g);
    assert.ok(subset.length>=1&&subset.every(item=>item.group===g));
  }
  assert.equal(matching(terms,"GQA","intro").length,0);
  assert.ok(matching(terms,"同星期几").some(item=>item.id==="validation-set"));
  assert.deepEqual(matching(terms,"∅unknown-query∅"),[]);
});

test("math signs, notation and new topics open the intended explanations",()=>{
  for (const [q,id] of [
    ["∑","summation"],["\\sum","summation"],["∏","product-symbol"],
    ["∇","gradient"],["∂","partial-derivative"],["偏导数","partial-derivative"],
    ["Aᵀ","transpose"],["‖x‖","vector-norm"],["E[X]","expectation"],
    ["ln","logarithm"],["LN","layernorm"],["ＬＮ","layernorm"],["exp","exponential"],["|x|","absolute-value"],["argmax","argmax"],
    ["DPO","dpo"],["CLIP","clip"],["GNN","gnn"],["BPE","bpe"],
    ["责任度","posterior-responsibility"],["对数似然","observed-log-likelihood"],
    ["似然","likelihood"],["平均处理效应","average-treatment-effect"]
  ]) assert.equal(best(q),id,q);
});
