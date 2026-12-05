# Esqueleto de implementação — NCM (candidato)

## Arquivos
- `migrations/candidate/0060_terminology_governance.sql` — schema `terminology` com tabelas de governança mínimas.
- `src/lib/validators/connectors/ncm-connector.ts` — conector fail-closed.

## Comportamento
- Migration é candidata. Não aplicar no banco remoto.
- Conector sempre falha fechado enquanto a fonte não estiver carregada com hash e release.
- Gera `evidenceRef` e `runRef` mesmo na falha.
- Não altera `kernel-admit.ts` nem promove `ncm_validator`.

## Próximos passos
1. Carregar snapshot do JSON público do NCM em ambiente isolado.
2. Registrar SHA-256 em `terminology.source_files`.
3. Popular `terminology.concepts` a partir do snapshot.
4. Trocar o fail-closed do conector por lookup real.
5. Revisar independente antes de qualquer promoção ao Kernel.
