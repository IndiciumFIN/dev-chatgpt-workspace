import test from "node:test";
import assert from "node:assert/strict";
import {readCareerReviewModel} from "./lib/ce-career-review-model.mjs";
const projection={id:"p",route_slug:"carreira",audience:"PROFESSIONAL",status:"CANDIDATE"};
const module={id:"m",slug:"m",audience:"BOTH",status:"CANDIDATE"};
function fake(p=[projection],m=[module]){
 let calls=0;
 return {query:async(sql,args)=>{
  calls++;
  assert.equal(args.length,1);
  if(calls===1){assert.match(sql,/where route_slug=\$1/);assert.equal(args[0],"carreira");return {rows:p};}
  assert.match(sql,/where i.projection_id=\$1/);assert.equal(args[0],"p");return {rows:m};
 }};
}
test("candidate projection is DB-first and never published",async()=>{
 const r=await readCareerReviewModel(fake(),"carreira");
 assert.equal(r.route,"/secao/carreira");
 assert.equal(r.state,"CANDIDATE_HOLD");
 assert.equal(r.robots,"noindex, nofollow");
 assert.equal(r.navigation.public,false);
 assert.equal(r.catalog.public,false);
 assert.equal(r.publicationAuthorized,false);
 assert.equal(r.moduleCount,1);
});
test("reject unknown, missing, duplicate, released or cross-audience candidates",async()=>{
 await assert.rejects(()=>readCareerReviewModel(fake(),"unknown"),/UNKNOWN_CANDIDATE_PROJECTION/);
 for(const rows of [[],[projection,projection],[{...projection,status:"RELEASED"}],[{...projection,audience:"YOUTH"}]])await assert.rejects(()=>readCareerReviewModel(fake(rows),"carreira"));
 for(const rows of [[],[module,module],[{...module,status:"RELEASED"}],[{...module,audience:"YOUTH"}]])await assert.rejects(()=>readCareerReviewModel(fake([projection],rows),"carreira"));
});
