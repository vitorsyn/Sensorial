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

1. Entre em https://snack.expo.dev com uma conta Expo.
2. No topo, escolha o **SDK 57**.
3. Importe o projeto: arraste para o Snack as pastas `app/`, `hooks/`,
   `utils/`, `constants/`, `components/`, `assets/` e os arquivos
   `supabaseConfig.ts`, `app.json` e `package.json`
   (ou use a opção de importar repositório Git, se aparecer no menu).
4. Confira em `package.json` do Snack se as dependências foram reconhecidas.
   Se o Snack pedir para adicionar alguma, aceite.
5. No painel da direita, escolha **Web** para rodar no navegador, ou
   **My Device** para abrir no celular pelo Expo Go (QR code).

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
