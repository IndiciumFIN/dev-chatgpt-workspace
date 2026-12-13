// Isolated synthetic candidate; no real-world authorization.
export function auditRlsInventory(expected, observed) {
 if(!Array.isArray(expected)||!expected.length||!Array.isArray(observed)||new Set(expected).size!==expected.length) return {status:'HOLD',issues:['invalid-inventory']};
 const issues=[]; const seen=new Set();
 for(const row of observed){if(!row||typeof row.table!=='string'){issues.push('invalid-row');continue;}if(seen.has(row.table))issues.push('duplicate:'+row.table);seen.add(row.table);if(!expected.includes(row.table))issues.push('unexpected:'+row.table);if(row.enabled!==true||row.forced!==true)issues.push('rls:'+row.table);}
 for(const name of expected)if(!seen.has(name))issues.push('missing:'+name);
 return {status:issues.length?'HOLD':'STATIC_MATCH',issues,remoteVerified:false};
}
