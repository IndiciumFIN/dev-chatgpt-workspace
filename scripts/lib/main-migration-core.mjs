/** Deterministic, read-only branch-file conflict helpers. No merges or writes. */
export const MIGRATION_SOURCE_TYPES = new Set([
  'historical','audit','backup','product','editorial','unrelated','governance-ui','header-ui',
  'i18n','integration','import-cko','planning','admin-preview','simulados','content-library'
]);

export function validateMigrationManifest(manifest) {
  const errors = [];
  if (manifest?.recordId !== 'CE-MAIN-CANONICAL-MIGRATION-SCOPE-20261031') errors.push('RECORD_ID');
  if (manifest?.releaseGate !== 'HOLD_HUMAN') errors.push('RELEASE_GATE');
  if (!Array.isArray(manifest?.branches)) errors.push('BRANCH_LIST_MISSING');
  else {
    if (manifest.branches.length < 1 || manifest.sourceBranchesCount !== manifest.branches.length) errors.push('SOURCE_COUNT_MISMATCH');
    if (new Set(manifest.branches.map(b => b.name)).size !== manifest.branches.length) errors.push('DUPLICATE_BRANCH');
    for (const b of manifest.branches) {
      if (typeof b.name !== 'string' || !/^[a-zA-Z0-9._/-]+$/.test(b.name) || b.name === 'main') errors.push('BAD_BRANCH_NAME');
      if (!MIGRATION_SOURCE_TYPES.has(b.category)) errors.push('UNKNOWN_CATEGORY');
      if (!['behind','ahead','diverged','no_common_ancestor'].includes(b.status)) errors.push('BAD_STATUS');
    }
  }
  return [...new Set(errors)];
}
/** Fail closed if the live remote branch universe is not exactly the declared one. */
export function reconcileBranchPopulation(expectedNames, observedNames) {
  if (!Array.isArray(expectedNames) || !Array.isArray(observedNames)) throw Error('INVALID_BRANCH_POPULATION');
  const valid = names => names.every(name => typeof name === 'string' && name.length > 0 && name !== 'main');
  if (!valid(expectedNames) || !valid(observedNames)) throw Error('INVALID_BRANCH_POPULATION');
  const expected = new Set(expectedNames), observed = new Set(observedNames);
  const duplicateExpected = expected.size !== expectedNames.length;
  const duplicateObserved = observed.size !== observedNames.length;
  return {
    expected: expectedNames.length,
    observed: observedNames.length,
    missing: [...expected].filter(name => !observed.has(name)).sort(),
    untracked: [...observed].filter(name => !expected.has(name)).sort(),
    duplicates: duplicateExpected || duplicateObserved,
    complete: !duplicateExpected && !duplicateObserved &&
      expected.size === observed.size && [...expected].every(name => observed.has(name))
  };
}

export function parseTree(text) {
  const files = new Map();
  for (const line of text.split('\0')) {
    if (!line) continue;
    const separator = line.indexOf('\t');
    if (separator < 0) throw Error('MALFORMED_LS_TREE');
    const metadata = line.slice(0, separator).split(' ');
    if (metadata.length !== 3 || metadata[1] !== 'blob' || !/^[a-f0-9]{40,64}$/.test(metadata[2])) continue;
    files.set(line.slice(separator+1), metadata[2]);
  }
  return files;
}
export function parseNameStatus(text) {
  const chunks = text.split('\0').filter(Boolean);
  const result = [];
  for(let i=0;i<chunks.length;){
    const status = chunks[i++];
    if(!/^[MADTCURX][0-9]*$/.test(status)) throw Error('BAD_GIT_DIFF_STATUS:'+status);
    const path = chunks[i++];
    if(!path) throw Error('BAD_GIT_DIFF_PATH');
    if(status[0] === 'R' || status[0] === 'C'){
      const to = chunks[i++];if(!to)throw Error('BAD_GIT_RENAME');
      result.push({status:status[0],path:to,previousPath:path});
    }else result.push({status:status[0],path});
  }
  return result;
}
export function classifyCandidateRisk(path) {
  const s=path.toLowerCase();
  // 8k+ pages are SOURCE CORPUS, not disposable build artifacts. Keep fully
  // traceable in quarantine until lineage, licensing, dedup and clinical checks.
  if(s.startsWith('artifacts/fonte/corpus/')) return 'SOURCE_CORPUS_HOLD';
  if(s.startsWith('artifacts/.tmp/') || s==='.node_modules.lock') return 'TEMP_ARTIFACT_QUARANTINE';
  if(s.startsWith('artifacts/')) return 'AUDIT_ARTIFACT_REVIEW';
  if(s.startsWith('imports/')) return 'SOURCE_IMPORT_HOLD';
  if(s.startsWith('bibliotecas-corpus/')) return 'SOURCE_LIBRARY_HOLD';
  if(s==='package.json'||s==='package-lock.json') return 'SECURITY_HOLD';
  if(/(?:^|\/)(?:migrations?|supabase|drizzle|prisma)(?:\/|$)|\.sql$/.test(s))return 'DATABASE_HOLD';
  if(/(?:^|\/)(?:auth|security|kernel|permissions?|secrets?)(?:\/|$)|(?:^|\/)(?:\.env|\.github\/workflows)/.test(s))return 'SECURITY_HOLD';
  if(/(?:^|\/)(?:cko|clinical|nanda|nic|noc|cofen|coren|medicamentos?|protocolos?|normativos?)(?:\/|$)/.test(s))return 'CLINICAL_HOLD';
  if(/(?:^|\/)(?:locales?|i18n|translations?|idiomas?)(?:\/|$)/.test(s))return 'I18N_VALIDATE';
  return 'CANDIDATE_REVIEW';
}
/**
 * candidateByBranch: [{ branch, paths:[{path,blob,status,alreadyInMain,risk}] }]
 * Conflicts are by different blob hash, not filename alone.
 */
