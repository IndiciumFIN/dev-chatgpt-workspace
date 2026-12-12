import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("BL-014 independent review: positive and fail-closed cases", () => {
  const code = `
    import assert from 'node:assert/strict';
    import { validateHumanReview } from './src/lib/validators/human-review-validator.ts';
    const input = {receiptId:'r1',workOrderId:'wo1',workOrderVersion:1,contentHash:'a'.repeat(64),expectedAuthorId:'maker'};
    const receipt = {id:'r1',workOrderId:'wo1',workOrderVersion:1,reviewerId:'checker',authorId:'maker',decision:'APPROVED',contentHash:input.contentHash,expiresAt:'2099-01-01T00:00:00Z',revokedAt:null};
    const repo = (r, allowed=true) => ({findVerifiedReceipt:async()=>r,hasReviewPermission:async()=>allowed});
    assert.equal((await validateHumanReview(input,repo(receipt))).passed,true);
    for (const r of [null,{...receipt,id:'wrong'},{...receipt,reviewerId:'maker'},{...receipt,reviewerId:''},{...receipt,reviewerId:'   '},{...receipt,workOrderVersion:2},{...receipt,contentHash:'b'.repeat(64)},{...receipt,decision:'REJECTED'},{...receipt,revokedAt:'2020-01-01'},{...receipt,expiresAt:'2000-01-01'},{...receipt,expiresAt:'invalid'}]) {
      assert.equal((await validateHumanReview(input,repo(r))).passed,false);
    }
    assert.equal((await validateHumanReview(input,repo(receipt,false))).passed,false);
    assert.equal((await validateHumanReview(input,repo(receipt,'allowed'))).passed,false);
    assert.equal((await validateHumanReview({...input,receiptId:'   '},repo(receipt))).passed,false);
    assert.equal((await validateHumanReview({...input,expectedAuthorId:'   '},repo(receipt))).passed,false);
    assert.equal((await validateHumanReview({...input,contentHash:'invalid'},repo(receipt))).passed,false);
    assert.equal((await validateHumanReview(input,{...repo(receipt),findVerifiedReceipt:async()=>{throw Error('unavailable')}})).passed,false);
    assert.equal((await validateHumanReview(input,{...repo(receipt),hasReviewPermission:async()=>{throw Error('unavailable')}})).passed,false);
  `;
  execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", code], {stdio:"pipe"});
});
