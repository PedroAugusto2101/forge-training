# FORGE — Training Log v2.0.0

Diário pessoal de treinos em português brasileiro. HTML, CSS e JavaScript puro, sem dependências, backend, CDN, analytics ou serviços pagos. Novas instalações usam o **Athletic Cutting V2**; sessões e medidas começam vazias. Instalações anteriores recebem os novos planos, mas só trocam a agenda mediante confirmação.

## Arquivos

- `index.html`: interface, estilos e lógica do aplicativo.
- `program-v2.js`: catálogo Athletic Cutting V2, migração aditiva, alternância de programas e indicadores esportivos.
- `intervals.js`: fases manuais, acompanhamento por timestamps e histórico dos intervalos.
- `validation-v2.js`: validação dos campos aditivos de programas, superséries e intervalos.
- `tests/browser.cjs`: testes com dados sintéticos no Chromium, sem dependências de produção.
- `CHANGELOG.md`: histórico de versões.
- `manifest.webmanifest`: instalação PWA e caminhos relativos.
- `sw.js`: cache offline e atualização controlada.
- `icons/`: ícones PNG de 192 e 512 px, maskable de 512 px e Apple Touch de 180 px.
- `.nojekyll`: permite servir diretamente os arquivos estáticos no GitHub Pages.
- `.gitignore`: exclui backups pessoais e arquivos temporários do versionamento.

## Publicar esta atualização no GitHub Pages

A implementação está na branch `feature/forge-v2`. Nenhum push ou deploy é necessário para testar localmente.

1. Revise o diff e execute a suíte descrita em `VERIFICACAO.md`.
2. Faça backup pelo FORGE instalado e guarde-o fora do repositório.
3. Envie a branch `feature/forge-v2` e abra um PR para `main`; revise antes de integrar.
4. Publique **todos os arquivos de produção juntos**, incluindo `program-v2.js`, `intervals.js` e `validation-v2.js`, com `CACHE_VERSION = "v2.0.0"`.
5. Preserve a configuração Pages, a origem, a pasta e a URL existentes: `https://pedroaugusto2101.github.io/forge-training/`. Não crie outra instalação para atualizar.
6. Após o deploy, siga a atualização no iPhone abaixo e a validação manual de `VERIFICACAO.md`.

Não há build. Manifesto e ícones permanecem inalterados. Não envie backups JSON,
histórico, medidas ou capturas com seus dados. O `.gitignore` é uma proteção
auxiliar; confira o diff antes de enviar.

## Athletic Cutting V2

| Dia | Plano | Estimativa |
|---|---|---|
| Segunda | Full Body + Endurance · 18 séries | 55–65 min |
| Terça | Active Recovery · caminhada | 60 min |
| Quarta | Lower Body Athletic + Speed · 16 séries + 3 séries de saltos | 60–65 min |
| Quinta | Active Recovery · caminhada | 60 min |
| Sexta | Upper Body Hypertrophy · 22 séries | 55–65 min |
| Sábado | Football Performance | Duração real da partida |
| Domingo | Recovery | Livre, sem metas obrigatórias |

As caminhadas de segunda, quarta e sexta são adicionais, fora da sessão da academia.
O botão **Caminhada independente** em Hoje inicia uma sessão própria; finalize a
atividade atual antes de iniciar outra. É possível finalizar várias atividades na
mesma data. Use os campos de duração/distância/RPE e, em Notas e detalhes, velocidade
média. Para lançar uma caminhada já feita, preencha seus valores e ajuste a duração
total/data em Histórico → Editar.

As 56 séries semanais excluem saltos, aquecimento e cardio. O plano contém
orientações contextuais de RIR, execução, progressão manual e redução de volume.
A cadeira adutora substitui o Copenhagen plank; búlgaro indica repetições **por
perna**; elevação pélvica pode ser pulada por tempo ou recuperação. Sexta não contém
pernas nem corrida intensa. Domingo é recuperação, sem obrigação de concluir etapas.

### Intervalos e superséries

- Segunda: resistência, 4 × 60/60 s, 5 × 60/60 s ou 5 × 75/45 s.
- Quarta: esforços curtos, 4 × 20/100 s, 5 × 20/100 s ou 5 × 30/90 s.
- Em **Configurar fase e velocidades**, selecione a fase manualmente. As semanas
  são referências; o calendário nunca aumenta intensidade ou carga. A última
  configuração escolhida fica salva separadamente para cada modalidade.
- Aquecimento e desaceleração entram no total previsto, além dos 8–10 min dos
  ciclos. As durações e velocidades de referência são editáveis antes de iniciar.
