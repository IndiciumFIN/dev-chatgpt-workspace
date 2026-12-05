# Esboço operacional de classificação LGPD (candidato)

Status: CANDIDATE. Baseado na migration 0061 (ainda não aplicada).

## Classificações propostas
- publico
- interno
- dado_pessoal
- dado_sensivel
- nao_aplicavel

## Requisitos
1. Coluna `privacy_classification` em `schema_column`.
2. Mapeamento de colunas sensíveis antes de qualquer carga.
3. Mascaramento em ambientes de teste.
4. Procedimento de atendimento a direitos do titular documentado.
5. Revisão independente antes de uso operacional.

## Limitações
- Não aplica migration.
- Não classifica dados reais.
- Não autoriza produção.
