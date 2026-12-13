# Validadores executados (item 3)

Este pacote propõe implementações reais para os validadores que hoje estão em `LEGACY_UNTRUSTED_VALIDATOR_IDS`.

## Princípios

- Nenhum validador retorna `true` incondicionalmente.
- Cada execução gera `evidenceRef` e `runRef` imutáveis.
- Terminologia (CID, LOINC, etc.) permanece **fail-closed** até que uma fonte de lookup revisada e homologada seja ligada.
- `schema_validator` e `human_review_validator` já têm lógica mínima verificável.
- Após revisão independente, os IDs que passarem podem ser movidos de `LEGACY_UNTRUSTED_VALIDATOR_IDS` para `EXECUTED_VALIDATOR_IDS` no `kernel-admit.ts`.

## Como integrar (proposta)

1. No ponto de admissão, chamar `getValidator(id)(input, { workOrderId })` em vez de confiar no boolean `passed` do banco.
2. Persistir o `evidenceRef` gerado.
3. Só admitir se o resultado do validador executado for `passed: true` **e** o receipt do `policy_bound_validator` estiver presente.

## Testes mínimos

Ver `registry.test.ts`.

## Status

- Implementação candidata (não promovida).
- Requer revisão independente antes de qualquer mudança no Kernel canônico.
- Não altera o serviço OPA nem o banco remoto.
