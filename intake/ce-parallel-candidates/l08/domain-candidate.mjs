// Isolated synthetic candidate; no real-world authorization.
export function filterSyntheticSubscriberRecords(scope, rows) {
 if(!scope||typeof scope.tenant!=='string'||!scope.tenant||typeof scope.subject!=='string'||!scope.subject||!Array.isArray(rows))return [];
 return rows.filter(r=>r&&r.tenant===scope.tenant&&r.owner===scope.subject).map(r=>({id:r.id,kind:r.kind}));
}
