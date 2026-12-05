# Esboço de caminho de carga terminológica (candidato)

Status: CANDIDATE. Conectores fail-closed já presentes.

## Sequência proposta
1. Obter snapshot oficial e calcular SHA-256.
2. Registrar em `terminology.source_files`.
3. Popular `terminology.concepts` em ambiente isolado.
4. Substituir fail-closed do conector por lookup real.
5. Executar testes positivos e negativos.
6. Revisão independente antes de promover validador.

## Fontes
CID-10, CID-11, LOINC, MeSH, CVX, NCM, CATMAT.

## Limitações
- Nenhuma base foi carregada.
- Nenhum validador foi promovido.
- Não autoriza produção.
