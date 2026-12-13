import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateMigrationManifest,parseTree,parseNameStatus,classifyCandidateRisk,detectMainMigrationCollisions,reconcileBranchPopulation,historicalMigrationSources,currentMigrationScope,reconcileMigrationExceptions} from './lib/main-migration-core.mjs';

const manifest=JSON.parse(readFileSync('registers/governance/main-migration-scope.v1.json','utf8'));
test('scope contains a controlled, versioned branch universe with explicit HOLD',()=>{
  assert.deepEqual(validateMigrationManifest(manifest),[]);
  assert.equal(manifest.branches.length,manifest.sourceBranchesCount);
  for(const [status,count] of Object.entries(manifest.classificationCounts)) {
    assert.equal(manifest.branches.filter(x=>x.status===status).length,count);
  }
});
test('scope cannot declare unauthorized release or a duplicate branch',()=>{
  const broken=structuredClone(manifest);broken.releaseGate='APPROVED';
  broken.branches[1].name=broken.branches[0].name;
  assert.ok(validateMigrationManifest(broken).includes('RELEASE_GATE'));
  assert.ok(validateMigrationManifest(broken).includes('DUPLICATE_BRANCH'));
});
test('git tree parsing retains real blob hash and non-ASCII paths',()=>{
  const a='a'.repeat(40),b='b'.repeat(40);
  const got=parseTree('100644 blob '+a+'\tconteúdo/enfermagem.json\0'+'100755 blob '+b+'\tscripts/a.sh\0');
  assert.equal(got.get('conteúdo/enfermagem.json'),a);
  assert.equal(got.get('scripts/a.sh'),b);
});
test('git name-status parser handles renames and deletions with NUL delimiting',()=>{
  assert.deepEqual(parseNameStatus('M\0src/x.ts\0D\0old.md\0R100\0before.js\0after.js\0'),[
    {status:'M',path:'src/x.ts'}, {status:'D',path:'old.md'}, {status:'R',path:'after.js',previousPath:'before.js'}
  ]);
  assert.throws(()=>parseNameStatus('Z\0a\0'),/BAD_GIT_DIFF_STATUS/);
});
test('database, security, clinical and i18n are not silently publishable',()=>{
  assert.equal(classifyCandidateRisk('supabase/migrations/001.sql'),'DATABASE_HOLD');
  assert.equal(classifyCandidateRisk('src/lib/auth/client.ts'),'SECURITY_HOLD');
  assert.equal(classifyCandidateRisk('content/cko/medicamentos.json'),'CLINICAL_HOLD');
  assert.equal(classifyCandidateRisk('src/locales/de.json'),'I18N_VALIDATE');
  assert.equal(classifyCandidateRisk('artifacts/fonte/corpus/paginas/abc.json'),'SOURCE_CORPUS_HOLD');
  assert.equal(classifyCandidateRisk('artifacts/.tmp/mcp-results/a.json'),'TEMP_ARTIFACT_QUARANTINE');
  assert.equal(classifyCandidateRisk('imports/drive/raw.json'),'SOURCE_IMPORT_HOLD');
  assert.equal(classifyCandidateRisk('bibliotecas-corpus/library.md'),'SOURCE_LIBRARY_HOLD');
  assert.equal(classifyCandidateRisk('package-lock.json'),'SECURITY_HOLD');
  assert.equal(classifyCandidateRisk('src/components/site/shell.tsx'),'CANDIDATE_REVIEW');
});
test('identical file hashes deduplicate and conflicting blobs block canonical overwrite',()=>{
  const a='a'.repeat(40), b='b'.repeat(40);
  const found=detectMainMigrationCollisions([
    {branch:'A',paths:[{path:'src/x.ts',blob:a,status:'M',risk:'CANDIDATE_REVIEW'},
      {path:'content/y.md',blob:a,status:'A',risk:'CLINICAL_HOLD'},
      {path:'src/main.ts',blob:a,status:'M',alreadyInMain:true,risk:'CANDIDATE_REVIEW'}]},
    {branch:'B',paths:[{path:'src/x.ts',blob:b,status:'M',risk:'CANDIDATE_REVIEW'},
      {path:'content/y.md',blob:a,status:'A',risk:'CLINICAL_HOLD'}]}
  ]);
  assert.equal(found.collisions.length,1);
  assert.equal(found.collisions[0].path,'src/x.ts');
  assert.equal(found.duplicates.length,1);
  assert.equal(found.duplicates[0].path,'content/y.md');
  assert.equal(found.distinctPaths,2);
});
test('missing blob and deletion cannot be mistaken for a clean duplicate',()=>{
  const found=detectMainMigrationCollisions([
    {branch:'A',paths:[{path:'a',blob:null,status:'D',risk:'CANDIDATE_REVIEW'}]},
    {branch:'B',paths:[{path:'a',blob:'b'.repeat(40),status:'M',risk:'CANDIDATE_REVIEW'}]}
  ]);
  assert.equal(found.collisions.length,1);
});

