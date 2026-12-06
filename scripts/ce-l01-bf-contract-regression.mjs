import {spawnSync} from 'node:child_process';
const commands=[["audit:publication",[["scripts/check-local-publication.mjs"],["--experimental-strip-types","scripts/test-local-publication.mjs"]]],["audit:canonical",[["scripts/audit-canonical-bindings.mjs"]]],["audit:canonical:test",[["scripts/test-canonical-contracts.mjs"]]],["audit:surfaces:v2",[["scripts/audit-surface-bindings-v2.mjs"]]],["audit:surfaces:v2:test",[["scripts/test-surface-bindings-v2.mjs"]]]];
let failures=0;
for(const [name,steps] of commands){let pass=true;for(const args of steps){const r=spawnSync(process.execPath,args,{stdio:'inherit',timeout:90000,env:{PATH:process.env.PATH||'',CI:'true',GITHUB_ACTIONS:'true'}});if(r.status!==0){pass=false;break;}}console.log('RESULT '+name+' '+(pass?'PASS':'FAIL'));if(!pass)failures++;}
console.log('TOTAL '+(commands.length-failures)+'/'+commands.length);if(failures)process.exitCode=1;