- Conclua ou marque como puladas as séries de musculação/explosão antes de iniciar
  os intervalos. É possível pausar, retomar, avançar etapas e encerrar. Pausar a
  sessão pausa seu intervalo; um intervalo pausado manualmente permanece pausado.
- O histórico separa etapas completas, avançadas e interrompidas, incluindo o
  tempo parcial realizado e as velocidades de referência. Não há controle da
  esteira ou medição automática de velocidade/distância.
- O tempo inclui as transições de velocidade da esteira. Não há prescrição de
  esforço máximo nem de saltar para suas laterais; a esteira não substitui
  integralmente o sprint em campo. Os avisos são visuais e usam vibração quando
  disponível. Não há promessa de alarme em segundo plano no iOS.
- Superséries são desativadas inicialmente. Ative **Usar superséries opcionais**
  na sessão: o descanso começa após concluir a mesma série de ambos os exercícios
  do grupo. Registre cada exercício nos campos tradicionais. Os grupos e o
  descanso após o par (referência 60–90 s) podem ser editados no plano.
- Futebol inclui desempenho e fadiga de 1–10 opcionais, além de duração,
  intensidade e observações. Nenhum desses campos é obrigatório.

## Migração segura de uma instalação V1

A inicialização lê e valida os cinco stores. Uma instalação só é nova se **todos**
estiverem vazios. A migração prepara uma cópia em memória e adiciona os planos V2,
exercícios que faltam e o catálogo de programas dentro de **uma transação atômica**.
Não usa `clear()`, não apaga/recria o banco e não altera sessões ou exercícios existentes.

Planos V2 usam `plan-v2-0` a `plan-v2-6`, mais `plan-v2-walk`. Exercícios equivalentes
são reutilizados apenas quando nome/alias, tipo e capacidade de carga são compatíveis;
os demais recebem `ex-v2-*`. Isso conserva a continuidade dos gráficos. Um conflito
inesperado de ID interrompe a migração em vez de sobrescrever o registro.

A configuração `programCatalogVersion` impede reinstalação ou duplicação. Edições
posteriores dos planos V2 são preservadas. `currentProgram`, `appliedProgramVersion`
e as agendas em `programs` registram a seleção. Trocar de programa guarda a agenda
atual para reutilização e só muda a agenda selecionada e esses metadados.

A oferta **Conheça o Athletic Cutting V2** permite exportar backup, aplicar mediante
confirmação ou manter a rotina. Não é possível trocar durante sessão ativa. Se
recusar, aplique depois em Ajustes → Programa de treinamento. Planos anteriores e
personalizados continuam acessíveis em Organizar semana. A restauração explícita
dos padrões V1 permanece disponível separadamente; sua confirmação avisa que
reporá as edições desses padrões, preservando planos V2 e histórico. Em erro, a transação é
abortada, a base anterior permanece intacta e o app exibe um aviso.

## Abrir localmente

Para testar em um computador com Python 3, abra um terminal nesta pasta:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8080/`. O servidor só serve arquivos estáticos para desenvolvimento; não existe backend do aplicativo. Pare com `Ctrl+C`.

Abrir `index.html` diretamente com `file://` não habilita o Service Worker e pode limitar o IndexedDB. Para uso no iPhone, prefira a URL HTTPS do GitHub Pages.

## Adicionar à tela inicial do iPhone

1. Abra a URL HTTPS no **Safari**.
2. Toque em **Compartilhar → Adicionar à Tela de Início**.
3. Se aparecer a opção **Abrir como App da Web**, deixe-a ativada.
4. Confirme **Adicionar** e abra o FORGE pelo novo ícone.
5. Ainda conectado, espere o app carregar e preparar o cache offline.

Os rótulos variam por versão do iOS. [Guia oficial da Apple](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios).

O app usa safe areas e `viewport-fit=cover`. A navegação inferior fica acessível em telas estreitas; no desktop ela se torna uma barra lateral. Movimento reduzido segue a preferência do sistema.

## Usar o treino

