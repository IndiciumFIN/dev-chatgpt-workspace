# Conectores terminológicos candidatos (fail-closed)

Todos os conectores abaixo retornam evidência mesmo na falha e **não** promovem validadores para `EXECUTED_VALIDATOR_IDS`.

| Arquivo | Terminologia | Status |
|---------|--------------|--------|
| ncm-connector.ts | NCM (Siscomex) | fail-closed |
| cid10-connector.ts | CID-10 (OMS / DATASUS) | fail-closed |
| cid11-connector.ts | CID-11 (OMS ICD API) | fail-closed (OAuth2 requerido) |
| loinc-connector.ts | LOINC (Regenstrief) | fail-closed |
| mesh-connector.ts | MeSH (NLM) | fail-closed |
| cvx-connector.ts | CVX (CDC) | fail-closed |
| catmat-connector.ts | CATMAT (Compras.gov.br) | fail-closed |

## Próximos passos comuns
1. Carregar snapshot oficial em ambiente isolado.
2. Registrar SHA-256 e release em `terminology.source_files`.
3. Popular `terminology.concepts`.
4. Substituir o fail-closed por lookup real.
5. Revisão independente antes de qualquer promoção ao Kernel.

Nenhuma base foi baixada e nenhum validador foi promovido nesta entrega.
