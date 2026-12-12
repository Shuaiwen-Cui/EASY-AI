"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const classical=require("../docs/javascripts/classical.js");
const en=classical({tr:(_,e)=>e,fmt:(x,n=3)=>x.toFixed(n)}).b12a;
const scores=Array.from({length:16},(_,i)=>4-((i^10).toString(2).match(/1/g)||[]).length);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+" vs "+b);
function check(m,mode,counts){
  const n=counts.reduce((s,x)=>s+x);
  const {masses,expected}=en.experiment(m,mode);
  counts.forEach((v,i)=>near(masses[i],v/n));
  near(expected,counts.reduce((s,x,i)=>s+x*i,0)/n/4);
}
test("validation selection with replacement agrees with an exact integer recurrence",()=>{
  let counts=[1n,0n,0n,0n,0n];
  for(let m=1;m<=16;m++){
    const next=counts.map(()=>0n);
    for (const v of scores) for(const [i,c] of counts.entries()) next[Math.max(i,v)]+=c;
    counts=next;
    check(m,0,counts.map(Number));
    check(m,1,[1,4,6,4,1]);
  }
  assert.equal(en.experiment(2,0).masses[3],104/256);
  assert.equal(en.experiment(16,0).expected.toFixed(4),"0.9104");
});
test("selection without replacement matches all nonempty subsets of sixteen cards",()=>{
  const sums=Array.from({length:17},()=>Array(5).fill(0));
  for(let mask=1;mask<2**16;mask++){
    const group=scores.filter((_,i)=>mask & (1<<i));
    sums[group.length][Math.max(...group)]++;
  }
  for(let m=1;m<=16;m++) check(m,2,sums[m]);
});
test("validation replay extends one card at a time and a fresh key averages two hits",()=>{
  for(const mode of [0,1,2]) {
    const end=en.experiment(16,mode);
    assert.equal(end.cards[0],"0110");
    if(mode!==1) assert.equal(end.hits.indexOf(4),8);
    if(mode===2) assert.equal(new Set(end.cards).size,16);
    if(mode===1) assert.equal(new Set(end.cards).size,1);
    for(let m=1;m<=16;m++){
      const {hits,cards}=en.experiment(m,mode);
      assert.deepEqual(cards,end.cards.slice(0,m));
      assert.deepEqual(hits,cards.map(c=>scores[parseInt(c,2)]));
      const winner=cards[hits.indexOf(Math.max(...hits))];
      let sum=0;
      for(let i=0;i<16;i++) [...i.toString(2).padStart(4,"0")].forEach((v,j)=>sum+=+(winner[j]===v));
      assert.equal(sum,32);
    }
  }
});
test("exact saturation and small probabilities are labelled without rounding to zero",()=>{
  assert.match(en.draw(16,0),/64\.39%/);
  assert.match(en.draw(16,0),/91\.04%/);
  assert.match(en.draw(16,0),/&lt;0\.1%/);
  assert.match(en.draw(16,1),/6\.25%/);
  assert.match(en.draw(16,2),/100%/);
});
