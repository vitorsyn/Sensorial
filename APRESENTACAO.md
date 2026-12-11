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

**[▶ Abrir o Sensorial no Snack](https://snack.expo.dev/?name=Sensorial%20%28TCC%29&sdkVersion=57.0.0&platform=web&files=%7B%22app%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F_layout.tsx%22%7D%2C%20%22app%2F%28auth%29%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2F_layout.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fadicionar-dispositivo.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fadicionar-dispositivo.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fcadastro.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fcadastro.tsx%22%7D%2C%20%22app%2F%28auth%29%2Fconfirmacao-email.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Fconfirmacao-email.tsx%22%7D%2C%20%22app%2F%28auth%29%2Flogin.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Flogin.tsx%22%7D%2C%20%22app%2F%28auth%29%2Frecuperar-senha.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528auth%2529%2Frecuperar-senha.tsx%22%7D%2C%20%22app%2F%28tabs%29%2F_layout.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2F_layout.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Fexplore.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Fexplore.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Findex.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Findex.tsx%22%7D%2C%20%22app%2F%28tabs%29%2Fsettings.tsx%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fapp%2F%2528tabs%2529%2Fsettings.tsx%22%7D%2C%20%22hooks%2Fuse-alertas.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-alertas.ts%22%7D%2C%20%22hooks%2Fuse-notificacoes.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Fhooks%2Fuse-notificacoes.ts%22%7D%2C%20%22utils%2Favisos.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2Futils%2Favisos.ts%22%7D%2C%20%22supabaseConfig.ts%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22url%22%3A%20%22https%3A%2F%2Fraw.githubusercontent.com%2Fvitorsyn%2FSensorial%2Fapresentacao-web-snack%2FsupabaseConfig.ts%22%7D%2C%20%22package.json%22%3A%20%7B%22type%22%3A%20%22CODE%22%2C%20%22contents%22%3A%20%22%7B%5Cn%20%20%5C%22main%5C%22%3A%20%5C%22expo-router%2Fentry%5C%22%2C%5Cn%20%20%5C%22dependencies%5C%22%3A%20%7B%5Cn%20%20%20%20%5C%22%40react-native-async-storage%2Fasync-storage%5C%22%3A%20%5C%22%5E2.2.0%5C%22%2C%5Cn%20%20%20%20%5C%22%40supabase%2Fsupabase-js%5C%22%3A%20%5C%22%5E2.112.3%5C%22%2C%5Cn%20%20%20%20%5C%22expo-router%5C%22%3A%20%5C%22~57.0.29%5C%22%2C%5Cn%20%20%20%20%5C%22expo-notifications%5C%22%3A%20%5C%22~57.0.23%5C%22%2C%5Cn%20%20%20%20%5C%22expo-status-bar%5C%22%3A%20%5C%22~57.0.1%5C%22%2C%5Cn%20%20%20%20%5C%22expo-linking%5C%22%3A%20%5C%22~57.0.13%5C%22%2C%5Cn%20%20%20%20%5C%22expo-constants%5C%22%3A%20%5C%22~57.0.18%5C%22%2C%5Cn%20%20%20%20%5C%22react-native-chart-kit%5C%22%3A%20%5C%22%5E6.12.0%5C%22%2C%5Cn%20%20%20%20%5C%22react-native-svg%5C%22%3A%20%5C%2215.15.4%5C%22%2C%5Cn%20%20%20%20%5C%22react-native-safe-area-context%5C%22%3A%20%5C%22~5.7.0%5C%22%2C%5Cn%20%20%20%20%5C%22react-native-screens%5C%22%3A%20%5C%22~4.26.0%5C%22%2C%5Cn%20%20%20%20%5C%22mqtt%5C%22%3A%20%5C%22%5E5.15.2%5C%22%5Cn%20%20%7D%5Cn%7D%22%7D%7D&dependencies=%40react-native-async-storage%2Fasync-storage%40%5E2.2.0%2C%40supabase%2Fsupabase-js%40%5E2.112.3%2Cexpo-router%40~57.0.29%2Cexpo-notifications%40~57.0.23%2Cexpo-status-bar%40~57.0.1%2Cexpo-linking%40~57.0.13%2Cexpo-constants%40~57.0.18%2Creact-native-chart-kit%40%5E6.12.0%2Creact-native-svg%4015.15.4%2Creact-native-safe-area-context%40~5.7.0%2Creact-native-screens%40~4.26.0%2Cmqtt%40%5E5.15.2)**

Depois que abrir:
1. Se o Snack pedir para adicionar ou atualizar dependências, aceite.
2. No painel da direita, escolha **Web** (navegador) ou **My Device**
   (celular com Expo Go, pelo QR code).
3. Clique em **Save** para guardar uma cópia na sua conta Expo.

Se o Snack mostrar erro com o Expo Router, use a Opção A.

## Roteiro sugerido para os avaliadores

1. Login → tela **Monitor** com temperatura e umidade chegando via MQTT a cada 5 s.
2. **Configurações** → ligar o alerta de temperatura e salvar uma faixa
   (ex.: mínima 20, máxima 25) para forçar um alerta.
3. Voltar ao Monitor: o card fica vermelho e aparece a notificação.
   No navegador ela aparece como notificação do sistema (aceite a permissão
   quando o navegador pedir).
4. **Histórico** → gráfico e estatísticas, atualizando sozinho a cada leitura.
5. Mostrar o ESP32 (ou a simulação no Wokwi) publicando os dados.

## Checklist antes da banca

- [ ] ESP32 / Wokwi ligado e publicando (o Monitor sai de "Aguardando dados")
- [ ] Projeto do Supabase ativo (projetos gratuitos **pausam após 7 dias
      sem uso**: abra o painel e clique em "Restore" se estiver pausado)
- [ ] Script `supabase/sql/corrige-alertas-e-realtime.sql` já executado
- [ ] Conta de teste com um dispositivo vinculado
- [ ] Plano C: vídeo gravado da tela mostrando tudo funcionando
