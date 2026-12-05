# Esboço de normativo de backup e restauração (candidato)

Status: CANDIDATE. Não homologado.

## Referências
- ISO/IEC 27001:2022 A.8.13 (Backup)
- ISO/IEC 27031 (Continuidade de TI)
- NIST SP 800-34 (Contingency Planning)

## Critérios objetivos
| Critério | Alvo | Evidência exigida |
|------------|------|-------------------|
| RPO | ≤ 24 h | Log de backup com timestamp |
| RTO | ≤ 4 h | Registro de teste de restauração |
| Retenção diária | 30 dias | Inventário de arquivos |
| Retenção semanal | 90 dias | Inventário de arquivos |
| Teste de restauração | Trimestral | Ata assinada + hash do dump restaurado |
| Criptografia | Em trânsito e em repouso | Configuração do armazenamento |

## Papéis
- Responsável pela recuperação: Operador
- Aprovador do teste: Administrador
- Consulta: Revisor

## Limitações
Não implementa backup. Não autoriza produção.
