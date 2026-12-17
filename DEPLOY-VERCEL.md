# Versão web (desktop) na Vercel

O mesmo código do app vira um site. No computador (janela com 900 px ou
mais) o site usa um layout próprio: menu lateral, painel em duas colunas e
gráfico do histórico na largura da tela. Em janela estreita ou no celular,
fica igual ao app.

O que muda só na web (o APK continua igual):

- `hooks/use-desktop.ts`: decide quando usar o layout de computador.
- `components/dialogo-web.tsx`: no navegador o `Alert.alert` não aparece;
  ele é trocado por uma janela própria com os mesmos botões
  (Esc cancela, Enter confirma).
- `hooks/use-notificacoes.web.ts`: alertas de temperatura/umidade viram
  notificação do sistema (canto da tela do PC).
- `app.json` → `web.output: "single"`: o site é uma SPA (uma página só).
- `vercel.json`: comando de build e redirecionamento de todas as rotas
  para o `index.html`.

## 1. Testar no PC antes de publicar

```bash
npm install
npx expo export --platform web   # gera a pasta dist/
npx serve dist --single          # abre em http://localhost:3000
```

Ou, durante o desenvolvimento: `npx expo start --web`.

## 2. Publicar na Vercel

1. Entre em <https://vercel.com> com a conta do GitHub.
2. **Add New… → Project** e importe o repositório `vitorsyn/sensorial`.
3. Em **Framework Preset**, deixe **Other**. Build, install e pasta de
   saída já vêm do `vercel.json` (não precisa mudar nada).
4. **Deploy**. No fim aparece a URL, por exemplo
   `https://sensorial.vercel.app`.

A Vercel publica de novo sozinha a cada push na branch escolhida como
produção (por padrão, `main`). Para publicar outra branch, troque em
**Settings → Git → Production Branch**.

## 3. Liberar a URL no Supabase (obrigatório)

Sem isso, os links de confirmação de cadastro e de troca de senha enviados
por e-mail não voltam para o site.

No painel do Supabase: **Authentication → URL Configuration → Redirect
URLs → Add URL** e adicione:

```
https://SEU-PROJETO.vercel.app/**
```

Se quiser que as prévias da Vercel (deploys de outras branches) também
funcionem, adicione também `https://*-SEU-USUARIO.vercel.app/**`.

Os códigos de 6 dígitos que chegam no e-mail funcionam mesmo sem esse
passo; só o link depende dele.

## 4. Conferir

- Login, cadastro e "Esqueceu a senha?" mostram as mensagens na janela
  do site.
- Painel com as leituras ao vivo (MQTT por WebSocket seguro, porta 8884).
- Na primeira vez o navegador pede permissão para notificações: aceite
  para ver os alertas no canto da tela.
