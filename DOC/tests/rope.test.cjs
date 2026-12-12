const {test}=require("node:test");
const assert=require("node:assert/strict");
const {dots,rotate,gaps,rates,phase,pair,series,best,turnView,bandView}=require("../docs/javascripts/rope.js");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,a+" vs. "+b);
const pi=Math.PI;
test("RoPE: moving both vectors preserves the score, moving just one may change it",()=>{
  for(let n=-13;n<=13;n++)for(const g of gaps)for(const a of [0,1]) {
    const {dot,m,diff}=phase(n,g,a);
    close(m,n+g);
    close(dot,Math.cos(a*pi/2-g*pi/4));
    close(diff,a*pi/2-g*pi/4);
  }
  close(phase(0,2,0).dot,0);
  close(phase(0,2,1).dot,1);
  const q=[.7,-1.7],k=[-2,.25];
  for(const w of [0.01,1,pi/2]) for(let m=2;m<=60;m++){
    close(dots(rotate(q,m*w),rotate(k,(m-2)*w)),dots(q,rotate(k,-2*w)));
  }
});
test("RoPE: two bands can alias and need not decay monotonically",()=>{
  const a=series("bands",0), b=series("bands",1);
  assert.deepEqual(best(a),[4,8,12,16]);
  assert.deepEqual(best(b),[16]);
  close(b[4],.5);close(b[8],0);close(b[16],1);
  assert.deepEqual(rates.bands[2],[1,Math.pow(10000,-2/4)]);
  for(const [i,s] of series("bands",2).entries())
    close(s,(Math.cos(i)+Math.cos(.01*i))/2);
});
test("RoPE: stretching a 0–8 range into 0–32 can shift the closest match",()=>{
  const [a,b,c]=[0,1,2].map(m=>series("extend",m));
  assert.deepEqual(best(a),[16,32]);
  assert.deepEqual(best(b),[1]);
  assert.deepEqual(best(c),[4]);
  close(b[1],0.9595321295917418);
  close(c[4],(1+Math.cos(pi/8))/2);
  for(let i=0;i<=8;i++)close(b[4*i],a[i]);
});
test("RoPE: every control combination yields two labelled figures and finite coordinates",()=>{
  function check({html,caption,status}){
    assert.equal((html.match(/role="img" aria-label="/g)||[]).length,2);
    assert.ok(caption.length&&status.length);
    assert.doesNotMatch(html+caption+status,/NaN|Infinity|undefined/);
  }
  for(const t of [(a,b)=>a,(a,b)=>b]){
    for(let n=0;n<=8;n++)for(const i of gaps.keys())for(const k of [0,1])check(turnView(n,i,k,t));
    for(const name of ["bands","extend"])for(const m of [0,1,2]){
      const scores=series(name,m);
      for(const g of scores.keys()){
        close(scores[g],pair(g,rates[name][m]).score);
        check(bandView(g,name,m,t));
      }
    }
  }
});
