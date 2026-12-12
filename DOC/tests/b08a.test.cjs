const test = require("node:test");
const assert = require("node:assert/strict");
const intro = require("../docs/javascripts/intro.js");
const models = require("../docs/javascripts/models.js");
const make = tr => intro({tr,fmt:(x,d)=>x.toFixed(d)},models).b08a;
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-13,a+" vs "+b);

test("independent paths preserve the mean but keep positive expected excess",()=>{
  const lab=make((_,en)=>en);
  for (const [mode,eta] of [[1,.5],[3,1]]) {
    const {layers,gaps,means} = lab.trace(mode);
    for (let k=0;k<=6;k++){
      assert.equal(layers[k].length,2**k);
      close(means[k],2);
      const expected=eta/(2*(2-eta))*(1-(1-eta)**(2*k));
      close(gaps[k],expected);
      for (const {w} of layers[k]) {
        assert.equal(w===2,k===0);
        if (eta===1 && k>0) assert.ok(w===1 || w===3);
      }
    }
  }
  assert.deepEqual(lab.trace(1).layers[2].map(s=>s.w),[1.25,2.25,1.75,2.75]);
  close(lab.trace(1).gaps[2],.15625);
  close(lab.trace(1).gaps[6],.1666259765625);
});

test("paired sampling cancels a different amount than a joint update",()=>{
  const lab=make(cn=>cn);
  assert.ok(lab.trace(0).gaps.every(g=>g===0));
  const {layers,path,gaps,means}=lab.trace(2);
  assert.deepEqual(path,lab.trace(1).path);
  assert.deepEqual(layers[2].map(s=>s.w),[2.25,1.75]);
  for(let k=0;k<=6;k++) {
    close(means[k],2);
    assert.equal(layers[k].length,2**Math.ceil(k/2));
    if(k%2===0)close(gaps[k],(1-16**(-k/2))/30);
    else close(gaps[k],.25*gaps[k-1]+.125);
  }
});

test("label cards and variance plots share the same path in both languages",()=>{
  for(const tr of [(cn)=>cn,(_,en)=>en]) {
    const lab=make(tr);
    for(const [,m] of lab.options.choices)for(let k=0;k<=6;k++)for(const w of [236,305,600,960]) {
      const html=lab.draw(k,m,w);
      assert.doesNotMatch(html,/NaN|Infinity|undefined|width="-|height="-/);
      assert.match(html, new RegExp(lab.trace(m).gaps[k].toFixed(5)));
      assert.ok(lab.trace(m).layers[k].some(s=>s.w===lab.trace(m).path[k]));
    }
  }
});
