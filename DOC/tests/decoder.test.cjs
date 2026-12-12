const test = require("node:test");
const assert = require("node:assert/strict");
const {forward, train, batch, softmax} = require("../docs/javascripts/decoder.js");
const close = (a,b,e=1e-11) => assert.ok(Math.abs(a-b)<e, a+" ≠ "+b);

test("One head includes both visible positions in the denominator", () => {
  const r = forward(0,3,false);
  assert.deepEqual(r.X, [[1,0],[0,1],[2,0]]);
  r.attention.forEach((p,i) => close(p, [.75,.25,0][i]));
  close(r.c,.75);
  close(r.p[3],Math.exp(.75)/(3/Math.E+Math.exp(.75)+Math.exp(-.75)));
  close(r.loss,.5564404607728837);
  close(r.grad,-.41599689583789895);
  close(r.dKappa,r.grad/4);
  close(softmax([2001,2000,-Infinity])[0],1/(1+Math.exp(-1)));
});

test("A changed suffix cannot affect causal probabilities, but changes the loss", () => {
  for (const s of [0,1]) for (const w of [-2,0,.2,1,3]) {
    const a = forward(s,3,false,w);
    const b = forward(s,4,false,w);
    assert.deepEqual(a.p,b.p);
    assert.deepEqual(a.hidden,b.hidden);
    close(a.loss-b.loss,-2*w*a.c);
    close(a.grad-b.grad,-2*a.c);
    const unmasked = forward(s,3,true,w);
    close(unmasked.c, s===0? 9/7 : 3/7);
    close(forward(s,4,true,w).c, s===0? -3/7 : -9/7);
  }
});

test("Backpropagation through the readout and attention matches independent differences", () => {
  const e=1e-5;
  for (const s of [0,1]) for (const t of [3,4]) for (const peek of [true,false])
    for (const w of [-3,0,1.4]) for (const k of [-1,0,1,3]) {
      const pass = (dw,dk) => forward(s,t,peek,w+dw,k+dk);
      close(pass(0,0).grad,(pass(e,0).loss-pass(-e,0).loss)/(2*e),1e-8);
      close(pass(0,0).dKappa,(pass(0,e).loss-pass(0,-e).loss)/(2*e),1e-8);
    }
});

test("Each single-sentence step reduces its own loss, with an exception hurting the other ending", () => {
  for (let s=0; s<2; s++) for (let t=3; t<5; t++) for (const peek of [true,false]) {
    let w = 1;
    for(let i=0; i<5; i++) {
      const r = forward(s,t,peek,w);
      w -= r.grad;
      assert.ok(forward(s,t,peek,w).loss<r.loss);
    }
  }
  const updated = 1-forward(0,3,false).grad;
  assert.ok(forward(0,4,false,updated).loss>forward(0,4,false).loss);
});

test("The two true batch losses equal the four-examples-per-subject mixture", () => {
  for (const exceptions of [0,1,2]) for(const peek of [true,false]) for(const w of [-1,0,1,3]) {
    const typical = forward(0,3,peek,w);
    const unusual = forward(0,4,peek,w);
    const b = batch(exceptions,peek,w);
    for (const key of ["loss","grad"]) {
      close(b[key],typical[key]*(1-exceptions/4)+unusual[key]*exceptions/4);
    }
    if (peek) assert.ok(b.grad<0);
  }
});

test("Removing the leaked token reuses exactly the same parameters", () => {
  for(const exceptions of [0,1,2]) {
    const rows=train(exceptions);
    assert.equal(rows.length,41);
    close(rows[0].clean,rows[0].replay);
    rows.forEach((d,i) => {
      close(d.replay,batch(exceptions,false,d.peekW).loss);
      for (const key of ["clean","leak","replay"]) assert.ok(d[key]>=0 && d[key]<[1,2,4][exceptions]);
      if (!i) return;
      assert.ok(d.clean<=rows[i-1].clean+1e-13);
      assert.ok(d.leak<rows[i-1].leak);
      if(exceptions>0) assert.ok(d.replay>rows[i-1].replay);
      else assert.ok(d.replay<rows[i-1].replay);
    });
  }
  const d=train(1)[40];
  close(d.clean,.9283974023270104);
  close(d.leak,.05667206665881528);
  close(d.replay,1.5577541992112698);
  close(d.cleanW,1.150321580243357);
  close(d.peekW,4.005763158341692);
});
