const test=require("node:test");
const assert=require("node:assert/strict");
const labs=require("../docs/javascripts/algorithms.js");
const {frames}=require("../docs/javascripts/models.js");
const build=zh=>labs({tr:(a,b)=>zh?a:b,fmt:(x,n)=>x.toFixed(n)});
const {b05b,b07b,b09b,b13b,b14b,b15b,b16b}=build(false);
const {rows,neighbors,neighborMap,side}=b13b;
const d2=([x,y],[u,v])=>(x-u)**2+(y-v)**2;
function close(a,b){assert.ok(Math.abs(a-b)<1e-8,a+" != "+b)}

test("Bernoulli odds multiply only for independent calls",()=>{
  for(let n=0;n<=4;n++){
    const cat=.01*.9**n,other=.99*.1**n;
    close(b05b.bayes(n,true),cat/(cat+other));
    close(b05b.bayes(n,false),n?1/12:.01);
  }
});

test("the rotating line crosses the mean and the marker follows its measured MSE",()=>{
  let last=Infinity;
  for(let i=0;i<=240;i++){
    const {w,b,loss}=b07b.fit(i/40);
    close(3.5*w+b,43/6);
    close(loss,[2,5,5,9,11,11].reduce((v,y,j)=>v+(w*(j+1)+b-y)**2,0)/6);
    assert.ok(loss<last);
    last=loss;
  }
  close(b07b.fit(1).w,67/60);
});

test("logistic cutoffs preserve the query score and change the predicted count",()=>{
  for(let i=10;i<=90;i++){
    const p=([x,y])=>1/(1+Math.exp(-(.8*(x-5)-.6*(y-3))));
    const html=b09b.draw(i);
    assert.ok(html.includes("Predicted B "+rows.filter(v=>p(v)>=i/100).length+"/20"));
    assert.ok(html.includes("57.9% and is classified as "+(p([5.4,3])>=i/100?"B":"A")));
  }
});

test("all training points respect the hard margin and the circled pair attains it",()=>{
  rows.forEach((p,i)=>assert.ok((i<10?-1:1)*side(p)>=1-1e-10));
  close(d2(rows[0],rows[10]),4);
  close(neighbors(5.4,3).distance,.32);
  assert.equal(neighbors(5.4,3).b,1);
  assert.equal(neighbors(5.4,1).b,1);
});

test("Voronoi color and direct distance voting agree across the plane",()=>{
  const inside=([x,y],poly)=>poly.every(([a,b],i)=>{
    const [u,v]=poly[(i+1)%poly.length];
    return (u-a)*(y-b)-(v-b)*(x-a)>=-1e-9;
  });
  for(const k of [1,3]){
    const {cells,edges}=neighborMap(k);
    assert.ok(edges.length>0);
    for(let i=1;i<=3000;i++){
      const p=[(i*.17137)%10,(i*.35337)%6];
      const ranked=rows.map((r,j)=>[d2(r,p),j]).sort((a,b)=>a[0]-b[0]);
      const b=ranked.slice(0,k).filter(v=>v[1]>=10).length;
      assert.ok(cells[+(2*b>k)].some(poly=>inside(p,poly)));
    }
  }
});

test("CART cuts just the mixed branch, then bootstrap votes flip the decision",()=>{
  const {tree,route}=b14b;
  close(tree.cut,5.725);
  close(tree.children[0].cut,.835);
  assert.equal(tree.children[1].children,undefined);
  assert.deepEqual([0,1,2].map(depth=>rows.filter((p,i)=>route(tree,p,depth).at(-1).pred===+(i>=10)).length),[10,19,20]);
  const {forest,vote}=b15b;
  for(const t of forest){
    assert.equal(t.bag.length,20);
    assert.ok(new Set(t.bag).size<20);
    assert.equal(t.b,t.bag.filter(i=>i>=10).length);
  }
  assert.deepEqual([1,2,3,4,5].map(n=>vote(forest.slice(0,n),[5.4,3])),[0,0,1,2,3]);
});

test("K-means separates assignment from motion, including interpolated frames",()=>{
  const {clusterFrame,clusterRuns}=b16b;
  for(const run of clusterRuns){
    let last=Infinity;
    for(let i=0;i<=240;i++){
      const {centers,group,sse,phase}=clusterFrame(run,i/40);
      const distances=rows.map((p,j)=>d2(p,centers[group[j]]));
      close(sse,distances.reduce((a,b)=>a+b));
      assert.ok(sse<=last+1e-9);
      last=sse;
      if(phase!=="move")rows.forEach((p,j)=>close(distances[j],Math.min(...centers.map(c=>d2(p,c)))));
    }
    assert.equal(run.at(-1).phase,"done");
  }
  assert.deepEqual(clusterRuns.map(run=>run.at(-1).sse.toFixed(2)),["56.32","52.54"]);
});

test("intermediate frames render identically numbered in both languages and survive sharing",()=>{
  const zh=build(true),en=build(false);
  for(const [key,lab] of Object.entries(zh)){
    const o=lab.options;
    for(let j=0;j<=Math.round((o.max-o.min)/o.step);j++){
      const x=+(o.min+j*o.step).toFixed(3);
      for(const [m,[,choice]] of (o.choices??[["",null]]).entries()){
        const state=new URL(frames.url("https://example.org/course/",key,x,m));
        assert.deepEqual(frames.read(state.search,key,o),{x,mode:m});
        const a=lab.draw(x,choice),b=en[key].draw(x,choice);
        assert.doesNotMatch(a+b,/NaN|undefined|Infinity/);
        const shapes=s=>s.match(/<(?:polygon|line|circle|path|rect|polyline) [^>]+>/g);
        assert.deepEqual(shapes(a),shapes(b));
      }
    }
  }
});
