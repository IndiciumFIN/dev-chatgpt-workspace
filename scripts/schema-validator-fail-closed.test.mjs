import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("BL-013 never approves structural similarity without a trusted schema engine", () => {
  const code = `
    import assert from 'node:assert/strict';
    import { validateApprovedSchema } from './src/lib/validators/schema-validator.ts';
    const schema = {type:'object',required:['id'],properties:{id:{type:'string'}}};
    for (const input of [{},{schema},{schema,data:null},{schema,data:1},{schema:[],data:{}},{schema,data:{}},{schema,data:{id:3}},{schema,data:{id:'valid'}}]) {
      assert.equal((await validateApprovedSchema(input)).passed,false);
    }
  `;
  execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", code], {stdio:"pipe"});
});
