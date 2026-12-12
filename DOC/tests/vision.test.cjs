const test = require("node:test");
const assert = require("node:assert/strict");
const { tiles, encode, read, orders, census, modes } = require("../docs/javascripts/vision.js");
const close = (x,y) => assert.ok(Math.abs(x-y)<1e-12, `${x} differs from ${y}`);

test("the 8×8 roof and walls become four signed patch embeddings", () => {
  assert.equal(tiles.length,4);
  for (let i=0; i<4; i++) {
    assert.equal(tiles[i].length,4);
    for (const row of tiles[i]) assert.equal(row.length,4);
    assert.deepEqual(tiles[i^1],tiles[i].map(row=>[...row].reverse()));
  }
  assert.deepEqual(tiles.map(t=>encode(t).value), [1,1,-1,-1]);
  assert.deepEqual(tiles.map(t=>encode(t,true).value), [1.04,.96,-1.02,-.98]);
  assert.deepEqual(tiles.map(t=>encode(t).diff), [4,-4,-2,2]);
});

test("include self in the denominator and distinguish a pixel swap from relabeling tokens", () => {
  close(read("ABCD",1).score,1/2);
  close(read("CDAB",1).score,-1/2);
  close(read("ABCD",1,false,true).score,15/19);
  close(read("CDAB",1,false,true).score,0);
  for (const order of orders) {
    close(read(order,0).score,0);
    close(read(order,0,false,true).score,.5);
    for (const detail of [false,true]) for(const useColor of [false,true])
      close(read(order,"carried",detail,useColor).score,read("ABCD",1,detail,useColor).score);
  }
});

test("a direct matrix projection and an exponential softmax agree on every board", () => {
  const places = [[0,0,0,0],[1,1,-1,-1],[3,2,1,0],[3,2,1,0]];
  assert.equal(modes.length, places.length);
  for (const order of orders) for (const key of [0,1,2,3,"carried"])
    for (const detail of [false,true]) for (const useColor of [false,true]) {
      const patch = [...order].map(c=>"ABCD".indexOf(c));
      const scores = [0,...patch.map((j,i)=>{
        const pos = key==="carried" ? places[1][j] : places[key][i];
        return pos*Math.log(key===3 ? 3 : 2) + (useColor ? (j<2 ? 1 : -1)*Math.log(2) : 0);
      })];
      const values = [0,...patch.map(j=>tiles[j].flat().reduce((s,p,k)=>
        s+p*(detail ? [.09,.09,.11,.11][k%4] : .1),0))];
      const z = scores.reduce((s,x)=>s+Math.exp(x),0);
      const row = read(order,key,detail,useColor);
      close(row.z,z);
      close(row.parts.reduce((s,d)=>s+d.alpha,0),1);
      let expected=0;
      scores.forEach((x,i)=>{
        const weight=Math.exp(x)/z;
        close(row.parts[i].alpha,weight);
        close(row.parts[i].value,values[i]);
        close(row.parts[i].contribution,weight*values[i]);
        expected += weight*values[i];
      });
      close(row.score,expected);
    }
});

test("exact integer collisions partition all 24 permutations", () => {
  assert.equal(new Set(orders).size,24);
  for (const order of orders) assert.equal([...order].sort().join(""),"ABCD");
  for (const detail of [false,true]) {
    const totals=modes.map((_,i)=>{
      const groups=census(i,detail);
      assert.deepEqual([...groups.values()].flat().sort(),[...orders].sort());
      assert.equal(new Set(orders.map(o=>read(o,i,detail).z)).size,1);
      return groups.size;
    });
    assert.deepEqual(totals,detail ? [1,6,23,24] : [1,3,6,6]);
  }
  assert.deepEqual(census(2,true).get(-500),["CADB","DBCA"]);
  for (const o of ["CADB","DBCA"]) close(read(o,2,true).score,-.3125);
});
