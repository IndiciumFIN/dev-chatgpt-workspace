import test from "node:test";
import assert from "node:assert/strict";
import { run, validators } from "./run-historical-audit.mjs";
const log = {log(){}, error(){}};
test("historical runner executes only the six allowlisted validators",()=>{
  const calls=[];
  assert.equal(run(["all"],(bin,args,options)=>{
    calls.push({bin,args,options}); return {status:0};
  },log),0);
  assert.equal(calls.length,6);
  assert.deepEqual(calls.map(c=>c.args[0].split("/").pop()),Object.values(validators).map(p=>p.split("/").pop()));
  assert.ok(calls.every(c=>c.bin===process.execPath&&c.options.shell===false&&c.options.timeout===120000));
});
test("unknown paths, prototype names and extra arguments are rejected",()=>{
  const never=()=>{throw Error("must not spawn")};
  for(const args of [[],["../secret"],["constructor"],["all","extra"]]) assert.equal(run(args,never,log),2);
});
test("single validator executes exactly once",()=>{
  let count=0; assert.equal(run(["i18n"],()=>{count++;return {status:0}},log),0); assert.equal(count,1);
});
test("nonzero exits, signals and spawn errors fail closed",()=>{
  for(const result of [{status:1},{status:null,signal:"SIGTERM"},{status:0,error:new Error("spawn")}]) assert.equal(run(["context"],()=>result,log),1);
});
test("batch continues to report all validator outcomes after a failure",()=>{
  let count=0; assert.equal(run(["all"],()=>({status:++count===1?1:0}),log),1); assert.equal(count,6);
});
