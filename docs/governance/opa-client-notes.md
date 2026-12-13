# Notas do cliente OPA candidato

O arquivo `src/lib/opa/opa-client-candidate.ts` fornece a forma tipada da consulta de admission.

- Retorna `FAIL_CLOSED_NO_ENDPOINT` até que um endpoint real seja configurado.
- Não altera o caminho de admission do Kernel.
- Ativação futura exige: endpoint isolado, bundle assinado, timeout ≤ 200 ms e revisão independente.
