# CE-004 — Notas de integração do SEO canônico

Status: CANDIDATE.

## Objetivo
Aplicar o helper `buildStructuredMeta` às rotas existentes do TanStack Router e corrigir `languageLinks` / `hreflang` com base nas traduções publicadas.

## Passos restantes
1. Identificar rotas públicas que usam `head`.
2. Substituir meta manuais pelo retorno de `buildStructuredMeta`.
3. Garantir `hrefLang` e `canonical` consistentes.
4. Integrar o pacote ZIP Lote 01 quando disponível.
5. Executar testes E2E de rotas públicas.

## Limitações
Este documento não altera páginas. A integração efetiva exige revisão da estrutura atual de rotas.

Relacionado: PR #224.
