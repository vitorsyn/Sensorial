import { Session } from "@supabase/supabase-js";
import { Stack, router, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { supabase } from "../supabaseConfig";

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const segments = useSegments();

  useEffect(() => {
    // Verificar sessão atual
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setCarregando(false);
    });

    // Só guarda a sessão aqui. Navegar dentro deste callback dispara antes
    // do Stack existir ("Attempted to navigate before mounting the Root
    // Layout") e também a cada renovação de token, tirando o usuário da tela.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Redireciona conforme a sessão, depois que o Stack já está montado
  useEffect(() => {
    if (carregando) return;
    const naAreaAuth = segments[0] === "(auth)";
    const telaLiberadaLogado =
      (segments as string[])[1] === "adicionar-dispositivo";

    if (!session && !naAreaAuth) {
      router.replace("/(auth)/login");
    } else if (session && naAreaAuth && !telaLiberadaLogado) {
      router.replace("/(tabs)");
    }
  }, [session, carregando, segments]);

  return (
    <View style={styles.fundo}>
      <View style={styles.app}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        {carregando && (
          <View style={styles.carregando}>
            <ActivityIndicator size="large" color="#4CAF50" />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: "#07070d" },
  // No navegador (apresentação no PC) o app fica com largura de celular,
  // centralizado, em vez de esticar pela tela toda.
  app: {
    flex: 1,
    width: "100%",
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
