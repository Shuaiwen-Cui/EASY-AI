const test = require("node:test");
const assert = require("node:assert/strict");
const { batch, cdf, functions, hist, mark, contribution } = require("../docs/javascripts/gallery.js");
const { distribution, inputBatch } = require("../docs/javascripts/models.js");
const close = (actual, expected, tol=1e-12) =>
  assert.ok(Math.abs(actual-expected) <= tol, actual + " ≠ " + expected);

test("the atlas and lesson 20 use one paired batch; a copy is safe to mutate", () => {
  const copy = inputBatch();
  copy[0] = 0;
  assert.notEqual(inputBatch()[0], 0);
  assert.equal(batch.length, 256);
  for(let j=0;j<256;j+=2) assert.equal(batch[j],-batch[j+1]);
  const short = distribution(0);
  for(const model of functions(1)) {
    const basic = short.groups.find(g => g.name === model.name);
    if (!basic) continue;
    const data = mark(model, 256);
    close(basic.mean, data.mean);
    close(basic.sd, data.sd);
    assert.equal(basic.zero, data.zero);
    assert.equal(basic.weak, data.weak);
  }
});

test("normal CDF agrees with independent erfc values and all curves match finite differences", () => {
  for (const [x,p] of [[-3.25,.0005770250423907673],[-2,.02275013194817922],
                        [0,.5],[1,.8413447460685429],[3.25,.9994229749576092]]) close(cdf(x), p);
  const h = 1e-5;
  for (const b of [-1,0,1]) for (const model of functions(b)) {
    for (let i=-60;i<=60;i++) {
      const x=i/20;
      const slope=model.slope(x);
      if (i === 0 && ["ReLU","Leaky ReLU"].includes(model.name)) {
        assert.equal(slope,null);
      } else if (i === 0 && model.name==="ReLU²") {
        assert.equal(slope,0);
        close(model.fn(h)/h,h);
      } else {
        close((model.fn(x+h)-model.fn(x-h))/(2*h),slope,1e-8);
      }
    }
  }
});

test("every sample lands in a bin at all cumulative steps, including a closed gate", () => {
  const sum = x => x.reduce((a,b)=>a+b,0);
  for(let n=1;n<=256;n++) {
    assert.equal(sum(hist(batch.slice(0,n),-3.25,3.25,52).bins),n);
    for(const model of [...functions(1),functions(0).at(-1),functions(-1).at(-1)]) {
      const info = mark(model,n);
      assert.equal(sum(info.bins),n);
      assert.ok(info.sd>=0 && info.zero<=info.tiny && info.tiny<=n);
    }
  }
  assert.throws(()=>hist([1.1],0,1,10), RangeError);
});

test("exact zeros, small activations and small slopes reproduce the independent Python counts", () => {
  const rows = functions(1).map(m => mark(m,256));
  assert.deepEqual(rows.map(s=>[s.zero,s.tiny,s.weak]),[
    [0,1,2],[0,10,8],[128,133,128],[0,59,0],[0,31,18],[0,23,16],[128,153,132],[0,23,16],
  ]);
  close(rows[6].mean,.5);
  close(mark(functions(-1).at(-1),256).mean,-rows[5].mean);
  assert.equal(mark(functions(0).at(-1),256).zero,256);
});

test("dropping the same hidden value can be negligible, consequential or undefined in relative terms", () => {
  close(contribution(1,false).ratio,1/201);
  close(contribution(1,true).ratio,.5);
  assert.deepEqual(contribution(-1,true),{units:[100,-99,-1],full:0,kept:1,ratio:null});
  close(contribution(100,true).ratio,100/101);
});
