import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {matchesUIBlob} from "./ce-w26-grook-ui-u1-verify.mjs";
const path="src/components/site/shell.tsx";
const original="d3a24f6267a13bd2c0259a26d2017282f357fd1d";
const current=readFileSync(new URL("../"+path,import.meta.url));
const sha=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
test("W26 shell successor accepts only the pinned reversible label changes",()=>{
 assert.equal(sha(current),"5f29690ce19d08d31f1d6f5ff4c783896935f6f1");
 assert.equal(matchesUIBlob(path,original,current),true);
 assert.equal(matchesUIBlob(path,original,Buffer.concat([current,Buffer.from("\n")])),false);
 assert.equal(matchesUIBlob("src/styles.css",original,current),false);
 assert.equal(matchesUIBlob(path,"0".repeat(40),current),false);
});
