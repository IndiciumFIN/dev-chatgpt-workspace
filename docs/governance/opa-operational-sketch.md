# Esboço de integração OPA operacional (candidato)

Status: CANDIDATE. Não ativado.

## Referências
- Open Policy Agent docs (v0.70+)
- Rego language specification

## Critérios de aceitação
1. Serviço OPA responde em ≤ 50 ms p95 para decisão de admission.
2. Bundle assinado com SHA-256 verificável.
3. Timeout de 200 ms resulta em fail-closed.
4. Toda decisão gera evidência em `policy_decision` com `decision_id`.
5. Revisão independente aprovada antes de qualquer troca do caminho TypeScript.

## Limitações
Não inicia serviço. Não altera `kernel-admit.ts`.
