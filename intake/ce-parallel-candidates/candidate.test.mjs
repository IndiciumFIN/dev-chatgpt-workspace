import {test} from 'node:test';
import assert from 'node:assert/strict';
for(const id of ["l02","l03","l04","l05","l06","l07","l08","l09","l10"]) {
 const {contract,evaluate}=await import('./'+id+'/candidate.mjs');
 test(id+' missing evidence holds',()=>{const r=evaluate({});assert.equal(r.status,'HOLD_EVIDENCE');assert.equal(r.missing.length,contract.controls.length);assert.equal(r.runtime_admission,false);});
 test(id+' complete synthetic evidence never authorizes release',()=>{const r=evaluate(Object.fromEntries(contract.controls.map(k=>[k,true])));assert.equal(r.status,'READY_FOR_INDEPENDENT_EVIDENCE_REVIEW');assert.equal(r.release_eligible,false);assert.equal(r.runtime_admission,false);});
 test(id+' nonboolean or missing control fails closed',()=>{const evidence=Object.fromEntries(contract.controls.map(k=>[k,true]));evidence[contract.controls[0]]='true';assert.equal(evaluate(evidence).status,'HOLD_EVIDENCE');});
}