- **Hoje:** inicie o plano do dia. O cronômetro começa imediatamente; pause e retome pelo botão ao lado da duração.
- Preencha somente os campos relevantes e toque no ✓ para concluir cada série. Carga em kg é o padrão. Calistenia pode omitir carga, usar carga adicional ou assistência; isometria usa segundos; cardio usa minutos e distância opcional.
- O RPE vai de 1 a 10 e é opcional. Nas notas de musculação, há uma explicação de RIR.
- Cada alteração válida é gravada automaticamente no IndexedDB. Espere **Salvo neste dispositivo** antes de fechar o navegador.
- Fechar e reabrir recupera a sessão ativa. O cronômetro usa timestamps: continua contando fora do app, a menos que você tenha pausado.
- O descanso inicia automaticamente após concluir uma série com intervalo configurado. Pode ser interrompido, acrescido em 30 segundos ou iniciado manualmente.
- As opções `•••` permitem ajustar metas, descanso e tipo, reordenar, pular ou remover exercícios, além de remover a última série. Adicione séries no próprio exercício.
- Alterar o tipo de registro limpa os valores incompatíveis somente após confirmação. Pular preserva os dados já registrados; remover solicita confirmação.
- **Finalizar** gera o resumo. Séries sem conclusão permanecem pendentes e não entram nas métricas.
- **Semana:** consulte os sete dias e inicie qualquer plano na data atual.
- **Histórico:** abra uma sessão para ver detalhes, editar ou excluir mediante confirmação. Ao entrar na edição, as alterações são salvas automaticamente.
- **Ajustes:** crie exercícios e treinos, edite as prescrições, escolha o treino de cada dia e configure unidades/descansos. Alterações na biblioteca e nos planos valem para novas sessões; as antigas preservam seus registros.

Se precisar registrar os dois lados separadamente, acrescente uma série e anote o lado. O sistema não duplica halteres ou lados automaticamente: use sempre a mesma convenção de carga para comparar sessões.

## Evolução e critérios das métricas

Todas as métricas usam somente sessões finalizadas e séries marcadas como concluídas.

- **Volume:** soma de `carga registrada × repetições` em musculação e calistenia com carga adicional positiva. Assistência, peso corporal e exercícios por tempo não entram no volume.
- **Consistência:** sessões e dias distintos com atividade, sem percentual que penalize dias planejados de descanso. Há frequência semanal de musculação e futebol e minutos separados de caminhada/corrida. Intervalos usam tempos efetivamente registrados; cardio antigo sem separação mantém seu indicador combinado.
- **Por exercício:** maior carga, maior número de repetições, volume ou maior duração em cada sessão; gráfico dos últimos 12 registros e volume/séries diretas da semana. Séries indiretas não são contadas como diretas. Saltos e cardio nunca entram em volume em kg.
- **1RM estimada:** fórmula de Epley `carga × (1 + repetições / 30)`, apenas em registros de musculação com carga positiva e 1 a 10 repetições. É uma estimativa orientativa, não uma prescrição de treino.
- **Peso corporal:** medidas inseridas manualmente; gráfico dos últimos 12 registros.
- **Cardio:** minutos concluídos de corrida/caminhada, natação e futebol. Distâncias de natação são em metros; corrida/caminhada em km. Velocidade opcional usa km/h.
- **Comparação anterior:** diferença de volume e duração para o mesmo plano no resumo da sessão; cada exercício também mostra as séries da última sessão anterior.

Os gráficos têm descrição textual e, na comparação por exercício, uma lista acessível dos valores. Nenhum dado de demonstração acompanha os arquivos distribuídos.

## Backup e restauração

Em **Ajustes → Exportar backup**, salve o arquivo `forge-backup-AAAA-MM-DD.json` em Arquivos/iCloud Drive ou outro local de sua escolha. O aplicativo não envia esse arquivo automaticamente a nenhum serviço. O backup contém todos os planos, exercícios, sessões, medidas e preferências, inclusive uma eventual sessão ativa.

Para importar:

1. Finalize ou descarte uma sessão ativa no dispositivo de destino.
2. Escolha **Importar JSON** e selecione um backup do FORGE nos formatos 1 ou 2, de até 10 MB.
3. Confira a prévia de contagens.
4. Escolha **Mesclar** ou **Substituir**.
5. Confirme a operação.

**Mesclar:** preserva IDs ausentes no backup; registros com o mesmo ID são atualizados pela versão importada. Inclui planos e preferências. **Substituir:** troca toda a base local pela cópia importada. Exporte uma cópia atual antes de substituir. A importação verifica versão, tipos, datas, valores, IDs, referências dos planos, séries, programas e estado dos intervalos; a gravação é atômica. Ao importar V1, o catálogo V2 é disponibilizado sem ativá-lo. Mesclar V1 com uma instalação V2 mantém o catálogo instalado e suas edições. Backups V2 incluem programas, fases, superséries e intervalos; não devem ser importados no aplicativo V1.

O JSON não é criptografado. Guarde-o de acordo com a privacidade desejada. Um backup de sessão ativa mantém seus timestamps originais; ao restaurá-lo mais tarde, o tempo fora do app continua contando se a sessão não estava pausada.

## Privacidade e armazenamento local