test('live branch population must include every manifest source and forbid untracked refs',()=>{
  const declared=manifest.branches.map(b=>b.name);
  assert.equal(reconcileBranchPopulation(declared,[...declared].reverse()).complete,true);
  assert.deepEqual(reconcileBranchPopulation(declared,declared.slice(1)).missing,[declared[0]]);
  assert.deepEqual(reconcileBranchPopulation(declared,[...declared,'unexpected/new']).untracked,['unexpected/new']);
  assert.equal(reconcileBranchPopulation(declared,[...declared,declared[0]]).complete,false);
  assert.throws(()=>reconcileBranchPopulation(declared,['main',...declared]),/INVALID_BRANCH_POPULATION/);
});

test('a new branch requires scope reconciliation instead of a hardcoded total of 23',()=>{
  const next=structuredClone(manifest);
  next.branches.push({...next.branches[0],name:'new-work-item'});
  next.sourceBranchesCount=next.branches.length;
  assert.deepEqual(validateMigrationManifest(next),[]);
  next.sourceBranchesCount--;
  assert.ok(validateMigrationManifest(next).includes('SOURCE_COUNT_MISMATCH'));
});

test('historical migration records cannot pass as live authority',()=>{
  const scope=manifest.snapshotSemantics;
  const audit=JSON.parse(readFileSync('registers/governance/main-migration-audit-20261031.v1.json','utf8'));
  assert.equal(scope.classification,'HISTORICAL_POINT_IN_TIME_NOT_LIVE_GATE');
  assert.equal(audit.snapshotSemantics.classification,'HISTORICAL_SUPERSEDED_FOR_CURRENT_PATH_COUNTS');
  assert.equal(scope.requiresFreshRunAfterHeadChanges,true);
  assert.equal(audit.snapshotSemantics.newHeadRequiresRevalidation,true);
  assert.equal(audit.releasePolicy.historicalCountsNotCurrent,true);
  assert.equal(scope.releaseGate,'HOLD_HUMAN');
  assert.equal(audit.snapshotSemantics.releaseGate,'HOLD_HUMAN');
  assert.match(scope.lastCompleteRuntimeAudit.auditedHeadSha,/^[a-f0-9]{40}$/);
  assert.equal(scope.lastCompleteRuntimeAudit.auditedHeadSha,audit.snapshotSemantics.lastReviewedSnapshot.sourceHeadSha);
  assert.equal(scope.lastCompleteRuntimeAudit.collisionPaths,audit.snapshotSemantics.lastReviewedSnapshot.collisions);
  assert.equal(scope.lastCompleteRuntimeAudit.duplicatePaths,audit.snapshotSemantics.lastReviewedSnapshot.duplicates);
  assert.equal(audit.snapshotSemantics.lastReviewedSnapshot.releaseAuthorized,false);
  assert.match(scope.currentAuthority,/every new task/i);
});

test('read-only branch auditor never persists git checkout credentials',()=>{
  const workflow=readFileSync('.github/workflows/ce-main-migration-audit.yml','utf8');
  assert.match(workflow,/persist-credentials:\s*false/);
  assert.doesNotMatch(workflow,/persist-credentials:\s*true/);
  assert.match(workflow,/permissions:\s*\n\s*contents:\s*read/);
});

