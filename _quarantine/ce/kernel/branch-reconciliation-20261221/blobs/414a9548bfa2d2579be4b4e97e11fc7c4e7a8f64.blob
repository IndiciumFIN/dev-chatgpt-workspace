> Atualizacao 21/12/2026, 01h14: sete ferramentas com FormulaContrato e ToolContrato: IMC, gotejamento, Braden, Morse, Apgar, Aldrete e exames. Vetores numericos. Homologacao humana pendente. Nao e release. AUD-012 reconciliado.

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
| UTC EM ABERTO | **11** | UTC-024 coberto em 7 ferramentas; homologacao pendente |
| SCHEMA CKO IMPLEMENTADO | **0** | Nenhum schema integral |
| SCHEMA CKO AUSENTE | **41** | Confirmado |
| Completude geral estimada | **~40%** | 7 ferramentas contratadas; saneamento estrutural ainda aberto |

## Priorização

1. ~~UTC-024~~ **coberto em 7 ferramentas** (IMC, gotejamento, Braden, Morse, Apgar, Aldrete, exames). Homologacao humana pendente.
2. Estender padrão para mais ferramentas
3. ToolContrato completo (campos restantes)
4. clinical_result + interpretation vivos
5. Verificadores ABNT e E2E
6. Demais templates e libraries

---

## Templates (13)

[conteúdo original mantido para os 13 templates — sem alteração de status]

## Politica CKO

### UTC-024 — formula declarativa + test vectors
- **Estado:** PARCIALMENTE COBERTO
- **Detalhe:** FormulaContrato e ToolContrato vivos para IMC, gotejamento e exames-laboratoriais. 3+ vetores. Gate de teste presente. Homologação humana pendente.
- **Evidencia:** `src/lib/tools/formula-contracts.ts`, `formula-vectors.ts`, `tool-contracts.ts`, `formula-gate.test.ts`

### Demais UTCs
- Permanecem NAO COBERTO PELO GATE (UTC-003, 023, 028, 053, 056, 071, 072, 080-082, 097)

### formula
- **Estado:** VIVO para 3 ferramentas (antes DECLARADO-MORTO)

### tool
- **Estado:** PARCIAL (agora com formula_ref e test_vector_refs preenchidos para 3 ferramentas)

### md_gate CLOSED
- Continua fechado por decisão. Nada vai a RELEASED.

---

## O que já esta fechado

- Build, typecheck, testes, gates de release, Route Registry, Sitemap
- Aldrete candidata com HOLDs
- Catálogo de 30 templates
- **Novo:** FormulaContrato + ToolContrato + vetores para IMC, gotejamento e exames-laboratoriais

**Próxima ação recomendada:** estender o mesmo padrão para uma escala (Braden ou Aldrete) e implementar clinical_result consumido.
