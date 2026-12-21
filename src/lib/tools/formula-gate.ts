import { formulas } from "@/lib/tools/formulas";
import { formulaContracts } from "@/lib/tools/formula-contracts";
import { formulaVectors } from "@/lib/tools/formula-vectors";

export function formulaContractCoverage() {
  const slugs = Object.keys(formulaContracts);
  const covered = slugs.filter((slug) => typeof formulas[slug] === "function");
  const vectored = slugs.filter((slug) => formulaVectors.some((vector) => vector.slug === slug));
  const missingVectors = slugs.filter((slug) => !formulaVectors.some((vector) => vector.slug === slug));
  if (missingVectors.length) throw new Error(`UTC-024: formula sem vetor: ${missingVectors.join(", ")}`);
  return { declared: slugs.length, covered: covered.length, vectored: vectored.length };
}

export function runFormulaVectors() {
  const failures: string[] = [];
  for (const vector of formulaVectors) {
    const result = formulas[vector.slug]?.(vector.input);
    if (!result || !("outputs" in result)) {
      failures.push(`${vector.id}: sem saida`);
      continue;
    }
    for (const [key, expected] of Object.entries(vector.output)) {
      const got = result.outputs[key];
      if (typeof got !== "number" || Math.abs(got - expected) > 0.001) {
        failures.push(`${vector.id}: ${key} esperado ${expected}, obtido ${got}`);
      }
    }
  }
  return { total: formulaVectors.length, failures };
}
