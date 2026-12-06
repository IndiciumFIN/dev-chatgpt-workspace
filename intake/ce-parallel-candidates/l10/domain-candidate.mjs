// Isolated synthetic candidate; no real-world authorization.
export function auditReceiptCoverage(required, receipts, commit) {
 if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||!Array.isArray(receipts)||typeof commit!=='string'||!/^([a-f0-9]{40})$/.test(commit))return {status:'HOLD',releaseEligible:false};
 const seen=new Set();for(const r of receipts){if(!r||!required.includes(r.control)||seen.has(r.control)||r.commit!==commit||r.result!=='PASS'||typeof r.runId!=='string'||!r.runId)return {status:'HOLD',releaseEligible:false};seen.add(r.control);}
 return {status:seen.size===required.length?'RECEIPT_COVERAGE_MATCH':'HOLD',releaseEligible:false};
}
