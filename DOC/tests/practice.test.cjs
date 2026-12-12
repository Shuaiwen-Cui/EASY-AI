const test = require("node:test");
const assert = require("node:assert/strict");
const {grade, numberFrom, meter} = require("../docs/javascripts/practice.js");
const banks = ["intro", "classical", "neural", "systems"].map(name => require("../docs/javascripts/practice/"+name+".js"));

test("numbers, fractions, full-width digits and explicitly scaled percentages", () => {
  for(const [raw,value] of [["４２",42],["−.５",-.5],["-1 / 2",-.5],["½",.5],[".25",.25],["+0",0]]) {
    assert.equal(numberFrom(raw).number,value);
  }
  for(const v of ["25%","25","２５％","1/4","0.25 / 1","100/4%"]) assert.equal(numberFrom(v,true).number,25);
  assert.equal(numberFrom("25%").error,"unit");
  assert.equal(numberFrom("1 / 0").error,"zero");
  assert.equal(numberFrom("  ").error,"empty");
  for(const bad of ["1 / 2 / 3","1-2","3+2","5.4.0","1e15","1.0e309","2 3","undefined","Infinity","NaN","0x1","1/","/9","1e-9%"]) {
    assert.ok(numberFrom(bad).error,bad);
  }
});

test("grade only at the requested precision and explain scaling", () => {
  const q={answer:2/3,digits:2,unit:"",traps:[[.17,"specific"]],hint:"fallback"};
  for(const text of ["2/3",".67","0.66666667"]) assert.equal(grade(q,text).state,"right");
  assert.equal(grade(q,".66").state,"retry");
  assert.equal(grade(q,"1/0").state,"invalid");
  assert.equal(grade(q,".17").insight,"specific");
  assert.equal(grade(q,"-2").insight,"fallback");
  const perc={...q,answer:25,digits:0,unit:"%"};
  assert.equal(grade(perc,"0.25").state,"scale");
  assert.equal(grade(perc,"25.3%").state,"retry");
  assert.equal(grade(perc,"1/4").state,"right");
});

test("signed bars have a common zero and stay within the data cell", () => {
  assert.deepEqual(meter(-6,6,true),{start:0,width:50});
  assert.deepEqual(meter(3,6,true),{start:50,width:25});
  assert.deepEqual(meter(3,6,false),{start:0,width:50});
  assert.deepEqual(meter(0,0,false),{start:0,width:0});
});

test("the first three chapters agree with separate data and derivative calculations", () => {
  for (let v=0; v<3;v++) {
    const cases = [1,2,3].map(c=>banks[0](c,v,false));
    const [a,b,c] = cases.map(info=>info.questions.map(q=>q.answer));
    const [m,t,w]=cases[0].rows;
    const centered=i=>w[i]-(m[i]+t[i])/2;
    assert.equal(a[0],(m[1]+t[1])/2);
    assert.equal(a[1],centered(2)-centered(1));
    const direction = [v===2?-1:1,1];
    const projected = cases[1].rows.map(row=>row[2]*direction[0]+row[3]*direction[1]);
    assert.equal(b[0],projected[0]);
    assert.ok(Math.abs(.1*projected.reduce((s,g,j)=>s+g*cases[1].rows[j][1],0)-b[1])<1e-12);
    const y=Array.from({length:4},(_,i)=>Number(i<cases[2].rows[0][1]));
    const loss=z=>y.reduce((s,k)=>s+Math.log1p(Math.exp(k?-z:z))/4,0);
    const diff=(loss(1e-5)-loss(-1e-5))/(2e-5);
    assert.ok(Math.abs(c[0]-diff)<1e-9);
    assert.ok(Math.abs(c[1]+diff*(v===2?16:2))<1e-8);
    assert.equal(loss(c[1])>loss(0),v===2);
  }
});

test("all 36 bilingual cases have matching inputs, answers and error diagnoses", () => {
  let count=0, traps=0;
  for(let c=1; c<=12; c++) for(let v=0;v<3;v++) {
    const build=banks[Math.floor((c-1)/3)];
    const first=build(c,v,true),other=build(c,v,false);
    const at="B"+c+" case "+v;
    assert.equal(first.rows.length,other.rows.length,at);
    assert.deepEqual(first.meters,other.meters,at);
    const numeric=info=>info.rows.map(row=>row.filter(x=>typeof x==="number"));
    assert.deepEqual(numeric(first),numeric(other),at);
    for(const data of [first,other]) {
      assert.ok(data.title && data.prompt && data.takeaway,at);
      assert.equal(data.questions.length,2);
      for (const row of data.rows) {
        assert.equal(row.length,data.head.length,at);
        for(const j of data.meters) assert.ok(Number.isFinite(row[j]),at+" meter");
      }
      for(const [i,q] of data.questions.entries()) {
        assert.ok(q.ask && q.hint && q.solution && q.traps.length,at);
        assert.ok(q.digits>=0 && q.digits<=3,at);
        assert.ok(Number.isFinite(q.answer),at);
        assert.equal(q.answer,first.questions[i].answer,at);
        assert.deepEqual(q.traps.map(t=>t[0]),first.questions[i].traps.map(t=>t[0]),at);
        assert.equal(grade(q,q.answer.toFixed(q.digits)).state,"right",at);
        count++;
        for (const [v,why] of q.traps) {
          const g=grade(q,String(v));
          assert.ok(Number.isFinite(v) && why.length>=5,at);
          assert.equal(g.insight,why,at+" misdiagnoses "+v);
          traps++;
        }
      }
    }
  }
  assert.equal(count,144);
  assert.ok(traps>=144);
});
