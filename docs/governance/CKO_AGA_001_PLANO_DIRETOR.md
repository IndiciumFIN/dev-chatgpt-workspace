# CKO-AGA-001 — Plano diretor consolidado
Versão 0.2.0-draft | 2026-12-21 | HOLD_REVIEW
Baseline: a2ebc5b5f11d9ddc0d5f9a83451a105ca72817de

## Autoridade e escopo
Main é a única autoridade. Proposta de alteração explícita do WORKSPACE.md: permitir branches temporárias vinculadas a grupos e atividades, PRs exclusivamente para main, empilhamento lógico por dependências, sem force push ou bypass. Preservar isolamento EFX, dados de produção, licenças e evidências. Nenhuma implantação, exclusão ou DDL remoto nesta fase. Reconciliar políticas existentes antes de ativar.

## Backlog e pilhas
Cada item é uma entrega verificável; PRs podem agrupar itens coesos. Todas as bases são main; dependentes ficam draft/HOLD até predecessoras verificadas. Atualizar via merge da main sem reescrever histórico.
- G01 P01 inventário normativo; P02 scripts/workflows; P03 metamodelos/registros; P04 arquitetura; P05 revisão do plano.
- G07 P31 política branches; P32 gestão refs; P33 PRs; P34 pós-merge; P35 exclusão; P36 concorrência. Revisar após G01 e antes de implantação.
- G02 P06 baseline; P07 metadados; P08 schemas; P09 decisões/destinos; P10 ledger/pós-validação.
- G03 P11 inventário; P12 classificação; P13 duplicidades; P14 dependências; P15 normalização; P16 M3–M0/dicionários; P17 remediação; P18 orquestrador.
- G04 P19 unitários; P20 integração; P21 adversariais; P22 concorrência/rollback; P23 dry-run real; P24 revisão independente.
- G05 P25 Actions leitura; P26 primeira auditoria; P27 remediação autorizada; P28 continuidade.
- G06 P29 reconciliação final; P30 manutenção.
Dependências entre grupos: G01 -> G07 -> G02 -> G03 -> G04 -> G05 -> G06. Revisar DAG antes de execução.

## Registro mestre
Enumerar todos os arquivos e diretórios, branches, PRs e ocorrências por SHA fixado; registrar caminho, modo, tamanho, hash, identidade, tipo, versão, domínio, owner, direitos, autoridade, dependências, consumidores, evidências, avaliação, decisão, destino, hash final, commit, testes e aprovação. Campos desconhecidos ficam nulos/HOLD. Separar identidade, ocorrência, versão, relação, avaliação, decisão, ação, destino, evidência e verificação. Registro inicial imutável; ledger append-only; reconciliação final inicial + inclusões - exclusões; movimentos sem efeito líquido. Registrar artefatos gerados pelo próprio motor como delta; não exigir autorreferência ao SHA do próprio commit.
Estados DISCOVERED REGISTERED CLASSIFIED ASSESSED DECIDED AUTHORIZED EXECUTED VERIFIED RECONCILED SEALED; HOLD FAILED ROLLED_BACK SUPERSEDED. Decisões KEEP UPDATE RENAME MOVE MERGE SPLIT NORMALIZE RESTORE REPLACE DELETE CREATE HOLD.

## Motor e normalização
Evoluir scripts/ce-artifact-inventory.py e testes existentes; reutilizar ce-cross-reconcile e ce-branch-closure. Modos self-test/audit/plan/apply/verify, checkpoints, idempotência, limites de tentativas, detecção de progresso e rollback. Analisar tabelas estruturais, M3–M0, dicionários, ontologias, contratos, SQL, código, documentação, políticas, testes, workflows, i18n, DS, quarentena e dependências. 1FN–6FN e BCNF quando aplicáveis, com chaves e dependências funcionais/multivalor/junção comprovadas; JSONB não implica violação. Não reescrever migrations históricas. Duplicidade de hash não autoriza exclusão. Revisar fontes OMG MOF/OCL, ISO 11179, 25010/25012/25024, 12207, 15288, 42010, 29119, 27001/27002, 38500, 19011, 15489, 31000, 42001, 23894, NIST SSDF, SLSA, SPDX/CycloneDX, PROV-O e JSON Schema; não declarar conformidade sem fontes e evidência.

## Automação futura
GitHub Actions: validação, auditoria read-only, remediação restrita, fechamento e orquestração. Continuar por conclusão de etapa; schedule apenas recuperação; dispatch manual excepcional. Não depender de push por GITHUB_TOKEN. Permissões mínimas, ações fixadas por SHA, sem execução de código não confiável com token de escrita, concorrência por domínio e integração serializada. Proteger controles do próprio motor. Sem alteração de produção ou publicação clínica automática. IA opcional sem autoridade de aprovação.
Gate de implantação: revisão arquitetura/normas, contratos, testes unitários/integrados/adversariais, segurança, normalização, idempotência, concorrência, rollback, dry-run integral, revisão independente e autorização. Meta preliminar 500 casos, cobertura por risco prevalece.

## Fechamento de branches
PR merged não basta: confirmar SHA integrado, conteúdo e modos esperados, CI e regressão pós-merge, consumidores, ausência de perda exclusiva, registro de destinos, evidências persistentes, autorização e HEAD da branch inalterado. Só então excluir ref temporária e verificar ausência. Não habilitar exclusão imediata pós-merge. Reutilizar CE.BRANCH.CLOSURE.v1; branches históricas exigem reconciliação própria.
PRs existentes #296–299 UTC024, #301 resultado, #302 interpretação, #303 EFX (isolado). Branch UTC024 consolidado-final sem PR aberta. Nenhuma elegível para exclusão apenas com inventário. Baseline candidato f144497e65a0a8946e2f7dc0da5716ffab01b0fe não integrado.
## Aceitação
100% universo reconciliado, destinos e evidências, nenhuma divergência sem justificativa, gates aprovados, nenhuma pendência crítica. HOLD quando faltar fonte ou julgamento especializado. Nenhum workflow ativado por este documento.
