# Validadores candidatos — fronteira fail-closed

O registry não é uma autoridade de admissão. Todos os nove IDs permanecem candidatos e retornam `passed: false` até integração de dependências confiáveis. Os identificadores de diagnóstico não são recibos imutáveis de aprovação.

- Schema: requer resolução de contrato canônico versionado e engine JSON Schema compatível, com testes negativos.
- Revisão humana: BL-014 existe em `human-review-validator.ts`; exige repositório confiável no servidor, nunca um repositório ou boolean fornecido pelo payload.
- Terminologia: requer fontes revisadas e evidências verificáveis.

A allowlist de `kernel-admit.ts` não foi alterada. Não há autorização de publicação, alteração de banco ou promoção de IDs. Testes de fronteira executados pelo runner `scripts/validator-registry-boundary.test.mjs`. Pendências rastreadas em #277.
