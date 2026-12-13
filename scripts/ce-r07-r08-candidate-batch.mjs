#!/usr/bin/env node
// Isolated candidate replay; no production connection, public route or clinical admission.
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {PGlite} from "@electric-sql/pglite";
import {readCareerReviewModel} from "./lib/ce-career-review-model.mjs";
const manifest=JSON.parse(readFileSync("audit/ce-l02b-20261206/r07-r08-candidate-recovery-20261213.json","utf8"));
const git=(...args)=>execFileSync("git",args,{maxBuffer:32*1024*1024,stdio:["ignore","pipe","pipe"]});
const hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
function pin(sha){
 assert.match(sha,/^[a-f0-9]{40}$/);
 if(spawnSync("git",["cat-file","-e",sha+"^{commit}"],{stdio:"ignore"}).status!==0){
  assert.ok(process.argv.includes("--fetch-missing"));
  git("fetch","--no-tags","origin",sha);
 }
 assert.equal(git("rev-parse",sha+"^{commit}").toString().trim(),sha);
}
async function main(){
 pin(manifest.source_sha);pin(manifest.career_source_sha);
 const pack=JSON.parse(readFileSync("audit/ce-l02b-20261206/career-recovery-pack-20261213.json","utf8"));
 assert.equal(pack.protocol,"CE.CAREER.RECOVERY.PACK.v1");
 assert.equal(pack.source_sha,manifest.career_source_sha);
 assert.equal(pack.release,"HOLD_HUMAN");
 assert.equal(pack.runtime_import,false);
 assert.equal(pack.recovered.length,3);
 assert.equal(pack.schemas.length,31);
 for(const row of [...pack.recovered,...pack.schemas]){
  const bytes=readFileSync(row.destination);
  assert.equal(hash(bytes),row.blob);
  assert.ok(bytes.equals(git("show",pack.source_sha+":"+row.source_path)));
  assert.ok(git("ls-tree",pack.source_sha,"--",row.source_path).toString().startsWith(row.mode+" blob "+row.blob+"\t"));
  if(row.state==="HOLD_SCHEMA_NOT_ADMITTED"){
   const schema=JSON.parse(bytes.toString("utf8"));
   assert.equal(schema.$schema,"https://json-schema.org/draft/2020-12/schema");
  }
 }
 console.log(JSON.stringify({protocol:pack.protocol,exact_recovered:3,exact_schema_sources:31,admitted:0,release:pack.release}));
 assert.equal(manifest.files.length,9);
 let preserved=0,pinOnly=0;
 for(const row of manifest.files){
  const bytes=git("show",manifest.source_sha+":"+row.path);
  assert.equal(hash(bytes),row.blob);
  const tree=git("ls-tree",manifest.source_sha,"--",row.path).toString();
  assert.ok(tree.startsWith(row.mode+" blob "+row.blob+"\t"));
  if(row.preserved_path){assert.equal(hash(readFileSync(row.preserved_path)),row.blob);preserved++;}
  else pinOnly++;
 }
 assert.equal(preserved,8);assert.equal(pinOnly,1);
 // Execute only the reviewed pure module at the exact historical blob pin.
 const pure=manifest.files.find(x=>x.path==="src/lib/tools/clinical-invariants.mjs");
 assert.equal(pure.blob,"c5cf1624b77480f136431995e4ba2779afc01f23");
 const dir=mkdtempSync(join(tmpdir(),"ce-r07-"));
 let checks=0;
 try{
  const path=join(dir,"clinical-invariants.mjs");
  writeFileSync(path,git("show",manifest.source_sha+":"+pure.path),{flag:"wx",mode:0o600});
  const api=await import(pathToFileURL(path).href);
  const criteria=[{id:"a",choices:[{value:0},{value:1}]},{id:"b",choices:[{value:1},{value:2}]}];
  assert.deepEqual(api.inspectScaleAnswers(criteria,{a:0,b:2}),{missing:[],invalid:[]});checks++;
  assert.deepEqual(api.inspectScaleAnswers(criteria,{a:0}),{missing:["b"],invalid:[]});checks++;
  for(const v of [NaN,Infinity,-Infinity,-1,99,0.5,"1",null]){assert.deepEqual(api.inspectScaleAnswers(criteria,{a:v,b:1}).invalid,["a"]);checks++;}
  const tool={outputs:[{id:"a"},{id:"b"}],bandFrom:"c"};
  assert.deepEqual(api.invalidFormulaOutputIds(tool,{a:0,b:0,c:0}),[]);checks++;
  for(const v of [NaN,Infinity,-Infinity,undefined,null,"0"]){assert.deepEqual(api.invalidFormulaOutputIds(tool,{a:0,b:v,c:0}),["b"]);checks++;}
  const bands=[{min:0,max:10,label:"A"},{min:10,max:20,label:"B"}];
  for(const [v,label] of [[0,"A"],[9.999,"A"],[10,"B"],[20,"B"],[21,undefined],[NaN,undefined]]){assert.equal(api.findClinicalBand(bands,v)?.label,label);checks++;}
 }finally{rmSync(dir,{recursive:true,force:true});}
 const db=new PGlite();
 let models;
 try{
  const files=[
   ["0004_career_youth_candidate.sql","0068_career_youth_candidate.sql"],
   ["0005_career_editorial_content_candidate.sql","0069_career_editorial_content_candidate.sql"],
   ["0006_career_atomization_candidate.sql","0070_career_atomization_candidate.sql"],
   ["0007_career_promotion_control_candidate.sql","0071_career_promotion_control_candidate.sql"]];
  for(const [origin,candidate] of files){
   const bytes=readFileSync("migrations/candidate/"+candidate);
   assert.ok(bytes.equals(git("show",manifest.career_source_sha+":migrations/"+origin)));
   await db.exec(bytes.toString("utf8"));
  }
  await db.exec(readFileSync("migrations/candidate/security/0001_career_deny_default_HOLD.sql","utf8"));
  models=await Promise.all(["carreira","jovens"].map(slug=>readCareerReviewModel(db,slug)));
  assert.deepEqual(models.map(x=>x.route),["/secao/carreira","/secao/jovens"]);
  assert.ok(models.every(x=>x.state==="CANDIDATE_HOLD"&&x.robots==="noindex, nofollow"&&!x.navigation.public&&!x.catalog.public&&!x.publicationAuthorized&&x.moduleCount>0));
  const denied=await db.query("select count(*)::int as n from career_publication_candidate where status in ('ELIGIBLE_FOR_RELEASE','RELEASED') or human_approval <> 'PENDING'");
  assert.equal(denied.rows[0].n,0);
  await assert.rejects(()=>readCareerReviewModel(db,"unknown"),/UNKNOWN_CANDIDATE_PROJECTION/);
 }finally{await db.close();}
 console.log(JSON.stringify({protocol:"CE.R07.R08.ISOLATED.REPLAY.v1",r07:{source_blobs_verified:9,quarantine_exact:preserved,source_pin_only:pinOnly,pure_synthetic_assertions:checks,clinical_owner_review:"HOLD",active_engine_changed:false},r08:{models,original_ui_gate:"HOLD_UI_INTEGRATION",public_routes_changed:false},release:"HOLD",remote_db_writes:false}));
}
main().catch(e=>{console.error("R07_R08_CANDIDATE_REPLAY_FAILED",e?.name??"Error");process.exitCode=1;});
