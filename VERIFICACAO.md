# Verificação — FORGE v2.0.0

Verificação em 04/12/2026, na branch `feature/forge-v2`. Somente dados sintéticos,
perfis temporários de navegador e servidor HTTP local. Nenhum backup pessoal foi
lido, incluído no repositório ou enviado a serviços externos. Não houve deploy.

## Executar novamente

A aplicação não exige Node nem dependências. A suíte de desenvolvimento usa Node,
Playwright/Playwright Core e um Chromium instalado separadamente. A suíte abre seu
próprio servidor em uma porta livre e encerra servidor/navegador ao finalizar.

```sh
# Se Playwright e seu Chromium já estiverem disponíveis:
node tests/browser.cjs

# Ou informe caminhos locais, sem adicionar dependências de produção:
PLAYWRIGHT_MODULE=/caminho/para/playwright-core \
CHROME_PATH='/caminho/para/Google Chrome' \
node tests/browser.cjs
```

A referência V1 padrão é o commit `776dd7a`, existente no histórico Git. A suíte
serve o HTML/SW desse commit e depois muda para os arquivos locais na **mesma URL**.
`FORGE_V1_REF` permite escolher outra referência compatível. Não use uma referência
que não seja a V1. Capturas sintéticas são gravadas em `/tmp/forge-v2-*.png`.

## Testes automatizados de navegador

Ambiente: Chrome/Chromium **158.0.8127.108**, headless no macOS. **27 grupos aprovados**:

1. Instalação nova, schema 1, programa padrão V2, histórico vazio e 18 + 16 + 22 séries.
2. Cinco telas em 320, 390 e 1440 px, sem transbordamento horizontal; movimento reduzido.
3. Prescrições das três fases de segunda/quarta e seleção exclusivamente manual.
4. Cronômetro por deadlines: pausa, retomada, avanço, interrupção, retorno após
   suspensão, limite ao tempo planejado e ausência de duplicação ao concluir.
5. Registro real de carga/repetições/RPE pela interface; volume; descanso opcional
   de superséries após o par; saltos excluídos do volume em kg.
6. Intervalos bloqueados antes da musculação; edição de fase, durações e velocidades.
7. Pausa persistida após recarga; pausa/retomada da sessão; registro dos intervalos.
8. Caminhada independente na mesma data, com minutos/distância/velocidade/RPE;
   sessão de musculação anterior preservada integralmente.
9. Futebol com desempenho/fadiga opcionais; domingo como recuperação; indicadores semanais.
10. Download e validação do backup V2; recusa de configuração inválida de intervalos.
11. Restauração por substituição de backup V2 e recarga, comparando os cinco stores por ID.
12. Recarga offline real, servida pelo Service Worker com os novos scripts e registros intactos.
13. Base V1 sintética: histórico, cargas, RPE, medidas, preferências, exercício/plano
    personalizados e sessão ativa pausada.
14. Worker V2 em espera enquanto há treino V1 ativo; recarga preserva a sessão.
15. Ativação explícita e atualização real V1→V2: sessões/medidas e todos os registros
    anteriores preservados; cache de outro app permanece; oferta do programa aparece.
16. Recusa inicial persistente; aplicação posterior em Ajustes; retorno à agenda anterior.
17. Migração idempotente após recarga, IDs reutilizados, ausência de novos IDs duplicados
    e preservação de edições manuais posteriores nos planos V2.
18. Importação V1 por mesclagem e substituição; planos/exercícios personalizados
    preservados; mesclagem mantém o catálogo V2 editado.
19. Backup V1 com sessão ativa importado e recarregado na V2: snapshot inalterado e
    troca de programa bloqueada.
20. Abort explícito de transação durante uma escrita de múltiplos stores: nenhuma
    alteração parcial chega ao disco; erro visível, base anterior intacta.
21. Aba desatualizada, mesmo sem BroadcastChannel: tentativa de sobrescrever dados
    mais recentes é recusada dentro da transação.
22. Editor de planos salva séries, grupos de supersérie, descanso e ordem sem alterar
    o snapshot da sessão que já estava ativa.
23. Intervalo em andamento recuperado após recarga/suspensão: conclusão automática
    registrada uma única vez; campos e controles em telas móveis; navegação visível.
