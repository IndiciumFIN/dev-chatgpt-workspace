import {readFileSync} from 'node:fs';
import {assessCandidate} from '../evidence-gate.mjs';
export const contract=Object.freeze(JSON.parse(readFileSync(new URL('./contract.json',import.meta.url),'utf8')));
export const evaluate=(evidence)=>assessCandidate(contract,evidence);
