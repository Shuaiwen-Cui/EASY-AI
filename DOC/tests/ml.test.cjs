const test = require("node:test");
const assert = require("node:assert/strict");
const {frames} = require("../docs/javascripts/models.js");
const guides = require("../guides/ml.json");
const factory = require("../docs/javascripts/ml.js");
const make = lang => factory({
  tr:(zh,en)=>lang==="zh"?zh:en,
  fmt:(n,p=3)=>n.toFixed(p)
});
const labs=make("en");
const plain=(key,x,mode=0)=>labs[key].draw(x,mode).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();

for(const lang of ["zh","en"]){
  test(lang+" · every ML figure is finite, seekable and agrees with bookmark state",()=>{
    const all=make(lang);
    assert.deepEqual(Object.keys(guides).sort(),Object.keys(all).sort());
    for(const [key,{options:o,draw}] of Object.entries(all)){
      const paired=guides[key].frames.map(([x,mode])=>{
        const u=new URL(frames.url("https://example.org/",key,x,mode));
        assert.deepEqual(frames.read(u.search,key,o),{x,mode});
        return draw(x,o.choices?.[mode][1] ?? null);
      });
      assert.notEqual(...paired,key);
      for(let x=o.min;x<=o.max;x+=o.step){
        for(const [,mode] of o.choices??[["",null]]){
          assert.doesNotMatch(draw(x,mode),/NaN|undefined|Infinity/,key);
        }
      }
    }
  });
}
test("sampling probabilities include ties and clustered copies stay together",()=>{
  const tails = [50,25,31.25,14.45,3.84,.35];
  tails.forEach((tail,x)=>assert.ok(plain("sampling",x).endsWith(tail.toFixed(2)+"%")));
  for(let r=1;r<=8;r++){
    const text=plain("pairedboot",r);
    assert.ok(text.includes("Resample rows SE "+(1/Math.sqrt(r)).toFixed(3)));
    assert.ok(text.includes("Resample drivers SE 1.000"));
    assert.ok(text.includes("[-1.00, 3.00]"));
  }
  assert.match(plain("pairedboot",8),/\[0.25, 1.75\]/);
});
test("same residual magnitudes give opposite responses to a curve",()=>{
  for(let i=0;i<=4;i++){
    const t=i/4;
    for(let data=0;data<2;data++){
      const text=plain("residuals",i,data);
      assert.ok(text.includes("MSE "+(data===0?2*(1-t)**2:2+2*t*t).toFixed(3)));
      if(i===0)assert.match(text,/MAE 1.333 MSE 2.000/);
    }
  }
});
test("complete separation and penalized objective",()=>{
  const loss=[];
  for(let w=0;w<=8;w++){
    const text=plain("logodds",w);
    const paired=/Cross-entropy ([\d.]+) With penalty ([\d.]+)/.exec(text);
    assert.equal(+paired[1],+(-Math.log(1/(1+Math.exp(-w)))).toFixed(5));
    loss.push(+paired[2]);
    assert.ok(text.endsWith(w?"2 / 2":"1 / 2"));
  }
  assert.equal(loss.indexOf(Math.min(...loss)),2);
});
test("ridge coefficients satisfy both normal equations up to display rounding",()=>{
  [.50,.25,.10,.05,.02,.01,0].forEach((d,x)=>{
    const ws=[...plain("ridgepath",x).matchAll(/w[₁₂] ([+\d.-]+)/g)].map(m=>+m[1]);
    assert.equal(ws.length,4);
    for(const k of [0,1]){
      const [a,b]=ws.slice(k*2),penalty=k*.01;
      assert.ok(Math.abs((1+penalty)*a+b-2)<.011);
      assert.ok(Math.abs(a+(1+d*d+penalty)*b-2-.1*d)<.012);
    }
    if(!d)assert.deepEqual(ws.slice(0,2),[1,1]);
  });
});
test("the held-out group never chooses its own winner",()=>{
  [4,4,7].forEach((score,i)=>{
    const text=plain("nesting",i+1);
    assert.ok(text.includes("Select on teal rows "+(i===2?"A":"B")));
    assert.ok(text.endsWith("Held-out MAE · "+score));
  });
});
test("dendrograms obey inclusive cuts, neighborhood graph respects reachability",()=>{
  for(let x=0;x<=9;x++){
    const single=x<2?"A / B / C / D":x<3?"AB / C / D":x<4?"ABC / D":"ABCD";
    const complete=x<2?"A / B / C / D":x<4?"AB / C / D":x<9?"AB / CD":"ABCD";
    const text=plain("linkage",x);
    assert.ok(text.includes("Single "+single+" 2"),text);
    assert.ok(text.includes("Complete "+complete+" 2"),text);
  }
  ["Disconnected","8.00","6.83","2.00","2.00","2.00"].forEach((v,i)=>{
    assert.ok(plain("geodesic",i).endsWith(" · "+v));
  });
});
test("reweighting the same raw trips recovers every displayed case",()=>{
  for(let x=0;x<=20;x++){
    const losses=[[5,9],[3,7],[3,7],[1,5]];
    const mae=losses.reduce((s,[a,b])=>s+x*a+(20-x)*b,0)/80;
    const text=plain("dispatch",x);
    assert.ok(text.includes("New MAE "+mae.toFixed(2)));
    assert.ok(text.includes(mae===6?"Tie":mae<6?"New wins":"Old wins"));
  }
});

