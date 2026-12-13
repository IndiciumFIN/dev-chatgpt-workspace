import test from "node:test";
import assert from "node:assert/strict";
import { validateCloseout } from "./ce-closeout-preflight.mjs";
const headSha = "a".repeat(40), mergeSha = "b".repeat(40);
const fixture = () => ({governance:{authorization:{issueClosure:true,merge:true}},observed:{pr:273,merged:true,headSha,mergeSha,requiredChecksVerified:true},attestation:{reviewedHeadSha:headSha,mergedSha:mergeSha,independentReview:true,items:[{kind:"issue",number:1,decision:"CLOSE_COMPLETED",independentReview:true,evidenceVerified:true,evidenceRef:"synthetic-test-reference"}]}});
test("preflight never grants mutation permission, even with positive fixture",()=>{
 const result = validateCloseout(fixture()); assert.equal(result.passed,true); assert.equal(result.mutationAuthorized,false);
});
test("preflight refuses unauthorized, stale, duplicate and unverified inputs",()=>{
 for(const mutate of [x=>x.governance.authorization.issueClosure=false,x=>x.observed.merged=false,x=>x.observed.headSha="c".repeat(40),x=>x.observed.requiredChecksVerified=false,x=>x.attestation.independentReview=false,x=>x.attestation.items[0].evidenceVerified=false,x=>x.attestation.items.push(x.attestation.items[0]),x=>x.attestation.items[0].decision="HOLD",x=>x.attestation.items=[]]){
 const f=fixture(); mutate(f); assert.equal(validateCloseout(f).passed,false);
 }
});
