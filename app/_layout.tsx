import { Session } from "@supabase/supabase-js";
import { Stack, router, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { PerfilProvider } from "../hooks/use-perfil";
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
    const telaLiberadaLogado = (segments as string[])[1] === "adicionar-dispositivo";

    if (!session && !naAreaAuth) {
      router.replace("/(auth)/login");
    } else if (session && naAreaAuth && !telaLiberadaLogado) {
      router.replace("/(tabs)");
    }
  }, [session, carregando, segments]);

  return (
    <PerfilProvider userId={session?.user.id ?? null}>
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="usuarios" />
      </Stack>
      {carregando && (
        <View style={styles.carregando}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}
    </View>
    </PerfilProvider>
  );
}

const styles = StyleSheet.create({
  carregando: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0f0f1a",
    justifyContent: "center",
    alignItems: "center",
  },
});
