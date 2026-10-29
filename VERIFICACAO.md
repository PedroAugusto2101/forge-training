# Verificação — FORGE v1

Verificações realizadas em 29/10/2026. Os arquivos distribuídos não contêm o banco de dados utilizado nos testes.

## Lógica — 23 verificações aprovadas

- Rotina dos sete dias, exercícios e quantidade de séries/etapas.
- Validação e serialização da base inicial.
- Renderização das cinco seções com histórico vazio.
- Datas locais e semana iniciada na segunda-feira.
- Escape de texto para proteção contra injeção de HTML.
- Campos específicos de calistenia sem carga, isometria e corrida.
- Cronômetro calculado por timestamps e tempo pausado.
- Renderização de sessão ativa.
- Volume de séries concluídas e exclusão de carga assistida.
- Backup com sessão ativa e resumo de sessão finalizada.
- Conversão de kg/lb.
- Rejeição de versão inválida, carga negativa, data impossível, referência ausente, IDs duplicados e tipo desconhecido.
- Preservação de texto personalizado sem execução como HTML.

## PWA — verificações de contrato aprovadas

- Instalação com todos os arquivos essenciais presentes.
- Service Worker sem ativação forçada durante a instalação.
- Limpeza somente dos caches anteriores pertencentes ao escopo do FORGE.
- Navegação offline pela raiz, por `index.html` com query e por fallback de navegação.
- Caminhos testados em origem raiz e em subpasta equivalente a `/forge-training-log/`.
- Ativação da atualização apenas por mensagem explícita.
- Manifesto com caminhos relativos e dimensões reais dos PNGs correspondentes às declaradas.
- Nenhuma dependência essencial de CDN, fontes remotas ou scripts externos.

Essas verificações usam um simulador do contrato de cache; não representam uma implantação feita na infraestrutura do GitHub.

## Navegador real — Chrome no macOS

- Interface conferida no desktop e em viewport de 390 × 844 px.
- Programação semanal exibida e navegação entre telas.
- Início de treino Lower B.
- Registro de carga, repetições e RPE; série concluída com identificação visual.
- Pausa e recarga: sessão recuperada com campos, conclusão e estado pausado preservados.
- Registro de 35 segundos em isometria e 12 minutos/300 metros em natação.
- Retomada e finalização; resumo com três etapas concluídas e volume calculado de 160 kg para a série de teste de 20 kg × 8 repetições.
- Nenhum erro ou aviso de console no fluxo de registro/finalização inspecionado.
- Atualização real de Service Worker detectada e aplicada, preservando os registros.
- Servidor HTTP local desligado; recarga continuou exibindo o aplicativo e o histórico via cache.
- Exportação pela interface gerou arquivo JSON. O arquivo foi validado e os valores conferidos.
- Importação do mesmo arquivo pelo seletor nativo, com prévia, mesclagem e confirmação de sucesso, ainda com o servidor desligado.

O teste começou com base vazia. Os números acima são somente entradas de QA, não dados pessoais e não conteúdo inicial do aplicativo.

## Limitações da verificação

- Não foi feita publicação em uma conta GitHub. O pacote está pronto para envio e o README descreve o procedimento.
- Não houve teste em iPhone físico ou Safari iOS. Instalação, safe areas reais, suspensão em segundo plano e políticas de retenção devem ser conferidas no aparelho após a publicação HTTPS.
- A opção de substituir a base usa a mesma validação e transação da mesclagem, mas não foi acionada no teste interativo.
- Nem toda combinação de edição de plano, exclusão, alteração de tipo ou falha de quota foi exercitada interativamente.

## Conferência após publicar

1. Abra a URL HTTPS no Safari e instale na Tela de Início.
2. Aguarde o cache inicial, feche o app, ative modo avião e reabra.
3. Inicie uma sessão curta, registre uma série, feche e reabra. Confira os valores.
4. Exporte um backup para Arquivos; confirme que o arquivo existe.
5. Teste uma importação por mesclagem e confirme que o histórico não duplicou.
6. Só teste substituição/exclusão depois de guardar uma cópia do seu histórico.
