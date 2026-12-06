// Isolated synthetic candidate; no real-world authorization.
export function inspectTerminologySnapshot(snapshot, query) {
 if(!snapshot||!query||typeof query.code!=='string'||!query.code||typeof snapshot.version!=='string'||!snapshot.version||typeof snapshot.sourceId!=='string'||!snapshot.sourceId||query.sourceId!==snapshot.sourceId||!Array.isArray(snapshot.codes)||snapshot.codes.some(c=>typeof c!=='string'||!c)||new Set(snapshot.codes).size!==snapshot.codes.length)return {status:'HOLD',clinicalApproved:false};
 return {status:snapshot.codes.includes(query.code)?'SYNTHETIC_MATCH':'NO_MATCH',clinicalApproved:false};
}
