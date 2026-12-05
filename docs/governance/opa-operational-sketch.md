# Esboço de integração OPA operacional (candidato)

Status: CANDIDATE. Não ativado.

## Objetivo
Definir o caminho mínimo para substituir a decisão fail-closed em TypeScript por uma consulta real ao OPA, mantendo o Kernel inalterado até a homologação.

## Requisitos propostos
1. Serviço OPA em container isolado (não exposto publicamente).
2. Bundle de políticas assinado e versionado.
3. Endpoint de decisão `POST /v1/data/kernel/admission`.
4. Timeout curto e fail-closed em caso de indisponibilidade.
5. Evidência de cada decisão persistida em `policy_decision`.
6. Revisão independente antes de qualquer promoção.

## Limitações desta entrega
- Não inicia serviço.
- Não altera `kernel-admit.ts`.
- Não autoriza produção.

Este documento serve apenas como base para a próxima etapa de implementação.
