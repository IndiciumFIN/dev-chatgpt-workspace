// Isolated synthetic candidate; no real-world authorization.
export function updateLocalDraft(draft, command) {
 if(!draft||!command||!Number.isSafeInteger(draft.version)||draft.version<0||command.expectedVersion!==draft.version||command.owner!==draft.owner||typeof draft.owner!=='string'||!draft.owner||typeof command.title!=='string'||!command.title.trim()||command.title.length>200)return {status:'HOLD'};
 return {status:'LOCAL_DRAFT',draft:{id:draft.id,owner:draft.owner,version:draft.version+1,title:command.title.trim(),published:false}};
}
