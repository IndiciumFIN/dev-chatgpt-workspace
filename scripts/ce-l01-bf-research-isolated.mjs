import {mkdtempSync, mkdirSync, copyFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=mkdtempSync(join(tmpdir(),'ce-research-'));
try {
 const source='_quarantine/ce/kernel/research-pr38/scripts/';
 mkdirSync(join(root,'scripts'),{recursive:true});
 mkdirSync(join(root,'src/components/research'),{recursive:true});
 for(const f of ['research-supabase-bridge.mjs','research-supabase-bridge.test.mjs']) copyFileSync(source+f,join(root,'scripts',f));
 copyFileSync('src/components/research/research-hub.tsx',join(root,'src/components/research/research-hub.tsx'));
 const result=spawnSync(process.execPath,['--test',join(root,'scripts/research-supabase-bridge.test.mjs')],{stdio:'inherit',env:{PATH:process.env.PATH||''}});
 assert.equal(result.status,0,'Research bridge historical suite against canonical UI failed');
} finally {rmSync(root,{recursive:true,force:true});}
