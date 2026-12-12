const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {match,concept}=require("../docs/javascripts/finder.js");
const base=path.join(__dirname,"..");
const jsonDir=name=>fs.readdirSync(path.join(base,name))
  .filter(x=>x.endsWith(".json")).map(x=>require(path.join(base,name,x)));
const terms=jsonDir("glossary").flat().map(t=>({id:t.id,link:t.link,names:[t.zh,t.en,...t.aliases]}));
const guides=Object.assign({},...jsonDir("guides"),...jsonDir("guides/scenes"));
const labels=Object.assign({},...jsonDir("finder"));
const figures=Object.entries(labels).map(([key,label])=>({
  label,key,question:guides[key].question,chapter:["",""],stage:key.includes("-")?1:0,
  number:key.match(/^b(\d\d)/)?.[1]||""
}));
test("both titles of each comparison can find it",()=>{
  assert.deepEqual(Object.keys(labels).sort(),Object.keys(guides).sort());
  for(const f of figures)for(const title of f.label.slice(0,2)) {
    const results=match(figures,title);
    assert.equal(results[0]?.key,f.key,title);
  }
});
test("common abbreviations do not match fragments of other English words",()=>{
  assert.ok(match(figures," RAG ").every(r=>r.key.startsWith("rag-")));
  assert.equal(match(figures,"rag").length,2);
  assert.ok(!match(figures,"KL").some(r=>r.key.startsWith("series-")));
  assert.equal(match(figures,"ＫＶ　Ｃａｃｈｅ")[0].key.startsWith("kvcache-"),true);
  assert.equal(match(figures,"梯度下降",0)[0].key,"descent");
  assert.deepEqual(match(figures,"第 06 讲").map(f=>f.key),["b06","b06a"]);
  assert.equal(match(figures,"lesson 6",1).length,0);
  assert.equal(match(figures,"<input oninput=bad>").length,0);
});
test("exact terminology and mixed-language searches preserve the relevant distinctions",()=>{
  for(const [word,id] of [["ln","logarithm"],["LN","layernorm"],["φ","density"],["Φ","cdf"],
      ["Φ (x)","cdf"],["φ (x)","density"],["ｌｎ","logarithm"],["Dropout","dropout"],["损失函数","loss"],["Attention","attention"],["ＫＶ Ｃａｃｈｅ","kv-cache"]]){
    assert.equal(concept(terms,word)?.id,id,word);
  }
  assert.ok(match(figures,"梯度 gradient").length);
  assert.equal(concept(terms," "),null);
});

test("lesson numbers, the indicator symbol and activation aliases stay searchable",()=>{
  for (const q of ["1","１"]) {
    assert.equal(concept(terms,q),null);
    assert.deepEqual(match(figures,q).map(f=>f.key),["b01","b01a"]);
  }
  const indicator=concept(terms,"𝟙");
  assert.equal(indicator.id,"indicator");
  assert.ok(match(figures,"𝟙",-1,indicator).every(f=>f.number!=="01"));
  for(const alias of ["Leaky ReLU","LeakyReLU","Swish","ReLU²","ReLU2","SwiGLU"])
    assert.ok(match(figures,alias).some(f=>f.key==="gallery-flow"),alias);
});

test("a pasted question resolves to the right figure, including the longest English prompts",()=>{
  for(const item of figures)for(const text of item.question){
    assert.ok(text.length<=320);
    assert.equal(match(figures,text)[0]?.key,item.key,text);
  }
});