test("kernel expansion agrees with explicit lifts at each height",()=>{
  for(let step=0;step<=6;step++){
    const t=step/4;
    const score=[[-1,-1],[1,-1],[-1,1],[1,1]].reduce((acc,[a,b])=>
      acc+a*b*(a+b+t*t*a*b)/4,0);
    const view=plain("kernellift",step);
    assert.ok(view.includes("Layer separation "+(2*t).toFixed(2)));
    assert.ok(view.includes("f(1, 1) "+score.toFixed(4)));
  }
});

test("BH includes an earlier miss when a later rank qualifies",()=>{
  assert.match(plain("multitest",5),/#2 · 0\.011 > 0\.010 In #3 · 0\.014 &lt; 0\.015 In/);
  assert.match(plain("multitest",6),/#2 · 0\.011 &lt; 0\.012 In/);
  for(const [level,raw,bon,bh] of [[1,1,0,0],[5,5,1,3],[10,6,1,5]]){
    const counts=[...plain("multitest",level).matchAll(/(\d+) \/ 10/g)].map(m=>+m[1]);
    assert.deepEqual(counts,[raw,bon,bh]);
  }
});

test("synchronous propagation freezes guesses and abstains on conflict",()=>{
  const ends=[[0,0,9],[2,0,7],[4,0,5],[6,1,3],[8,2,1],[8,2,1]];
  ends.forEach(([count,bad,left],r)=>{
    assert.ok(plain("pseudolabel",r,0).endsWith("Pseudo-labels "+count+" Wrong "+bad+" · Unresolved "+left));
    assert.ok(plain("pseudolabel",r,1).endsWith("Wrong 0 · Unresolved "+Math.max(8-4*r,0)));
  });
});

test("diagnosis separates label flips, representation loss and boundary shifts",()=>{
  const counts=(step,mode)=>[...plain("modelclinic",step,mode).matchAll(/(\d+) \/ 11 · (\d+) \/ 22/g)]
    .map(m=>[+m[1],+m[2]]);
  assert.match(plain("modelclinic",0,1),/x &lt; −1\.5 or x > 3\.5/);
  assert.match(plain("modelclinic",3,0),/\|x\| > 1\.5/);
  assert.deepEqual(counts(0,0),[[3,6],[0,0],[0,0],[0,0]]);
  assert.deepEqual(counts(1,0),[[4,10],[1,0],[1,0],[0,2]]);
  assert.deepEqual(counts(0,1),[[2,4],[0,0],[2,4],[0,0]]);
  assert.deepEqual(counts(3,0),[[3,8],[0,2],[1,4],[0,2]]);
});

test("reading diary · the held-out outcome cannot affect the training baseline",()=>{
  for(let y=9;y<=16;y++){
    const view=plain("diarysplit",y);
    assert.match(view,/training mean 6\.00/);
    assert.ok(view.includes("leaked mean "+((30+y)/6).toFixed(2)));
    assert.ok(view.endsWith("absolute error "+(y-6)));
  }
});

test("reading diary · slope and cost agree with the completed square",()=>{
  for(let k=0;k<=8;k++){
    const d=k/4-1;
    const view=plain("diaryslope",k);
    assert.ok(view.includes("MSE "+(11*d*d+.8).toFixed(4)));
    assert.ok(view.includes("Slope "+(d>0?"+":"")+(22*d).toFixed(1)));
  }
  assert.match(plain("diaryslope",2),/step right$/);
  assert.match(plain("diaryslope",6),/step left$/);
});

test("reading diary · thresholding reuses the same probabilities and includes ties",()=>{
  const expected=["11.9% x=1 y=0","26.9% x=2 y=0","50.0% x=3 y=0","73.1% x=4 y=1","88.1% x=5 y=1"];
  // Values sit above the bars in a final paint pass, preserving the text at crossings.
  const compare=view=>{
    const labels=view.match(/x=\d y=\d/g);
    const p=view.match(/\d+\.\d%/g);
    assert.deepEqual(labels.map((label,i)=>p[i]+" "+label),expected);
  };
  for(let x=1;x<=5;x++){
    const view=plain("diaryscore",x);
    compare(view);
    assert.ok(view.endsWith("Log loss "+Math.log1p(Math.exp(-Math.abs(x-3))).toFixed(3)));
  }
  const pairs=[[3,0],[2,0],[1,0],[1,0],[1,0],[0,0],[0,0],[0,1],[0,2]];
  pairs.forEach(([fp,fn],j)=>{
    const view=plain("diarycut",j+1);
    compare(view);
    assert.ok(view.includes("False positives "+fp+" False negatives "+fn));
    assert.ok(view.endsWith((5-fp-fn)+" / 5"));
  });
});

test("reading diary · a single bad label changes both the first and last voter",()=>{
  assert.match(plain("diaryvotes",0),/k = 1 0 → 0 k = 3 0 0 0 → 0 k = 5 0 0 0 1 1 → 0/);
  assert.match(plain("diaryvotes",1),/k = 1 1 → 1 k = 3 1 0 0 → 0 k = 5 1 0 0 1 1 → 1/);
});

test("reading diary · projection errors agree with the centered scatter matrix",()=>{
  let minimum=Infinity,best;
  for(let i=0;i<=18;i++){
    const a=i*Math.PI/36;
    const expected=10*Math.sin(a)**2+44*Math.cos(a)**2-20*Math.sin(2*a);
    const view=plain("diaryaxis",i);
    assert.ok(view.includes("Total squared error "+expected.toFixed(3)),view);
    if(expected<minimum){minimum=expected;best=i;}
  }
  assert.equal(best*5,65);
});
