// Isolated synthetic candidate; no real-world authorization.
export function assessSyntheticAgentVotes(required, votes) {
 if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||!Array.isArray(votes))return {status:'HOLD',clinicalAction:false};
 const map=new Map();for(const v of votes){if(!v||!required.includes(v.agent)||map.has(v.agent)||!['ALLOW','DENY','ABSTAIN'].includes(v.vote))return {status:'HOLD',clinicalAction:false};map.set(v.agent,v.vote);}
 if(map.size!==required.length||[...map.values()].some(v=>v!=='ALLOW'))return {status:'HOLD',clinicalAction:false};
 return {status:'SYNTHETIC_CONSENSUS',clinicalAction:false};
}
