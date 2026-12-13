import assert from "node:assert/strict";
import test from "node:test";
import { metamodel } from "./metamodel.ts";

test("metamodel process não duplica entidades do kernel", () => {
  const entities = metamodel.process.map((item) => item.entity);
  const kernelOnes = entities.filter((e) =>
    e === "kernel_order" || e === "kernel_order_policy" || e === "kernel_validator",
  );
  assert.equal(kernelOnes.length, 3, "deve haver exatamente uma entrada de cada entidade do kernel");
  assert.equal(new Set(kernelOnes).size, 3);
});
