#!/usr/bin/env node
// R08-R10 historical evidence; never deploy, write a remote DB or admit content.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const BASE="d60ab056c3b6b43952794032c5258effc0e7716b";
const CAREER="ad4c683890779eda3a096743b70cf6be2bfc4605";
const I18N="3dc979a795634eda9b097f2e69660f87ddd779e3";
const pins=[
 [CAREER,"migrations/0004_career_youth_candidate.sql","9ed9082c7b3ab72943614f7f472a679d8218d5f1","0068"],
 [CAREER,"migrations/0005_career_editorial_content_candidate.sql","dddea1033b2a5d0f20888b0e1512de63c8aa556f","0069"],
 [CAREER,"migrations/0006_career_atomization_candidate.sql","7fcf6e5902cc7bdf080c09a2fa1a0d5dca787bf2","0070"],
 [CAREER,"migrations/0007_career_promotion_control_candidate.sql","e2961aeb8abdcd5a559ab33a26e345a9da7f3246","0071"],
 [I18N,"migrations/0004_revisao_conteudo.sql","4b73f9218255bb89d89f76771691ae0bdfad944d","0072"],
 [I18N,"migrations/0005_revisao_idiomas.sql","663a8eeef487f370039a2d4d7a6f9aeb8a341078","0073"],
];
const requireOk=(ok,message)=>{if(!ok)throw new Error(message);};
const git=(...args)=>execFileSync("git",args,{maxBuffer:64*1024*1024,stdio:["ignore","pipe","pipe"]});
function ensurePin(sha){
 requireOk(/^[a-f0-9]{40}$/.test(sha),"Invalid commit pin");
 if(spawnSync("git",["cat-file","-e",sha+"^{commit}"],{stdio:"ignore"}).status!==0){
  requireOk(process.argv.includes("--fetch-missing"),"Missing commit pin");
  git("fetch","--no-tags","origin",sha);
 }
 requireOk(git("rev-parse",sha+"^{commit}").toString().trim()===sha,"Commit mismatch");
}
const readAt=(ref,path)=>git("show",ref+":"+path).toString("utf8");
const route="src/routes/secao.$slug.tsx",sections="src/lib/sections.ts",nav="src/lib/nav.ts",catalog="src/lib/template-catalog.ts";
function seven(read){
 const r=read(route),s=read(sections),n=read(nav),c=read(catalog);
 return {
  "rotas-reutilizadas":r.includes('slug === "carreira"')&&r.includes('slug === "jovens"')&&r.includes("CareerHub"),
  "rotas-noindex":r.includes('["carreira","jovens"]')&&r.includes("noindex, nofollow"),
  "sections-carreira-jovens":s.includes("carreira: {")&&s.includes("jovens: {"),
  "sections-candidatas":s.includes('publicacao: "candidata"'),
  "nav-carreira-jovens":n.includes('id: "carreira"')&&n.includes('id: "jovens"'),
  "catalogo-carreira":c.includes('url: "/secao/carreira"'),
  "catalogo-jovem":c.includes('url: "/secao/jovens"'),
 };
}
async function replay(name,entries){
 const db=new PGlite();
 const results=[];
 try{
  for(let round=1;round<=2;round++){
   for(const e of entries){
    try{await db.exec(e.sql);results.push({number:e.number,round,state:"EXECUTED"});}
    catch(error){
     results.push({number:e.number,round,state:"HOLD_SQL_EXECUTION",sqlstate:typeof error?.code==="string"&&/^[0-9A-Z]{5}$/.test(error.code)?error.code:null});
     return {name,state:"HOLD_SQL_EXECUTION",results};
    }
   }
  }
  const scalar=async q=>Number((await db.query(q)).rows[0].n);
  let checks;
  if(name==="CAREER"){
   const reviews=await scalar("select count(*) as n from career_review_item_candidate");
   const gates=await scalar("select count(*) as n from career_release_gate_candidate");
   const publications=await scalar("select count(*) as n from career_publication_candidate");
   checks={reviews,gates,publications,
    invalid_reviews:await scalar("select count(*) as n from career_review_item_candidate where decision <> 'PENDING'"),
    invalid_gates:await scalar("select count(*) as n from career_release_gate_candidate where decision <> 'HOLD'"),
    invalid_publications:await scalar("select count(*) as n from career_publication_candidate where human_approval <> 'PENDING' or status in ('ELIGIBLE_FOR_RELEASE','RELEASED')")};
   requireOk(reviews===36&&gates===6&&publications===2&&checks.invalid_reviews===0&&checks.invalid_gates===0&&checks.invalid_publications===0,"Candidate counts or HOLD mismatch");
  } else {
   const total=await scalar("select count(*) as n from review_item");
   const invalid=await scalar("select count(*) as n from review_item where aprovado or status <> 'REVIEW_REQUIRED' or translation_status <> 'DRAFT'");
   checks={total,invalid};
   requireOk(total>0&&invalid===0,"Review candidates incorrectly approved");
   let denied=false;
   try{await db.exec("update review_item set aprovado=true");}catch(error){denied=error?.code==="23514";}
   requireOk(denied,"Approval mutation not denied");
   checks.approval_mutation_denied=denied;
  }
  const securityFile=name==="CAREER"?"migrations/candidate/security/0001_career_deny_default_HOLD.sql":"migrations/candidate/security/0002_i18n_deny_default_HOLD.sql";
  const securitySql=readFileSync(securityFile,"utf8");
  const before=await db.query("select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by c.relname");
  const tableNames=before.rows.map(x=>x.relname);
  requireOk(tableNames.length===(name==="CAREER"?43:1)&&tableNames.every(x=>/^[a-z_][a-z0-9_]*$/.test(x)),"Candidate table scope mismatch");
  const secured=[...securitySql.matchAll(/^ALTER TABLE public\.([a-z_][a-z0-9_]*) ENABLE ROW LEVEL SECURITY;$/gm)].map(x=>x[1]).sort();
  requireOk(JSON.stringify(secured)===JSON.stringify(tableNames),"RLS exact table scope mismatch");
  const expected=tableNames.flatMap(table=>["ALTER TABLE public."+table+" ENABLE ROW LEVEL SECURITY;","ALTER TABLE public."+table+" FORCE ROW LEVEL SECURITY;","REVOKE ALL PRIVILEGES ON TABLE public."+table+" FROM PUBLIC;"]).sort();
  const statements=securitySql.split("\n").map(x=>x.trim()).filter(x=>x&&!x.startsWith("--")).sort();
  requireOk(JSON.stringify(statements)===JSON.stringify(expected),"Unexpected security SQL statement");
  for(let round=0;round<2;round++)await db.exec(securitySql);
  const tables=await db.query("select count(*)::int as n, count(*) filter (where relrowsecurity and relforcerowsecurity)::int as rls from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'");
  requireOk(Number(tables.rows[0].n)===tableNames.length&&Number(tables.rows[0].rls)===tableNames.length,"RLS coverage failure");
  await db.exec("CREATE ROLE ce_candidate_probe NOLOGIN NOSUPERUSER NOBYPASSRLS");
  const acl=await db.query("select count(*)::int as n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and has_table_privilege('ce_candidate_probe',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')");
  requireOk(Number(acl.rows[0].n)===0,"Unapproved role has table grants");
  // Temporary synthetic grants in isolated memory test RLS itself, not just ACL.
  await db.exec("GRANT USAGE ON SCHEMA public TO ce_candidate_probe");
  for(const table of tableNames)await db.exec("GRANT SELECT ON public."+table+" TO ce_candidate_probe");
  await db.exec("SET ROLE ce_candidate_probe");
  let visible=0;
  for(const table of tableNames)visible+=await scalar("select count(*) as n from public."+table);
  await db.exec("RESET ROLE");
  for(const table of tableNames)await db.exec("REVOKE SELECT ON public."+table+" FROM ce_candidate_probe");
  await db.exec("REVOKE USAGE ON SCHEMA public FROM ce_candidate_probe");
  requireOk(visible===0,"RLS leaked rows to synthetic role");
  checks.rls_probe_tables=tableNames.length;
  checks.rls_probe_visible_rows=visible;
  checks.rls_default_acl_denied=true;
  checks.rls_replay_rounds=2;
  return {name,state:"ISOLATED_REPLAY_OK_NOT_ADMITTED",results,checks,table_count:Number(tables.rows[0].n),rls_enabled:Number(tables.rows[0].rls),release:"HOLD_DICTIONARY_RIGHTS_INDEPENDENT_SECURITY_REVIEW"};
 }catch(error){return {name,state:"HOLD_INVARIANTS",results,error_kind:error?.code&&/^[0-9A-Z]{5}$/.test(error.code)?error.code:"INVARIANT"};}
 finally{await db.close();}
}
async function main(){
 for(const pin of [BASE,CAREER,I18N])ensurePin(pin);
 const historical=seven(path=>readAt(CAREER,path));
 const current=seven(path=>readFileSync(path,"utf8"));
 requireOk(Object.keys(historical).length===7,"Missing historical controls");
 const r08=Object.entries(current).map(([id,observed])=>({id,historical_source_assertion:historical[id],current_assertion:observed,state:observed?"STATIC_MATCH_REQUIRES_E2E":"HOLD_UI_INTEGRATION"}));
 // Keep the original validator intact; never turn a failure into DEFER.
 const originalValidator=readFileSync("scripts/check-career-youth-candidate.mjs","utf8");
 requireOk(r08.every(x=>originalValidator.includes('"'+x.id+'"')),"Original assertion removed");
 const manifest=JSON.parse(readFileSync("audit/ce-l02b-20261206/global-manifest.json","utf8"));
 const delta=JSON.parse(readFileSync("audit/ce-l02b-20261206/global-ref-revalidation-20261213.json","utf8"));
 const overlay=JSON.parse(readFileSync("audit/ce-l02b-20261206/live-overlay-20261213-0342.json","utf8"));
 requireOk(overlay.baseline===BASE&&overlay.sources.length===manifest.sources.length&&overlay.sources.every(s=>manifest.sources.some(([pr,sha])=>pr===s.pr&&(pr===246?delta.source_drift.current_head:sha)===s.previous_head)),"Live source overlay mismatch");
 const refs=new Set([BASE,...overlay.sources.map(s=>s.current_head)]);
 const collisions=[];
 for(const sha of refs){
  ensurePin(sha);
  for(const path of git("ls-tree","-r","--name-only",sha,"migrations/candidate").toString().split("\n")){
   const match=path.match(/^migrations\/candidate\/(006[89]|007[0-3])_/);
   if(match)collisions.push({sha,path,number:match[1]});
  }
 }
 const entries=pins.map(([sha,path,blob,number])=>{
  const bytes=git("show",sha+":"+path);
  const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  requireOk(actual===blob,"Historical blob mismatch "+number);
  const sql=bytes.toString("utf8");
  // In-memory PGlite only, no psql shell commands or external access features.
  requireOk(!/(?:^\s*\\|\bcopy\s+[^;]*\bprogram\b|\bdblink\b|\bpostgres_fdw\b|\bcreate\s+extension\b|\bcreate\s+function\b|\bcreate\s+procedure\b|\bdo\s+\$|\bpg_read_file\b|\bpg_write_file\b|\blo_export\b)/im.test(sql),"SQL outside isolated allowlist "+number);
  const candidate_path="migrations/candidate/"+number+"_"+path.split("/").at(-1).slice(5);
  const candidate=readFileSync(candidate_path);
  requireOk(candidate.equals(bytes),"Recovered candidate differs from source "+number);
  return {number,sql,source_sha:sha,path,blob,candidate_path};
 });
 const replayResults=[await replay("CAREER",entries.slice(0,4)),await replay("I18N",entries.slice(4))];
 const lint=spawnSync(process.execPath,["node_modules/eslint/bin/eslint.js",".","--format","json"],{encoding:"utf8",maxBuffer:64*1024*1024});
 requireOk(lint.status===0||lint.status===1,"ESLint execution failure");
 const records=JSON.parse(lint.stdout);
 const rules={};
 for(const item of records)for(const m of item.messages??[]){if(m.severity===2){const id=m.ruleId??"fatal";rules[id]=(rules[id]??0)+1;}}
 const errors=records.reduce((sum,x)=>sum+x.errorCount,0),warnings=records.reduce((sum,x)=>sum+x.warningCount,0);
 const tracked=new Set(git("ls-files","-z").toString().split("\0"));
 const locations=[];
 for(const entry of records){
  const path=entry.filePath.startsWith(process.cwd()+"/")?entry.filePath.slice(process.cwd().length+1):"";
  if(!tracked.has(path)||!/^[a-zA-Z0-9_./$@()[\]-]+$/.test(path)||/(?:^|\/)(?:\.env[^/]*|secrets?|credentials?)(?:\/|$)/i.test(path))continue;
  for(const issue of entry.messages??[]){
   if(issue.severity!==2)continue;
   const item={path,rule:issue.ruleId??"fatal",line:issue.line,column:issue.column,fixable:Boolean(issue.fix)};
   if(issue.ruleId==="no-regex-spaces"&&issue.fix&&/^ \{[0-9]+\}$/.test(issue.fix.text)&&Array.isArray(issue.fix.range)){
    item.safe_candidate={range:issue.fix.range,replacement:issue.fix.text};
   }
   locations.push(item);
  }
 }
 requireOk(locations.length<=errors,"Lint accounting mismatch");
 const historicalErrors=locations.filter(x=>/^(?:_quarantine|_archive|audit-evidence)\//.test(x.path));
 const activeErrors=locations.filter(x=>!historicalErrors.includes(x));
 const lintPartitions={active_tracked_errors:activeErrors.length,historical_evidence_errors:historicalErrors.length,unmapped_errors:errors-locations.length,historical_originals_modified:false,full_scan_retained:true};
 requireOk(lintPartitions.active_tracked_errors+lintPartitions.historical_evidence_errors+lintPartitions.unmapped_errors===errors,"Lint partition mismatch");
 const report={protocol:"CE.R08.R10.BATCH.v1",baseline:BASE,r08:{state:r08.every(x=>x.current_assertion)?"STATIC_MATCH_HOLD_E2E":"HOLD_UI_INTEGRATION",checks:r08},
  r09:{state:collisions.length?"HOLD_NUMBER_COLLISIONS":replayResults.every(x=>x.state==="ISOLATED_REPLAY_OK_NOT_ADMITTED")?"ISOLATED_REPLAY_OK_HOLD_RELEASE":"HOLD_SQL_REPLAY",source_count:entries.length,ref_count:refs.size,collisions,pins:entries.map(e=>({number:e.number,source_sha:e.source_sha,path:e.path,blob:e.blob,candidate_path:e.candidate_path})),recovered_candidate_bytes_verified:entries.length,replay:replayResults},
  r10:{state:errors?"HOLD_LINT_ERRORS":"LINT_NO_ERRORS",errors,warnings,error_rules:rules,lint_partitions:lintPartitions,tracked_active_error_locations:locations,unmapped_error_count:errors-locations.length,typecheck_and_build:"EXISTING_REQUIRED_CI_STEPS"},
  release:"HOLD",controls:{public_routes_written:false,remote_db_writes:false,source_content_published:false,merge:false,deploy:false}};
 console.log(JSON.stringify(report));
 if(process.argv.includes("--strict"))process.exitCode=2; // Release clearance is not established by this evidence-only command.
}
main().catch(error=>{console.error("R08_R10_AUDIT_ERROR",String(error?.message??"unknown").slice(0,180));process.exitCode=1;});
