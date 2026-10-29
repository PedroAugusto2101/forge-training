# FORGE — Training Log

Diário pessoal de treinos em português brasileiro. HTML, CSS e JavaScript puro, sem dependências, backend, CDN, analytics ou serviços pagos. A rotina fornecida está cadastrada em sete dias; sessões e medidas começam vazias.

## Arquivos

- `index.html`: interface, estilos e lógica do aplicativo.
- `manifest.webmanifest`: instalação PWA e caminhos relativos.
- `sw.js`: cache offline e atualização controlada.
- `icons/`: ícones PNG de 192 e 512 px, maskable de 512 px e Apple Touch de 180 px.
- `.nojekyll`: permite servir diretamente os arquivos estáticos no GitHub Pages.
- `.gitignore`: exclui backups pessoais e arquivos temporários do versionamento.

## Publicar gratuitamente no GitHub Pages

1. Crie um repositório **público** na sua conta GitHub, por exemplo `forge-training-log`. O código será público; seus registros locais não são enviados ao repositório.
2. Envie **o conteúdo desta pasta**, incluindo a pasta `icons`, para a raiz do repositório. `index.html` deve ficar na raiz, e não dentro de uma pasta extra `forge`.
3. No repositório, abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Escolha a branch `main`, pasta **/(root)** e salve.
6. Espere a implantação terminar e abra o endereço informado pelo GitHub, normalmente `https://SEU-USUARIO.github.io/forge-training-log/`.
7. Aguarde o aviso **FORGE pronto para usar offline**. Em Ajustes, consulte a situação do Service Worker.

Não é necessário executar build, instalar Node, configurar domínio ou cadastrar cartão. Consulte a [documentação oficial do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) se os nomes da interface mudarem.

Não envie backups JSON, histórico, medidas ou capturas com seus dados para o repositório. O `.gitignore` é uma proteção auxiliar, não substitui conferir os arquivos antes de enviá-los.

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
- **Consistência:** sessões na semana e dias distintos com atividade. O percentual mensal considera os dias já transcorridos no mês, inclusive hoje. Recuperação registrada também conta como atividade.
- **Por exercício:** maior carga, maior número de repetições, volume ou maior duração em cada sessão; gráfico dos últimos 12 registros.
- **1RM estimada:** fórmula de Epley `carga × (1 + repetições / 30)`, apenas em registros de musculação com carga positiva e 1 a 10 repetições. É uma estimativa orientativa, não uma prescrição de treino.
- **Peso corporal:** medidas inseridas manualmente; gráfico dos últimos 12 registros.
- **Cardio:** minutos concluídos de corrida/caminhada, natação e futebol. Distâncias de natação são em metros; corrida/caminhada em km. Velocidade opcional usa km/h.
- **Comparação anterior:** diferença de volume e duração para o mesmo plano no resumo da sessão; cada exercício também mostra as séries da última sessão anterior.

Os gráficos têm descrição textual e, na comparação por exercício, uma lista acessível dos valores. Nenhum dado de demonstração acompanha os arquivos distribuídos.

## Backup e restauração

Em **Ajustes → Exportar backup**, salve o arquivo `forge-backup-AAAA-MM-DD.json` em Arquivos/iCloud Drive ou outro local de sua escolha. O aplicativo não envia esse arquivo automaticamente a nenhum serviço. O backup contém todos os planos, exercícios, sessões, medidas e preferências, inclusive uma eventual sessão ativa.

Para importar:

1. Finalize ou descarte uma sessão ativa no dispositivo de destino.
2. Escolha **Importar JSON** e selecione um backup do FORGE v1, de até 10 MB.
3. Confira a prévia de contagens.
4. Escolha **Mesclar** ou **Substituir**.
5. Confirme a operação.

**Mesclar:** preserva IDs ausentes no backup; registros com o mesmo ID são atualizados pela versão importada. Inclui planos e preferências. **Substituir:** troca toda a base local pela cópia importada. Exporte uma cópia atual antes de substituir. A importação verifica versão, tipos, datas, valores, IDs, referências dos planos e estrutura das séries; a gravação é atômica.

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

O Service Worker armazena o HTML, o manifesto e os ícones. Fontes do sistema e SVG inline evitam dependências externas. Após o cache inicial, abrir/recarregar o app e registrar treinos funciona sem acesso ao servidor.

Para atualizar:

1. Faça um backup dos registros.
2. Edite/substitua os arquivos no repositório.
3. **Altere `CACHE_VERSION` em `sw.js` em toda publicação que modificar arquivos**, por exemplo de `v1.0.2` para `v1.0.3`.
4. Publique os arquivos juntos na mesma alteração/commit.
5. No aplicativo conectado, use **Ajustes → Verificar atualização**.
6. A nova versão aguarda. O botão **Atualizar agora** só é oferecido sem treino ativo; finalize o treino antes de aplicá-la.

O cache antigo só é removido após a ativação da nova versão. A atualização não apaga o IndexedDB. Não use limpeza total de armazenamento para atualizar.

O iOS pode suspender JavaScript em segundo plano. Cronômetros usam timestamps para mostrar o tempo correto ao retornar, mas avisos de descanso não são notificações em segundo plano e vibração depende do suporte do dispositivo.

## Organização e evolução técnica

O script principal está separado por funções de domínio: dados iniciais, IndexedDB, renderização, execução, editores, backup, cronômetros, PWA e eventos. Não há build ou código remoto.

O banco usa `indexedDB.open(DB_NAME, VERSION)` e `onupgradeneeded` para migrações. A versão atual é 1. Futuras mudanças de esquema devem incrementar a versão, migrar dados existentes de modo não destrutivo e acrescentar uma migração explícita de backups antigos antes da validação. Não basta trocar a constante de versão para tornar backups anteriores compatíveis.

Os textos personalizados são escapados antes de compor HTML. Não há `eval`, scripts de terceiros ou envio de dados pessoais. Uma gravação usa uma transação atômica dos cinco stores e uma fila de snapshots; a abordagem prioriza consistência para um diário pessoal de tamanho moderado.

## Verificação

Consulte `VERIFICACAO.md` para o escopo dos testes executados e limitações. A instalação e os comportamentos específicos do Safari devem ser conferidos em um iPhone real após publicar sua URL HTTPS.
