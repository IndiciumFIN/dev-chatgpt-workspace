// Candidate-only evidence checklist. No runtime admission, persistence or network.
export function assessCandidate(lot, evidence = {}) {
 if (!lot || !Array.isArray(lot.controls) || !lot.controls.length || new Set(lot.controls).size !== lot.controls.length || lot.controls.some(k=>typeof k!=='string'||!k)) throw new TypeError('invalid lot contract');
 const missing = lot.controls.filter(k => !Object.hasOwn(evidence,k) || evidence[k] !== true);
 return Object.freeze({lot:lot.id,status:missing.length?'HOLD_EVIDENCE':'READY_FOR_INDEPENDENT_EVIDENCE_REVIEW',missing,runtime_admission:false,release_eligible:false});
}