test('historical population counts receipt-verified retired sources separately and fails closed on reappearance or wrong SHA',()=>{
 const sha='a'.repeat(40), main='b'.repeat(40);
 const declared=[{name:'archivamento',observedSha:sha},{name:'active',observedSha:main}];
 const heads=new Map([['main',main],['active',main]]);
 const ok=historicalMigrationSources(declared,heads,new Map([['archivamento',sha]]));
 assert.equal(ok.population.complete,true);
 assert.equal(ok.activeCount,1);
 assert.equal(ok.retired.size,1);
 assert.equal(ok.historicalObserved.length,2);
 assert.deepEqual(historicalMigrationSources(declared,heads,new Map()).population.missing,['archivamento']);
 assert.throws(()=>historicalMigrationSources(declared,heads,new Map([['archivamento',main]])),/HISTORICAL_SHA_MISMATCH/);
 assert.throws(()=>historicalMigrationSources(declared,new Map([...heads,['archivamento',sha]]),new Map([['archivamento',sha]])),/REAPPEARED/);
 assert.throws(()=>historicalMigrationSources(declared,heads,new Map([['wutrib/test',sha]])),/INVALID_RETIRED_SOURCE/);
 assert.equal(historicalMigrationSources(declared,new Map([...heads,['unexpected',main]]),new Map([['archivamento',sha]])).population.complete,false);
});

test('current CE cohort is separately versioned and cannot absorb WU-TRIB or unknown refs',()=>{
 const sha='a'.repeat(40);
 const cohort={protocol:'CE.BRANCH.COHORT.v1',main_sha:sha,counts:{ce:2},branches:[{name:'archivamento',sha},{name:'new-ce',sha}]};
 const current=currentMigrationScope(cohort,manifest);
 assert.equal(current.branches.length,2);
 assert.equal(current.branches[1].category,'UNCLASSIFIED_HOLD');
 assert.equal(current.branches[0].status,null);
 const pop=historicalMigrationSources(current.branches,new Map([['main',sha],['archivamento',sha],['new-ce',sha],['unknown',sha]]),new Map());
 assert.deepEqual(pop.population.untracked,['unknown']);
 assert.equal(pop.population.complete,false);
 const wrong=structuredClone(cohort);wrong.branches[1].name='wutrib/test';
 assert.throws(()=>currentMigrationScope(wrong,manifest),/INVALID_CURRENT_SOURCE/);
 const dup=structuredClone(cohort);dup.branches[1].name='archivamento';
 assert.throws(()=>currentMigrationScope(dup,manifest),/INVALID_CURRENT_SOURCE/);
});

test('explicit absent pins are not retirements and outside probes cannot drift',()=>{
 const a='a'.repeat(40),b='b'.repeat(40);
 const declared=[{name:'missing',observedSha:a},{name:'active',observedSha:b}];
 const cohort={ref_exceptions:{protocol:'CE.BRANCH.REF_EXCEPTION.v1',absent_sha_pinned:[{branch:'missing',source_sha:a,remote_ref_absent:true,retirement:false}],live_outside_cohort:[{branch:'probe',sha:b}]}};
 const heads=new Map([['main',b],['active',b],['probe',b]]);
 const ok=reconcileMigrationExceptions(cohort,declared,heads,new Map());
 assert.equal(ok.absent.get('missing'),a);assert.equal(ok.outside.get('probe'),b);
 assert.equal(ok.heads.has('probe'),false);assert.equal(heads.has('probe'),true);
 assert.equal(historicalMigrationSources(declared,ok.heads,ok.absent).population.complete,true);
 assert.throws(()=>reconcileMigrationExceptions(cohort,declared,new Map([...heads,['missing',a]]),new Map()),/REAPPEARED/);
 assert.throws(()=>reconcileMigrationExceptions(cohort,declared,new Map([...heads,['probe',a]]),new Map()),/OUTSIDE_REF_DRIFT/);
 assert.throws(()=>reconcileMigrationExceptions(cohort,declared,heads,new Map([['missing',a]])),/INVALID_ABSENT_PIN/);
 const wrong=structuredClone(cohort);wrong.ref_exceptions.absent_sha_pinned[0].source_sha=b;
 assert.throws(()=>reconcileMigrationExceptions(wrong,declared,heads,new Map()),/INVALID_ABSENT_PIN/);
});
