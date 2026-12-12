const test = require("node:test");
const assert = require("node:assert/strict");
const {rows,leaf,split,step,frame}=require("../docs/javascripts/boost.js");
function close(x,y,tol=1e-9){assert.ok(Math.abs(x-y)<tol,x+" vs "+y);}
test("six logistic scores balance while curvatures add up to 0.98",()=>{
  const data=rows();
  close(leaf(data).G,0);
  close(leaf(data).H,.98);
  close(split(3).left.H,.56);
  close(split(5).right.w,-10);
  close(split(5).left.w,.9/.89);
});
test("a split compares the two optimized leaves with an optimized parent",()=>{
  for(const data of [rows(),rows().slice(1),rows(true)]) {
    for(const residual of [true,false]) for(const lam of [0,1]) for(let k=1;k<data.length;k++) {
      const {left,right,parent,gain}=split(k,data,lam,residual,.25);
      function cost(xs,w) {
        return xs.reduce((s,{g,h})=>s+g*w+(residual?1:h)*w*w/2,lam*w*w/2+.25);
      }
      close(gain,cost(data,parent.w)-cost(data.slice(0,k),left.w)-cost(data.slice(k),right.w));
      for(const s of [-.01,.01]) assert.ok(cost(data,parent.w)<cost(data,parent.w+s));
    }
  }
});
test("residual and curvature criteria switch rank and regularization changes it back",()=>{
  for(const [lam,residual,k,v] of [[0,true,3,.653333],[0,false,5,4.955056],[1,false,3,1.318346]]) {
    const scores=[1,2,3,4,5].map(j=>split(j,rows(),lam,residual).gain);
    assert.equal(1+scores.indexOf(Math.max(...scores)),k);
    close(scores[k-1],v,1e-6);
    assert.ok([1,2,3,4,5].every(j=>split(j,rows(),lam,residual,v+.1).gain<0));
  }
  for(let k=1;k<6;k++) close(split(k,rows(true)).gain,4*split(k,rows(true),0,true).gain);
});
test("Newton's quadratic matches value, slope and curvature locally but can predict negative loss",()=>{
  for(const p of [.6,.8,.95]){
    const a=step(p,0);
    close(a.base,a.pred);
    const loss=z=>-Math.log(1/(1+Math.exp(-z)))-Math.log(1/(1+Math.exp(z)));
    const d=.0001,x=a.z;
    close((loss(x+d)-loss(x-d))/(2*d),a.G,1e-7);
    close((loss(x+d)+loss(x-d)-2*loss(x))/(d*d),a.H,1e-6);
    close(step(p,a.opt).actual,2*Math.log(2));
    close(step(p,a.opt).p,.5);
    close(step(p,1).actual,loss(a.z+a.w));
  }
  assert.ok(step(.95,1).pred<0);
  assert.ok(step(.95,1).actual>step(.95,0).base);
  close(step(.95,.3).actual,1.3889,5e-5);
});
test("all selectable frames are finite and bilingual",()=>{
  for(const kind of ["rows","gain","step"]) for(const lang of [0,1]) {
    for(let i=kind==="step"?0:1;i<=(kind==="step"?20:5);i++) for(let m=0;m<(kind==="rows"?2:3);m++){
      const {html,status}=frame(kind,i,m,(...s)=>s[lang]);
      assert.doesNotMatch(html+status,/NaN|Infinity|undefined/);
      assert.ok(status.length>10);
    }
  }
});
