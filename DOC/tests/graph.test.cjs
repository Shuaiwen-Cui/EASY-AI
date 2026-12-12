const {test} = require("node:test");
const assert = require("node:assert/strict");
const {pass,rounds,pool,returns,coords,frame} = require("../docs/javascripts/graph.js");
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-10, `${x} != ${y}`);
const total=row=>row.reduce((a,b)=>a+b,0);
const start=[6,0,0,0,0,0];

test("the synchronous rule delays D until step three and preserves each component's total",()=>{
  const x=Object.freeze(start.slice());
  assert.deepEqual(pass(x,6),[2,2,0,0,0,2]);
  assert.equal(rounds(x,6,2)[3],0);
  close(rounds(x,6,3)[3],4/9);
  assert.deepEqual(rounds(x,6,2,false),[3,0,1.5,0,1.5,0]);
  for(let k=0;k<=20;k++) {
    for (const self of [true,false]) {
      const b=rounds(x,3,k,self);
      close(total(b.slice(0,3)),6);
      close(total(b.slice(3)),0);
      close(total(rounds(x,6,k,self)),6);
    }
    for (const {row,score} of pool(k,false,true)) {
      assert.deepEqual(row,[1,1,1,1,1,1]);
      assert.equal(score,6);
    }
    pool(k,true,false).forEach(x=>close(x.score,6));
  }
});

test("two independent spectral modes predict every displayed signal and energy",()=>{
  const u=[2,1,-1,-2,-1,1],v=[1,-1,1,-1,1,-1];
  const [a,b]=pool(2,true,true);
  close(a.score,76/9);close(b.score,12);
  for (let k=1;k<=50;k++) {
    const row=rounds(start,6,k);
    row.forEach((x,i)=>close(x,1+(2/3)**k*u[i]+(-1/3)**k*v[i]));
    close(pool(k,true,true)[0].score,6+12*(4/9)**k+6*(1/9)**k);
    rounds(v,6,k,false).forEach((x,i)=>close(x,(-1)**k*v[i]));
  }
});

test("enumerate all k-step walks, including a return followed by another departure",()=>{
  for(let n=3;n<=9;n++) for(let k=1;k<=10;k++) {
    const outcomes=returns(n,k);
    for(const [j,size] of [2*n,n].entries()){
      const counts=Array(2*n).fill(0);
      for (let path=0;path<2**k;path++){
        let end=0;
        for (let step=0;step<k;step++) end+=(path>>step)&1 ? 1 : -1;
        counts[((end%size)+size)%size]++;
      }
      assert.deepEqual(outcomes[j].row,counts);
      assert.equal(outcomes[j].p,counts[0]/2**k);
    }
    if (k<n) assert.equal(outcomes[0].count,outcomes[1].count);
    if (k===n) assert.equal(outcomes[1].count-outcomes[0].count,2);
  }
  assert.deepEqual(returns(3,3).map(x=>x.count),[0,2]);
  assert.deepEqual(returns(3,4).map(x=>x.count),[6,6]);
});