24. Restauração explícita dos padrões V1 continua disponível; preserva sessões e
    planos V2 editados.
25. Atualização revalida a ausência de sessão ativa depois de aguardar gravações;
    uma sessão iniciada durante essa espera bloqueia a ativação.
26. Base parcialmente preenchida sem preferências é preservada para recuperação;
    não é confundida com instalação nova e não recebe inicialização destrutiva.
27. Nenhum erro de execução do JavaScript no navegador durante a suíte.

As comparações por ID ignoram apenas a ordenação dos arrays de stores, pois
`IndexedDB.getAll()` os devolve por chave. A ordem dos exercícios/séries e todos
os valores dentro de cada registro são comparados integralmente.

## Revisão estática e visual

- `node --check` dos três scripts locais e do Service Worker; script inline
  compilado com `vm.Script`, sem executar dados de usuário.
- `git diff --check` sem erros de espaços ou conflito.
- Manifesto e ícones sem alteração. Nome do banco, stores, versão de schema,
  caminho do SW, ID/start URL/scope e identidade do PWA preservados.
- Cache `v2.0.0` inclui todos os scripts; instalação não usa `skipWaiting`;
  limpeza restrita ao prefixo do FORGE e seu escopo.
- Revisão das capturas sintéticas de Ajustes e intervalos em viewport móvel.
- Nenhum framework, CDN, analytics ou serviço externo introduzido.

## Limitações explícitas

- Não houve teste em iPhone físico nem em Safari/WebKit. Chromium com viewport
  móvel não certifica Safari iOS, safe areas reais, teclado, áudio/vibração,
  suspensão, retenção de IndexedDB ou instalação pela Tela de Início.
- Não houve publicação no GitHub Pages. O teste de atualização usa HTTP localhost
  (contexto seguro permitido pelo navegador), com o mesmo fluxo real de SW/cache.
- A falha de armazenamento foi simulada por abort de transação. Não representa
  todas as políticas de quota, pouco espaço, encerramento do processo ou falhas
  físicas do dispositivo.
- Não se promete alarme em segundo plano. O cálculo por timestamps recupera a
  etapa ao retornar, mas não prova que o usuário executou a atividade enquanto
  o PWA estava suspenso. As velocidades registradas são referências manuais.
- Apenas uma sessão pode estar ativa por vez; há várias finalizadas por dia.
- Não se deve editar em duas abas. A V2 detecta alterações concorrentes e bloqueia
  gravações da aba desatualizada; feche outras abas antes de atualizar o PWA.

## Checklist manual obrigatório no iPhone após publicar

Use primeiro dados de teste quando possível. Preserve um backup dos registros
reais antes de verificar a atualização; não limpe armazenamento nem remova o PWA.

- [ ] Abrir o FORGE **já instalado**, conectado à internet, e verificar atualização
      em Ajustes; confirmar que um treino ativo impede a aplicação.
- [ ] Finalizar a sessão, tocar em Atualizar agora e conferir **FORGE 2.0.0** em Ajustes.
- [ ] Conferir histórico/cargas/medidas, planos personalizados e preferências antigos.
- [ ] Exportar backup para Arquivos/iCloud e confirmar que o arquivo existe.
- [ ] Recusar a oferta V2, reabrir e aplicá-la depois em Ajustes; alternar para a
      rotina anterior e voltar, sem perda das edições.
- [ ] Testar um intervalo curto com o app aberto: etapa, ciclo, contador, pausa,
      avanço, interrupção, aviso visual e vibração se suportada.
- [ ] Bloquear a tela/trocar de app e retornar; conferir recuperação do tempo/estado,
      sem esperar que alarmes tenham tocado durante a suspensão.
- [ ] Registrar musculação e uma caminhada separada no mesmo dia; conferir histórico.
- [ ] Registrar futebol com campos opcionais; conferir domingo sem metas obrigatórias.
- [ ] Conferir retrato/paisagem, safe areas, navegação inferior, teclado numérico,
      diálogos, VoiceOver, zoom e movimento reduzido.
- [ ] Com o cache preparado, ativar modo avião e reabrir/recarregar o PWA.
- [ ] Testar restauração V2 e importação V1 somente após proteger a cópia atual;
      conferir sessões ativas, intervalos e referências restaurados.
