# Plano de quarentena e eliminação de branches e artefatos (candidato)

Status: CANDIDATE. Não executa exclusões.

## Objetivo
Reduzir a fragmentação sem perda de histórico, movendo referências não integráveis para quarentena e definindo critérios de eliminação.

## Quarentena (sem duplicidade)
- Pasta lógica: `quarantine/` (registros apenas, sem cópia de código).
- Cada entrada registra: branch, SHA, motivo, data, responsável.
- Não cria cópia do conteúdo; apenas referencia o SHA existente.

## Critérios de eliminação futura
1. Branch sem commits exclusivos em relação à main por > 90 dias.
2. Artefato sem referência em CI, testes ou documentação ativa.
3. Diff residual documentado e revisado independentemente.
4. Evidência de que o histórico permanece recuperável via SHA.

## Sequência
1. Registrar branches não mergeáveis em `registers/governance/quarantine/`.
2. Revisão independente do registro.
3. Somente então considerar exclusão remota das referências.

## Limitações
Este plano não exclui branches nem artefatos. Serve apenas como base para decisão.