test("draw all stages with nonoverlapping nodes, translated counts and explicit rounding",()=>{
  for (const n of [6,8,10]) for (const split of [true,false]) {
    for (const step of n===6 ? [true,false] : [false]) {
      const points=coords(n,split,step);
      const r=n===6 ? 26 : 21;
      for(const [i,[x,y]] of points.entries()){
        assert.ok(x>=r && x<=300-r && y>=r && y<=(step?256:200)-r);
        for(const [a,b] of points.slice(0,i)) assert.ok(Math.hypot(a-x,b-y)>2*r);
      }
    }
  }
  for(const t of [x=>x,(_,y)=>y]){
    for (const [kind,lo,hi,modes,targets] of [["send",0,5,2,6],["read",0,8,3,1],["walk",1,8,3,1]]) {
      for (let m=0;m<modes;m++) for(let k=lo;k<=hi;k++) for(let i=0;i<targets;i++){
        const {html,status}=frame(kind,k,m,i,t);
        assert.doesNotMatch(html+status,/NaN|undefined|Infinity/);
        assert.equal((html.match(/role="img" aria-label="/g)||[]).length,kind==="send"?1:2);
      }
    }
    assert.match(frame("send",0,0,1,t).status,/B = 2/);
    assert.match(frame("read",2,2,1,t).html,/Σ h² = 76\/9 ≈ 8.44/);
    assert.match(frame("walk",3,0,1,t).html,/2 \/ 8 = 25%/);
  }
});

// Independently enumerate walks. Parse the text a reader can actually copy.
function signal(k,self=true) {
  const row=Array(6).fill(0);
  function go(i,left) {
    if (!left) { row[i]+=6; return; }
    if (self) go(i,left-1);
    go((i+5)%6,left-1);
    go((i+1)%6,left-1);
  }
  go(0,k);
  return row.map(x=>x/(self ? 3 : 2)**k);
}
function number(text) {
  const [a,b=1]=text.split("/").map(Number);
  return a/b;
}

test("every receiver uses exact operands before rounding the displayed mean",()=>{
  const en=(_,s)=>s;
  for (const self of [true,false]) for(let k=0;k<=5;k++){
    const row=signal(k,self),next=signal(k+1,self);
    for(let i=0;i<6;i++) {
      const {html,status,values,labels}=frame("send",k,self?0:1,i,en);
      const [,terms,d]=html.match(/\(([\d./ +]+)\) ÷ ([23])/);
      const expected=[row[(i+5)%6],...(self?[row[i]]:[]),row[(i+1)%6]];
      const xs=terms.split(" + ").map(number);
      assert.deepEqual(xs,expected);
      close(total(xs)/Number(d),next[i]);
      assert.equal(Number(values[i]),Number(next[i].toFixed(2)));
      assert.ok(labels[i].startsWith("ABCDEF"[i]+", Layer "+(k+1)+", "));
      close(number(labels[i].split(", ").at(-1).split(" ")[0]),next[i]);
      assert.ok(status.includes("Layer "+(k+1)+" · "+"ABCDEF"[i]+" = "));
    }
  }
  const D=frame("send",2,0,3,en);
  assert.match(D.html,/\(2\/3 \+ 0 \+ 2\/3\) ÷ 3/);
  assert.match(D.status,/Layer 3 · D = 4\/9 ≈ 0.44/);
  assert.equal((2*.67/3).toFixed(2),"0.45");
});

test("graph energies use exact node values and unequal degrees need a weighted total",()=>{
  for (let k=0;k<=8;k++) {
    const {html}=frame("read",k,2,1,x=>x);
    const values=Array.from(html.matchAll(/Σ h² = ([\d./]+)/g),m=>number(m[1]));
    assert.equal(values.length,2);
    close(values[0],total(signal(k).map(x=>x*x)));
    close(values[1],k ? 12 : 36);
  }
  const x=[0,6,0],from=[[0,1],[0,1,2],[1,2]];
  const y=from.map(row=>total(row.map(i=>x[i]))/row.length);
  const mass=values=>total(values.map((v,i)=>v*from[i].length));
  assert.deepEqual(y,[3,2,3]);
  assert.equal(total(y),8);
  assert.equal(mass(x),mass(y));
});

test("return table gives counts, including walks that already returned at step two",()=>{
  const t=(_,s)=>s;
  for(let mode=0;mode<3;mode++) for(let step=1;step<=8;step++) {
    const {html}=frame("walk",step,mode,1,t);
    assert.match(html,/role="table" aria-label="Walks ending back/);
    assert.ok(html.includes('role="columnheader" aria-current="step" class="gg-current">'+step+'<') ||
              html.includes('role="columnheader" aria-current="step" class="gg-hit gg-current">'+step+'<'));
    const data=Array.from(html.matchAll(/role="cell"[^>]*>(\d+)</g),x=>Number(x[1]));
    const cases=Array.from({length:8},(_,i)=>returns(mode+3,i+1));
    assert.deepEqual(data,[0,1].flatMap(j=>cases.map(c=>c[j].count)));
  }
  const [two]=returns(3,2),[four]=returns(3,4);
  assert.equal(two.count**2,4);
  assert.equal(four.count,6);
  assert.equal(four.count-two.count**2,2);
});
