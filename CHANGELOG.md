# Changelog

Versionamento semântico do aplicativo. Schema do IndexedDB, formato de backup,
programa e cache possuem versões independentes.

## [2.0.0] — 2026-12-04

### Adicionado

- Programa **Athletic Cutting V2**, com três dias de musculação e 56 séries
  semanais: Full Body + Endurance (segunda), Lower Body Athletic + Speed
  (quarta) e Upper Body Hypertrophy (sexta). Sessões estimadas em 55–65 minutos.
- Active Recovery na terça e quinta, Football Performance no sábado e Recovery
  sem metas obrigatórias no domingo. Caminhadas adicionais fora da academia.
- Etapas de aquecimento, explosão, musculação, condicionamento e recuperação;
  orientações de RIR, progressão manual e redução de volume.
- Intervalos de resistência e esforços curtos na esteira, com fases manuais,
  velocidades/durações configuráveis, contagem por timestamps, pausa, retomada,
  avanço e encerramento; histórico das etapas realizadas e interrompidas.
- Caminhada independente, com duração, distância, velocidade e RPE opcionais;
  múltiplas sessões finalizadas por dia.
- Superséries opcionais: ativação por sessão e descanso após completar o par.
  Grupos, etapas, orientações e descansos editáveis nos planos.
- Desempenho e fadiga opcionais para futebol; indicadores semanais de musculação,
  caminhada, corrida, futebol e volume/séries diretas por exercício.
- Oferta de migração com exportação de backup, aplicação mediante confirmação
  e opção de manter a rotina; alternância posterior em Ajustes.
- Suíte reproduzível com dados sintéticos no Chromium, incluindo atualização
  real do Service Worker da V1, offline e falha atômica de IndexedDB.

### Alterado

- Migração aditiva e idempotente: IDs estáveis para planos V2, reutilização de
  exercícios semanticamente equivalentes e compatíveis, preservação dos planos
  anteriores, das personalizações e de todos os snapshots históricos/ativos.
- Escritas incrementais em transação atômica dos cinco stores, com comparação
  da base dentro da transação para impedir sobrescrita por abas desatualizadas.
- Banco novo identificado somente quando **todos** os stores estão vazios;
  bases incompletas são preservadas para recuperação.
- Backup formato 2, com importação de formatos 1 e 2 e restauração atômica.
- Cache `v2.0.0`, incluindo os novos scripts locais. Atualização mediante ação
  do usuário, bloqueada durante sessão ativa; sem limpeza de dados persistentes.
- Removida a recarga desnecessária após a primeira instalação do Service Worker.
- Alternância de programas preserva as edições. A restauração explícita dos
  padrões V1 continua disponível separadamente e não altera planos V2 ou sessões.

### Compatibilidade

- Mantidos HTML/CSS/JavaScript puro, identidade visual, navegação, ícones,
  manifesto, URL, escopo e caminho `sw.js`.
- Mantidos `forge-training-log`, os cinco stores e o schema IndexedDB **1**.
- Sem frameworks, CDNs, analytics, serviços externos ou dependências de produção.
- Avisos de intervalos não são alarmes garantidos em segundo plano no iOS.

## [1.0.2] — versão anterior

- Base anterior do repositório, com diário de treinos offline, biblioteca e planos
  editáveis, histórico, medidas, gráficos, backups formato 1 e atualização PWA.
- Referência utilizada nos testes de compatibilidade: commit `776dd7a`.
