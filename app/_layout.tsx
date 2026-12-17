import { Session } from "@supabase/supabase-js";
import { Stack, router, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { AvisoSemConexao } from "../components/aviso-sem-conexao";
import { useConexao } from "../hooks/use-conexao";
import { PerfilProvider } from "../hooks/use-perfil";
import { supabase } from "../supabaseConfig";
import { CAMINHO_CALLBACK, estadoRecuperacao } from "../utils/auth-links";

// Conta que ainda não confirmou o e-mail não pode usar o app
function sessaoValida(session: Session | null): Session | null {
  if (session && !session.user.email_confirmed_at) {
    // setTimeout: o Supabase não recomenda chamar outros métodos dentro
    // do onAuthStateChange (pode travar)
    setTimeout(() => supabase.auth.signOut(), 0);
    return null;
  }
  return session;
}

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const segments = useSegments();
  const { online, verificar } = useConexao();

  useEffect(() => {
    // Verificar sessão atual (funciona offline: vem do armazenamento local)
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => setSession(sessaoValida(session)))
      .catch(() => setSession(null))
      .finally(() => setCarregando(false));

    // Só guarda a sessão aqui. Navegar dentro deste callback dispara antes
    // do Stack existir ("Attempted to navigate before mounting the Root
    // Layout") e também a cada renovação de token, tirando o usuário da tela.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === "PASSWORD_RECOVERY") estadoRecuperacao.pendente = true;
      setSession(sessaoValida(session));
    });

    return () => subscription.unsubscribe();
  }, []);

  // Redireciona conforme a sessão, depois que o Stack já está montado
  useEffect(() => {
    if (carregando) return;
    const seg = segments as string[];
    if (seg[0] === CAMINHO_CALLBACK) return; // tela trata o link do e-mail
    const naAreaAuth = seg[0] === "(auth)";
    const tela = seg[1];

    if (session && estadoRecuperacao.pendente) {
      if (tela !== "nova-senha") router.replace("/(auth)/nova-senha");
      return;
    }

    const telaLiberadaLogado = tela === "adicionar-dispositivo";
    if (!session && (!naAreaAuth || tela === "adicionar-dispositivo" || tela === "nova-senha")) {
      router.replace("/(auth)/login");
    } else if (session && naAreaAuth && !telaLiberadaLogado) {
      router.replace("/(tabs)");
    }
  }, [session, carregando, segments]);

  return (
    <PerfilProvider userId={session?.user.id ?? null}>
      <View style={styles.fundo}>
        <View style={styles.app}>
        {!online && <AvisoSemConexao onTentar={verificar} />}
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="usuarios" />
            <Stack.Screen name={CAMINHO_CALLBACK} />
          </Stack>
          {carregando && (
            <View style={styles.carregando}>
              <ActivityIndicator size="large" color="#4CAF50" />
            </View>
          )}
        </View>
        </View>
      </View>
    </PerfilProvider>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: "#07070d" },
  // No navegador (apresentação no PC) o app fica com largura de celular,
  // centralizado, em vez de esticar pela tela toda.
  app: {
    flex: 1,
    width: "100%",
    backgroundColor: "#0f0f1a",
    ...(Platform.OS === "web" && {
      maxWidth: 480,
      alignSelf: "center",
      overflow: "hidden",
    }),
  },
  carregando: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0f0f1a",
    justifyContent: "center",
    alignItems: "center",
  },
});
