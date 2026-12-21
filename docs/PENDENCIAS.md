> Atualizacao 21/12/2026: PR consolidado UTC-024. Contratos declarados para dezenas de ferramentas (calculadoras e escalas). Homologacao humana pendente. Nao e release.

# Pendencias — branch-bibliotecas

**Análise independente:** 21/12/2026  
**Referência:** commit 8acc04e5 (40% documental)  
**Esta PR:** consolida os quatro PRs abertos (#296–#299) em um único conjunto de contratos.

> A lista só cresce quando algo está de fato por fazer. Se um gate passa, o item desaparece.

## Estado apurado

| Medida | Valor | Observação |
|---|---|---|
| GATE VERDE | **12** | Estável |
| UTC-024 | **Parcial** | Contratos declarados em lote consolidado |
| SCHEMA CKO IMPLEMENTADO | **0** | Nenhum schema integral |
| SCHEMA CKO AUSENTE | **41** | Confirmado |
| Completude geral estimada | **~40%** | Base documental; integração pendente |

## Priorização (pós-consolidação)

1. Merge deste PR consolidado
2. Substituir placeholders por campos clínicos reais
3. Instanciar ResultadoContrato e InterpretacaoContrato
4. Eliminar dependência do motor hardcoded
5. Homologação humana das fórmulas e vetores
6. Demais UTCs e schemas CKO

### md_gate CLOSED
Continua fechado por decisão. Nada vai a RELEASED.

**Próxima ação:** merge deste PR e validação pós-merge.