Os registros ficam no **IndexedDB deste navegador/origem**, com cinco stores: `exercises`, `plans`, `sessions`, `measures` e `settings`. As preferências também ficam no IndexedDB. Não há conta ou sincronização automática.

- Apagar os dados do navegador, remover o app, usar navegação privada ou trocar de aparelho pode fazer você perder registros.
- O iOS e outros navegadores podem remover dados locais conforme espaço, uso e políticas próprias. Não existe promessa de permanência indefinida.
- A solicitação de armazenamento persistente é opcional em Ajustes; o navegador pode recusá-la e ela não impede exclusão manual.
- Um navegador diferente, outro perfil ou outra origem tem armazenamento separado. Exportação/importação é a forma de transferir os registros.
- Sites sob a mesma origem compartilham o escopo do IndexedDB. Para várias instalações independentes, use origens diferentes; mudar apenas a pasta do repositório não isola o banco desta versão.
- Evite editar em duas abas ao mesmo tempo. O FORGE avisa quando outra aba altera a base e bloqueia novas gravações na aba desatualizada, para reduzir o risco de sobrescrita. Exporte alterações pendentes e recarregue.
- Em erro de gravação, uma faixa visível mantém o aviso e permite exportar a cópia em memória. Não presuma que dados foram gravados enquanto o erro estiver visível.
- Se a base existente não passar na validação, ela é preservada para exportação de recuperação e não é sobrescrita automaticamente. Importe um backup válido ou faça a exclusão explícita em Ajustes depois de proteger a cópia.

## Offline e atualizações

O Service Worker armazena o HTML, os três scripts locais, o manifesto e os ícones. Fontes do sistema e SVG inline evitam dependências externas. Após o cache inicial, abrir/recarregar o app e registrar treinos funciona sem acesso ao servidor.

Para atualizar:

1. Faça um backup dos registros.
2. Edite/substitua os arquivos no repositório.
3. **Altere `CACHE_VERSION` em `sw.js` em toda publicação que modificar arquivos**, por exemplo de `v2.0.0` para `v2.0.1`.
4. Publique os arquivos juntos na mesma alteração/commit.
5. No aplicativo conectado, use **Ajustes → Verificar atualização**.
6. A nova versão aguarda. O botão **Atualizar agora** só é oferecido sem treino ativo; finalize o treino antes de aplicá-la.
7. Confirme e aguarde a recarga. Em Ajustes, verifique **FORGE 2.0.0**.
8. Exporte uma cópia e confirme **Aplicar novo programa** quando desejar mudar a agenda. O histórico permanece.

No iPhone, faça esse processo no FORGE que já está instalado na Tela de Início,
conectado à internet. Não remova/reinstale o app nem limpe dados para atualizar.
Se houver outra aba do FORGE aberta, feche-a antes da aplicação da atualização.

O cache antigo só é removido após a ativação da nova versão. A atualização não apaga o IndexedDB. Não use limpeza total de armazenamento para atualizar.

O iOS pode suspender JavaScript em segundo plano. Cronômetros usam timestamps para mostrar o tempo correto ao retornar, mas avisos de descanso não são notificações em segundo plano e vibração depende do suporte do dispositivo.

## Organização e evolução técnica

O script principal está separado por funções de domínio: dados iniciais, IndexedDB, renderização, execução, editores, backup, cronômetros, PWA e eventos. Não há build ou código remoto.

As versões são independentes:

| Responsabilidade | Constante / valor |
|---|---|
| Aplicativo | `APP_VERSION = "2.0.0"` |
| Programa | `PROGRAM_VERSION = "2.0.0"` |
| Cache | `CACHE_VERSION = "v2.0.0"` |
| Schema IndexedDB | `DB_SCHEMA_VERSION = 1` |
| Formato de backup | `BACKUP_VERSION = 2`, aceita 1 e 2 |

O banco usa `indexedDB.open(DB_NAME, DB_SCHEMA_VERSION)` e `onupgradeneeded`.
Não houve mudança estrutural, portanto não há aumento de schema. Campos novos são
opcionais e validados de forma retrocompatível. Futuras alterações estruturais
precisam de upgrade não destrutivo e tratamento explícito de backups anteriores.

Os textos personalizados são escapados antes de compor HTML. Não há `eval`, scripts de terceiros ou envio de dados pessoais. Uma gravação compara a base lida com a base persistida dentro de uma transação atômica, escreve somente diferenças nos cinco stores e usa uma fila de snapshots; a abordagem prioriza consistência para um diário pessoal de tamanho moderado.

## Verificação

Consulte `VERIFICACAO.md` para o escopo dos testes executados e limitações. A instalação e os comportamentos específicos do Safari devem ser conferidos em um iPhone real após publicar sua URL HTTPS.
