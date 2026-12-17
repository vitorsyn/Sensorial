// Entrada usada SÓ no Expo Snack. O Snack não suporta o require.context
// que o Expo Router usa para achar as telas, então listamos as rotas na mão.
// No celular / `npx expo start` o app continua usando "expo-router/entry".
import { ExpoRoot, Redirect } from "expo-router";

import * as RootLayout from "./app/_layout";
import * as AuthLayout from "./app/(auth)/_layout";
import * as AdicionarDispositivo from "./app/(auth)/adicionar-dispositivo";
import * as Cadastro from "./app/(auth)/cadastro";
import * as ConfirmacaoEmail from "./app/(auth)/confirmacao-email";
import * as Login from "./app/(auth)/login";
import * as NovaSenha from "./app/(auth)/nova-senha";
import * as RecuperarSenha from "./app/(auth)/recuperar-senha";
import * as TabsLayout from "./app/(tabs)/_layout";
import * as Historico from "./app/(tabs)/explore";
import * as Monitor from "./app/(tabs)/index";
import * as Configuracoes from "./app/(tabs)/settings";
import * as AuthCallback from "./app/auth-callback";
import * as Usuarios from "./app/usuarios";

// A prévia web do Snack abre em ".../index.html?initialUrl=...", um caminho
// que não existe no app. Qualquer rota desconhecida vai para o login; se
// já houver sessão, o app/_layout.tsx leva direto para o Monitor.
function RotaNaoEncontrada() {
  return <Redirect href="/(auth)/login" />;
}

const rotas = {
  "./+not-found.tsx": { default: RotaNaoEncontrada },
  "./_layout.tsx": RootLayout,
  "./(auth)/_layout.tsx": AuthLayout,
  "./(auth)/adicionar-dispositivo.tsx": AdicionarDispositivo,
  "./(auth)/cadastro.tsx": Cadastro,
  "./(auth)/confirmacao-email.tsx": ConfirmacaoEmail,
  "./(auth)/login.tsx": Login,
  "./(auth)/nova-senha.tsx": NovaSenha,
  "./(auth)/recuperar-senha.tsx": RecuperarSenha,
  "./(tabs)/_layout.tsx": TabsLayout,
  "./(tabs)/explore.tsx": Historico,
  "./(tabs)/index.tsx": Monitor,
  "./(tabs)/settings.tsx": Configuracoes,
  "./auth-callback.tsx": AuthCallback,
  "./usuarios.tsx": Usuarios,
};

function contexto(chave) {
  return rotas[chave];
}
contexto.keys = () => Object.keys(rotas);
contexto.resolve = (chave) => chave;
contexto.id = "./app";

export default function App() {
  return <ExpoRoot context={contexto} />;
}
