// Isolated synthetic candidate; no real-world authorization.
export function evaluateStaticBudgets(metrics, limits) {
 if(!metrics||!limits||!Object.keys(limits).length)return {status:'HOLD',issues:['missing-budget']};
 const issues=[];for(const [k,max] of Object.entries(limits)){const v=metrics[k];if(!Number.isFinite(max)||max<0||!Number.isFinite(v)||v<0||v>max)issues.push(k);}
 return {status:issues.length?'HOLD':'WITHIN_SYNTHETIC_BUDGET',issues,complianceCertified:false};
}
