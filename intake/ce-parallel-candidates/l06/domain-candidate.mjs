// Isolated synthetic candidate; no real-world authorization.
export function auditClaimLinks(claims, sources) {
 if(!Array.isArray(claims)||!Array.isArray(sources))return {status:'HOLD',issues:['invalid-input']};
 const ids=new Set();const issues=[];for(const s of sources){if(!s||typeof s.id!=='string'||!s.id||ids.has(s.id)){issues.push('invalid-source');continue;}ids.add(s.id);}
 const seen=new Set();for(const c of claims){if(!c||typeof c.id!=='string'||!c.id||seen.has(c.id)){issues.push('invalid-claim');continue;}seen.add(c.id);if(!Array.isArray(c.sourceIds)||!c.sourceIds.length||c.sourceIds.some(id=>!ids.has(id)))issues.push('unresolved:'+c.id);}
 return {status:issues.length?'HOLD':'LINKS_RESOLVED',issues,publicationAuthorized:false};
}
