# Apresentação do TCC pelo PC

O app roda no navegador do PC com os dados reais (Supabase + HiveMQ).
No navegador ele aparece com largura de celular, centralizado na tela.

## Opção A (recomendada): rodar no navegador pelo próprio PC

Precisa de Node.js 18+ instalado no PC da apresentação.

```bash
git clone -b apresentacao-web-snack https://github.com/vitorsyn/sensorial.git
cd sensorial
# (se já tiver o repositório: git fetch && git checkout apresentacao-web-snack)
npm install
npx expo start --web -c
```

O navegador abre em `http://localhost:8081`. Faça login com a conta de teste.
Teste tudo **no dia anterior, na mesma rede** da apresentação.

## Opção B: Expo Snack (snack.expo.dev)

A importação por Git do Snack está **desativada no momento**
("Git imports have been temporarily disabled"). Use este link, que já abre o
Snack com os arquivos desta branch (lidos direto do GitHub):

**[▶ Abrir o Sensorial no Snack](https://snack.expo.dev/?name=Sensorial%20%28TCC%29&sdkVersion=57.0.0&platform=web&files=%7B%22App.js%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2FApp.js%22%7D%2C%20%22app%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F_layout.tsx%22%7D%2C%20%22app%2Fauth-callback.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2Fauth-callback.tsx%22%7D%2C%20%22app%2Fusuarios.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2Fusuarios.tsx%22%7D%2C%20%22app%2F%28auth%29%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2F_layout.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fadicionar-dispositivo.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fadicionar-dispositivo.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fcadastro.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fcadastro.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fconfirmacao-email.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fconfirmacao-email.tsx%22%7D%2C%20%22app%2F%28auth%29%2Flogin.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Flogin.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fnova-senha.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fnova-senha.tsx%22%7D%2C%20%22app%2F%28auth%29%2Frecuperar-senha.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Frecuperar-senha.tsx%22%7D%2C%20%22app%2F%28tabs%29%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2F_layout.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Fexplore.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Fexplore.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Findex.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Findex.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Fsettings.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Fsettings.tsx%22%7D%2C%20%22components%2Faviso-sem-conexao.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fcomponents%2Faviso-sem-conexao.tsx%22%7D%2C%20%22components%2Fcampo-senha.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fcomponents%2Fcampo-senha.tsx%22%7D%2C%20%22constants%2Fpermissoes.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fconstants%2Fpermissoes.ts%22%7D%2C%20%22hooks%2Fuse-alertas.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-alertas.ts%22%7D%2C%20%22hooks%2Fuse-conexao.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-conexao.ts%22%7D%2C%20%22hooks%2Fuse-notificacoes.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-notificacoes.ts%22%7D%2C%20%22hooks%2Fuse-perfil.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-perfil.tsx%22%7D%2C%20%22utils%2Fauth-links.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Fauth-links.ts%22%7D%2C%20%22utils%2Favisos.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Favisos.ts%22%7D%2C%20%22utils%2Fclima.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Fclima.ts%22%7D%2C%20%22utils%2Ferros.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Ferros.ts%22%7D%2C%20%22utils%2Fmqtt.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Fmqtt.ts%22%7D%2C%20%22supabaseConfig.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2FsupabaseConfig.ts%22%7D%7D&dependencies=expo-router%2Cexpo-notifications%2Cexpo-status-bar%2Cexpo-linking%2Cexpo-constants%2Creact-native-svg%2Creact-native-safe-area-context%2C%40react-native-async-storage%2Fasync-storage%2C%40supabase%2Fsupabase-js%40%5E2.112.3%2C%40opentelemetry%2Fapi%40%5E1.9.0%2Cmqtt%40%5E5.15.2%2Creact-native-chart-kit%40%5E6.12.0)**

Depois que abrir:
1. Se o Snack pedir para adicionar ou atualizar dependências, aceite.
2. No painel da direita, escolha **Web** (navegador) ou **My Device**
   (celular com Expo Go, pelo QR code).
3. Clique em **Save** para guardar uma cópia na sua conta Expo.

O Snack usa o arquivo `App.js` como entrada (ele lista as telas na mão,
porque o Snack não acha as rotas do Expo Router sozinho). No PC/celular o
app continua usando o Expo Router normal e ignora esse arquivo.

Se o Snack adicionar `react-native-screens` sozinho e der erro de build
("Unknown prop type for accessibilityContainerViewIsModal"), apague essa
linha do `package.json` dentro do Snack. É um problema do próprio Snack com
essa versão, e no navegador o app não precisa dela.

No Snack, confirme o cadastro e troque a senha pelo **código de 6 dígitos**
que chega no e-mail (o link do e-mail aponta para o endereço do Snack, que
não está na lista de Redirect URLs do Supabase).

Se o Snack mostrar algum outro erro, use a Opção A.

## Roteiro sugerido para os avaliadores

1. Login → tela **Monitor** com temperatura e umidade chegando via MQTT a cada 5 s.
2. **Configurações** → ligar o alerta de temperatura e salvar uma faixa
   (ex.: mínima 20, máxima 25) para forçar um alerta.
3. Voltar ao Monitor: o card fica vermelho e aparece a notificação.
   No navegador ela aparece como notificação do sistema (aceite a permissão
   quando o navegador pedir).
4. **Histórico** → gráfico e estatísticas, atualizando sozinho a cada leitura.
5. **Configurações → Gerenciar usuários e níveis** (com a conta de
   administrador): níveis Administrador / Operador / Visualizador, matriz de
   permissões e registro de ações. Entrar com uma conta de visualizador mostra
   que ela não consegue alterar os alertas.
6. Mostrar o ESP32 (ou a simulação no Wokwi) publicando os dados.

## Checklist antes da banca

- [ ] ESP32 / Wokwi ligado e publicando (o Monitor sai de "Aguardando dados")
- [ ] Projeto do Supabase ativo (projetos gratuitos **pausam após 7 dias
      sem uso**: abra o painel e clique em "Restore" se estiver pausado)
- [ ] Scripts do Supabase já executados (`corrige-alertas-e-realtime.sql`,
      `niveis-de-acesso.sql` e `correcoes-plano-de-testes.sql`)
- [ ] Uma conta de administrador e uma de visualizador para mostrar os níveis
- [ ] Conta de teste com um dispositivo vinculado
- [ ] Plano C: vídeo gravado da tela mostrando tudo funcionando
