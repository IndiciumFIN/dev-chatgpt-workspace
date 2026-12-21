# R02 — Revisão de branches e fórmulas

Base da comparação em main em 21/12/2026 — 4ce56b87d8120bc54769373ff69789cd3b966b5b. As contagens de commits e arquivos vêm da comparação do GitHub entre essa base e cada ponta. A contagem de arquivos mede o diff a partir do ancestral comum. Nenhum registro autoriza exclusão.

| PR | Branch | Ponta | À frente | Atrás | Arquivos |
|---|---|---|---:|---:|---:|
| #296 | feat/utc024-contratos-consolidados | 5e02aa1be80e5a19297975f5f3078ee7773bb0c7 | 1 | 7 | 5 |
| #297 | feat/utc024-mais-ferramentas | 8f8fc9b082e1be114387731db236019389e74139 | 1 | 7 | 4 |
| #298 | feat/utc024-lote-2 | e881ff68ef699bc733dd94cb9efbb95eeab80646 | 1 | 7 | 4 |
| #299 | feat/utc024-lote-3 | 84316aa145629ee041214d526db5cffe920ab053 | 1 | 7 | 4 |
| #300 | feat/utc024-consolidado-final | 331455145492e1dc3ee9ac9cd65b78c38d48a3b9 | 0 | 6 | 0 |
| #301 | feat/resultado-contrato-vivo | 1cb4b8aa6364b84ebad62ef13314f5c681196b6a | 1 | 7 | 2 |
| #302 | feat/interpretacao-contrato-vivo | 097da5183791f7100e9f8cdb1a462aa63c5933ed | 1 | 7 | 2 |
| #303 | feat/efx-consolidacao-integral | ab30ef9f0b1d71345a3cc5b459773efb496afb15 | 9 | 5 | 9 |

## Decisões propostas

- #296 a #299 permanecem em revisão. A união das chaves de formulaContracts cobre as mesmas 63 chaves da base. Nenhum diff altera o registro executável formulas.ts. Conservar as variantes de campos e vetores, além da mudança em PENDENCIAS.md da #296, até reconciliação por conteúdo.
- #300 foi integrada e não tem commits exclusivos. Conferir elegibilidade e emitir recibo conforme audit/branch-retirement antes de qualquer retirada.
- #301 e #302 fornecem, respectivamente, contratos de resultado e interpretação para 12 identificadores cada. Os quatro arquivos são textualmente iguais aos da #303. Os dois testes candidatos passaram isoladamente em Node 24.24.0. Escolher uma única origem para integração e preservar as duas evidências.
- #303 continua em rascunho. O CLI reaproveita o desenho do inventário desta ponta. Seu CSV anterior usa outra base e não deve substituir um inventário atualizado. Manter as faixas clínicas candidatas fora do runtime.

## Evidência por fórmula

[Reconciliação](formulas.csv) compara por slug os objetos exportados nas PRs #296 a #299 com a base. Cada entrada de changed_fields_by_pr identifica a PR e a propriedade cujo valor serializado difere. Foram encontrados 25 slugs com diferenças, incluindo 14 conjuntos de campos de entrada divergentes na #298. input_mismatches conta vetores cujas chaves ordenadas diferem de input_field_refs. São 20 vetores em dez contratos. Os indicadores de resultado e interpretação medem presença por slug. Nenhum deles atesta adequação clínica.

## Operação

Execute `python3 scripts/ce-artifact-inventory.py HEAD > inventory.jsonl` na raiz. Acrescente `--history` num clone completo para obter a última mudança por caminho na cadeia do primeiro pai, sem inferir criação por renomeação. O inventário lê objetos Git em lote, sem modificar o checkout. Binários, links, submódulos e blobs acima de 2 MB ficam sem análise. A extração estática é parcial. Uma referência sem destino resolvido ou a ausência de consumidores não comprova obsolescência.

O registro de decisões é um JSONL separado por revisão, mantido em ordem de inclusão. Cada evento contém id único, path, baseline, oid, reviewer, reason, evidence e decision (KEEP, REVISE ou HOLD). Use `--reviews decisoes.jsonl` para reproduzir o histórico. O último evento determina o estado. Eventos que não correspondem à revisão interrompem a leitura. Sem evento, o estado é PENDING. A ferramenta não assina decisões nem altera os arquivos avaliados.

