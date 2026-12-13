/** Candidate-only DB-first projection reader. Not a public route, server function or release authority. */
export async function readCareerReviewModel(db,slug){
 if(slug!=="carreira"&&slug!=="jovens")throw Error("UNKNOWN_CANDIDATE_PROJECTION");
 const {rows:projections}=await db.query("select id,route_slug,audience,status from career_projection_candidate where route_slug=$1",[slug]);
 if(projections.length!==1)throw Error("PROJECTION_MISSING_OR_AMBIGUOUS");
 const p=projections[0];
 if(p.route_slug!==slug||p.audience!==(slug==="carreira"?"PROFESSIONAL":"YOUTH")||!["CANDIDATE","HOLD_HUMAN"].includes(p.status))throw Error("INVALID_PROJECTION_SCOPE");
 const {rows:modules}=await db.query("select m.id,m.slug,m.audience,m.status from career_projection_item_candidate i join career_module_candidate m on m.id=i.module_id where i.projection_id=$1 order by i.sort_order,m.id",[p.id]);
 if(!modules.length||new Set(modules.map(m=>m.id)).size!==modules.length||modules.some(m=>!["CANDIDATE","HOLD_HUMAN"].includes(m.status)||![p.audience,"BOTH"].includes(m.audience)))throw Error("INVALID_CANDIDATE_MODULE_SCOPE");
 return {route:"/secao/"+slug,section:slug,audience:p.audience,state:"CANDIDATE_HOLD",robots:"noindex, nofollow",navigation:{id:slug,public:false},catalog:{href:"/secao/"+slug,public:false},moduleCount:modules.length,publicationAuthorized:false};
}