export function detectMainMigrationCollisions(candidateByBranch) {
  const paths = new Map();
  for(const group of candidateByBranch){
    for(const entry of group.paths){
      if(entry.alreadyInMain)continue;
      const values = paths.get(entry.path) ?? [];
      values.push({branch:group.branch,blob:entry.blob ?? null,status:entry.status,risk:entry.risk});
      paths.set(entry.path,values);
    }
  }
  const collisions = [];
  const duplicates = [];
  for(const [path,sources] of paths){
    if(sources.length < 2)continue;
    const unique=new Set(sources.map(x=>x.blob??'DELETED'));
    (unique.size>1?collisions:duplicates).push({path,sources});
  }
  return {collisions:collisions.sort((a,b)=>a.path.localeCompare(b.path)),duplicates:duplicates.sort((a,b)=>a.path.localeCompare(b.path)),distinctPaths:paths.size};
}

/** Only accept already-verified technical retirement records, not mere absent refs.
 * The caller MUST validate the ledger and receipt hashes and check Git ancestry.
 */
export function historicalMigrationSources(expectedBranches, remoteHeads, verifiedRetired) {
  const declared=new Map(expectedBranches.map(b=>[b.name,b]));
  if(declared.size!==expectedBranches.length)throw Error('DUPLICATE_HISTORICAL_SOURCE');
  const retired=new Map();
  for(const [name,sha] of verifiedRetired){
    if(!/^[a-f0-9]{40}$/.test(sha)||name==='main'||name.startsWith('wutrib/'))throw Error('INVALID_RETIRED_SOURCE');
    if(remoteHeads.has(name))throw Error('RETIRED_SOURCE_REAPPEARED:'+name);
    if(!declared.has(name))continue;
    if(declared.get(name).observedSha!==sha)throw Error('HISTORICAL_SHA_MISMATCH:'+name);
    retired.set(name,sha);
  }
  const active=[...remoteHeads.keys()].filter(name=>name!=='main');
  const historicalObserved=[...active,...retired.keys()];
  const population=reconcileBranchPopulation([...declared.keys()],historicalObserved);
  return {retired,population,activeCount:active.length,historicalObserved};
}

/** Current CE scope is explicitly versioned; historical scope is not live authority. */
export function currentMigrationScope(cohort, historical) {
  if(cohort?.protocol!=='CE.BRANCH.COHORT.v1'||!Array.isArray(cohort.branches)||
     !Number.isSafeInteger(cohort.counts?.ce)||cohort.counts.ce!==cohort.branches.length||
     !/^[a-f0-9]{40}$/.test(cohort.main_sha))throw Error('INVALID_CURRENT_COHORT');
  const seen=new Set(), old=new Map(historical.branches.map(b=>[b.name,b]));
  const branches=cohort.branches.map(row=>{
    if(typeof row.name!=='string'||!row.name||row.name==='main'||row.name.startsWith('wutrib/')||
       seen.has(row.name)||!/^[a-f0-9]{40}$/.test(row.sha))throw Error('INVALID_CURRENT_SOURCE');
    seen.add(row.name);
    return {name:row.name,observedSha:row.sha,category:old.get(row.name)?.category??'UNCLASSIFIED_HOLD',status:null};
  });
  return {branches,mainSha:cohort.main_sha};
}

// Explicitly retained unretired sources and named live probes are not retirements.
export function reconcileMigrationExceptions(cohort,declared,remoteHeads,verifiedRetired){
 const raw=cohort.ref_exceptions;
 const heads=new Map(remoteHeads), absent=new Map(), outside=new Map();
 if(raw===undefined)return {heads,absent,outside};
 if(raw?.protocol!=='CE.BRANCH.REF_EXCEPTION.v1'||!Array.isArray(raw.absent_sha_pinned)||!Array.isArray(raw.live_outside_cohort))throw Error('INVALID_REF_EXCEPTIONS');
 const sources=new Map(declared.map(row=>[row.name,row.observedSha]));
 for(const row of raw.absent_sha_pinned){
  const name=row.branch,sha=row.source_sha;
  if(!sources.has(name)||sources.get(name)!==sha||!/^[a-f0-9]{40}$/.test(sha)||verifiedRetired.has(name)||absent.has(name)||row.remote_ref_absent!==true||row.retirement!==false)throw Error('INVALID_ABSENT_PIN:'+name);
  if(heads.has(name))throw Error('ABSENT_SOURCE_REAPPEARED:'+name);
  absent.set(name,sha);
 }
 for(const row of raw.live_outside_cohort){
  const name=row.branch,sha=row.sha;
  if(typeof name!=='string'||!name||name==='main'||name.startsWith('wutrib/')||sources.has(name)||outside.has(name)||!/^[a-f0-9]{40}$/.test(sha))throw Error('INVALID_OUTSIDE_PIN:'+name);
  if(heads.get(name)!==sha)throw Error('OUTSIDE_REF_DRIFT:'+name);
  outside.set(name,sha);heads.delete(name);
 }
 return {heads,absent,outside};
}
