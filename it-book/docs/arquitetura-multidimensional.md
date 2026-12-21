# Arquitetura multidimensional da plataforma

Versão 1.0.0 — candidata à homologação. Fonte: registros arquiteturais versionados em `registers/governance/`.

## Matriz conceitual

| Horizontal / Vertical | V01 Clínica | V02 Conhecimento | V03 Educação | V04 Comunidade | V05 Gestão |
|---|---|---|---|---|---|
| H01 Apresentação e experiência | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |
| H02 Aplicação e orquestração | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |
| H03 Domínio e regras clínicas | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |
| H04 Conhecimento e contratos | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |
| H05 Serviços e integração | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |
| H06 Persistência e infraestrutura de dados | A avaliar | A avaliar | A avaliar | A avaliar | A avaliar |

```mermaid
flowchart TB
  V[Domínios verticais V01–V05] --> H[Camadas técnicas horizontais H01–H06]
  X[Controles transversais X01–X07] -. aplicabilidade .-> H
  M[Abstração M3–M0] -. classificação independente .-> H
  S[Funções de suporte e governança] -. sustentação .-> H
```

## Horizontais técnicas

| ID | Responsabilidade | Registro de origem |
|---|---|---|
| H01 | Apresentação e experiência | L04 |
| H02 | Aplicação e orquestração | L03 |
| H03 | Domínio e regras clínicas | L03 |
| H04 | Conhecimento e contratos | L02 |
| H05 | Serviços e integração | L05 |
| H06 | Persistência e infraestrutura de dados | L06 |

## Funções de suporte

- L01: Governança e autoridade
- L07: Engenharia e automação
- L08: Qualidade e testes
- L09: Auditoria e evidências
- L10: Aquisição e artefatos
- L11: Preservação histórica
- L12: Documentação da plataforma
- L13: IA de apoio à engenharia

As funções de suporte não são necessariamente camadas de execução. Os identificadores L existentes permanecem válidos. H02 e H03 exigem separação semântica dos componentes. A matriz não afirma que todas as células são aplicáveis nem que há dependência técnica comprovada. M3–M0 é um eixo independente. A documentação it-book e a IA auxiliar .grok não são componentes de runtime por mera classificação de caminho.

## Aceitação

Reconciliar componentes, interfaces, consumidores, dependências, testes e evidências por célula; marcar aplicabilidade ou não aplicabilidade justificada. Não publicar como arquitetura homologada antes da revisão.
