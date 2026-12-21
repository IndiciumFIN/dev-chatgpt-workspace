> Atualizacao 21/12/2026: UTC-024 parcialmente coberto para IMC, gotejamento, Braden, Morse, Apgar e Aldrete. FormulaContrato e ToolContrato instanciados com vetores. Homologacao humana continua obrigatoria. Nao e release.

# Pendencias — branch-bibliotecas

**Análise independente:** 21/12/2026  
**Última medição automática:** 2026-10-23 18:37Z  
**Reauditoria:** estado base de outubro confirmado; avanço real em UTC-024.

> A lista só cresce quando algo está de fato por fazer. Se um gate passa, o item desaparece.

## Estado apurado (atualizado 21/12/2026)

| Medida | Valor | Observação |
|---|---|---|
| GATE VERDE | **12** | Estável |
| GATE VERMELHO | **0** | Estável |
| DESVIO DE TEMPLATE | **5** | Confirmado |
| TEMPLATE SEM PAGINA | **8** | Confirmado |
| UTC EM ABERTO | **11** | UTC-024 parcialmente coberto |
| SCHEMA CKO IMPLEMENTADO | **0** | Nenhum schema integral |
| SCHEMA CKO AUSENTE | **41** | Confirmado |
| Completude geral estimada | **~38%** | Avanço no eixo formula/tool |

## Priorização

1. ~~UTC-024~~ **parcialmente coberto** (IMC, gotejamento, Braden, Morse, Apgar, Aldrete)
2. Estender padrão para mais ferramentas do site público
3. clinical_result + interpretation vivos
4. Verificadores ABNT e E2E
5. Demais templates e libraries

---

## Politica CKO

### UTC-024 — formula declarativa + test vectors
- **Estado:** PARCIALMENTE COBERTO
- **Detalhe:** FormulaContrato e ToolContrato vivos para IMC, gotejamento, Braden, Morse, Apgar e Aldrete. Vetores e gate de teste presentes. Homologação humana pendente.
- **Evidencia:** `src/lib/tools/formula-contracts.ts`, `formula-vectors.ts`, `tool-contracts.ts`, `formula-gate.test.ts`

### Demais UTCs
- Permanecem NAO COBERTO PELO GATE

### md_gate CLOSED
- Continua fechado por decisão. Nada vai a RELEASED.

---

**Próxima ação recomendada:** estender o mesmo padrão para as próximas ferramentas do site público e implementar clinical_result consumido.
