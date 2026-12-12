const test=require("node:test");
const assert=require("node:assert/strict");
const {difference}=require("../docs/javascripts/readouts.js");
const reviewed=require("./reviewed.json");

test("the full reviewed output for every Python example survives copy on either OS",()=>{
  for (const [key,{stdout}] of Object.entries(reviewed)) {
    const paste="\r\n "+stdout.replace(/\n/g,"  \r\n \t")+" \r\n";
    assert.deepEqual(difference(paste,stdout),{type:"same"},key);
    assert.deepEqual(difference(stdout+"\nextra",stdout),{type:"extra",line:stdout.split("\n").length+1},key);
    const actual=stdout.replace(/(?<![A-Za-z0-9_.])[-+]?\d+\.?\d*(?:[eE][+-]?\d+)?(?![A-Za-z0-9_.])/,"77777");
    assert.equal(difference(actual,stdout).type,"value",key);
  }
});

test("compare numbers within a line and retain signs, punctuation, and line boundaries",()=>{
  assert.deepEqual(difference("   ","0"),{type:"empty"});
  assert.deepEqual(difference("A   1.0 -0\n[.25, 0.0]", "A 1 0\n[2.5e-1, 1e-13]"),{type:"same"});
  assert.deepEqual(difference("A 1\nB -0.5 1e-3","A 1\nB -.5 -0.001"),
    {type:"value",line:2,number:2,expected:"-0.001"});
  assert.deepEqual(difference("A\nB","A\nB\nC"),{type:"missing",line:3});
  assert.deepEqual(difference("x=1.5","x = 1.5"),{type:"format",line:1});
  assert.equal(difference("1e500","1").type,"value");
  assert.equal(difference("<b>2</b>","2").type,"format");
  assert.equal(difference("1.001","1").type,"value");
  assert.equal(difference("BatchNorm1.0d 0.0","BatchNorm1d 0").type,"format");
});
