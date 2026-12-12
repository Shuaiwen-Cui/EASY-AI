const {test} = require("node:test");
const assert = require("node:assert/strict");
const labs = require("../docs/javascripts/classical.js");
const build = tr => labs({tr,fmt:(n,d)=>n.toFixed(d)}).b11a;
const {experiment} = build((_,en)=>en);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+" vs "+b);

// Cross-checked with roc_auc_score and average_precision_score in scikit-learn 1.6.1.
test("pair scores match ROC trapezoids, including a mixed tie",()=>{
  const values=[[5/8,.7],[6/8,7/12],[5/8,.5],[4.5/8,5/12]];
  for(let mode=0;mode<4;mode++){
    let f0=0,r0=0,area=0,ap=0;
    for(let k=1;k<=6;k++){
      const {now,photos,rest,pairs,accrued,auc,ap:total}=experiment(k,mode);
      const yes=photos.filter(p=>p.selected);
      const tp=yes.filter(p=>p.cat).length;
      const f=(yes.length-tp)/4, r=tp/2;
      area+=(f-f0)*(r+r0)/2;
      ap+=(r-r0)*tp/yes.length;
      const wins=pairs.flatMap(row=>row.filter((_,i)=>rest[i].selected)).reduce((a,b)=>a+b,0);
      close(area,wins/8);
      close(ap,accrued);
      close(auc,values[mode][0]);
      close(total,values[mode][1]);
      close(now.hit,tp);close(now.count,yes.length);
      f0=f;r0=r;
    }
    close(area,values[mode][0]);close(ap,values[mode][1]);
  }
});

test("a whole score group enters together even when display order could break the tie",()=>{
  const after=experiment(2,3);
  assert.equal(after.now.added.length,2);
  close(after.now.precision,1/3);
  close(after.now.piece,1/6);
  close(experiment(3,3).now.piece,0);
  assert.equal(experiment(3,3).now.added.length,0);
  close(experiment(1,1).accrued,0);
  close(experiment(1,0).accrued,.5);
});

test("all 48 bilingual panels agree with the running totals and guide endpoints",()=>{
  for(const tr of [(cn)=>cn,(_,en)=>en]) {
    const lab=build(tr);
    for(const [,mode] of lab.options.choices) for(let k=1;k<=6;k++){
      const html=lab.draw(k,mode);
      assert.equal(html.match(/role="img"/g).length,2);
      assert.doesNotMatch(html,/NaN|Infinity|undefined|(?:width|height)="-/);
      assert.ok(html.includes("<b>"+experiment(k,mode).accrued.toFixed(4)+"</b>"));
      if(mode===3 && k>=2)assert.ok(html.includes("½"));
    }
    assert.ok(lab.draw(6,0).includes("0.6250"));
    assert.ok(lab.draw(6,1).includes("0.7500"));
  }
});
