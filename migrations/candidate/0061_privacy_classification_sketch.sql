-- Esboço candidato: classificação de privacidade no dicionário (LGPD).
-- Não aplicar no banco remoto. Não altera dados existentes.
-- Status: DRAFT para revisão de conformidade.

alter table schema_column
  add column if not exists privacy_classification text
  check (privacy_classification in (
    'publico',
    'interno',
    'dado_pessoal',
    'dado_sensivel',
    'nao_aplicavel'
  ));

comment on column schema_column.privacy_classification is
  'Classificação LGPD: publico, interno, dado_pessoal, dado_sensivel ou nao_aplicavel.';

-- Valores iniciais sugeridos (não executados). Exemplo:
-- update schema_column set privacy_classification = 'dado_pessoal'
-- where entity in ('user', 'session', 'account', 'member', 'subscription');
