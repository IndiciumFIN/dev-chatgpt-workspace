// Isolated synthetic candidate; no real-world authorization.
export function validatePolicyReceipt(input, receipt) {
 const keys=['orderId','actorId','action','policySha'];
 if(!input||!receipt||keys.some(k=>typeof input[k]!=='string'||!input[k]||receipt[k]!==input[k])||!/^([a-f0-9]{64})$/.test(input.policySha)||receipt.allow!==true||typeof receipt.decisionId!=='string'||!receipt.decisionId) return {status:'HOLD',admitted:false};
 return {status:'RECEIPT_SHAPE_MATCH',admitted:false};
}
