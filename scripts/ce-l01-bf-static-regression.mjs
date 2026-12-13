import {spawnSync} from 'node:child_process';
const files=["scripts/check-context-invariants.mjs","scripts/audit-navigation-contracts.mjs","scripts/test-locale-registry.mjs","scripts/test-country-icon-evidence.mjs","scripts/test-country-icon-a11y.mjs","scripts/test-focus-colors-i18n.mjs"];
let failed=0;
for(const file of files){console.log('BEGIN '+file);const r=spawnSync(process.execPath,[file],{stdio:'inherit',timeout:60000,env:{PATH:process.env.PATH||'',CI:'true'}});console.log('RESULT '+file+' '+(r.status===0?'PASS':'FAIL'));if(r.status!==0)failed++;}
console.log('TOTAL '+(files.length-failed)+'/'+files.length);if(failed)process.exitCode=1;
