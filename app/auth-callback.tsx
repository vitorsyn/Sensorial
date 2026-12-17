import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { estadoRecuperacao, ehLinkDeAuth, processarLinkDeAuth } from "../utils/auth-links";

// Destino dos links enviados por e-mail (confirmação de cadastro e
// recuperação de senha). Ex.: sensorial://auth-callback#access_token=...
export default function AuthCallbackScreen() {
  const urlDoApp = Linking.useURL();
  const [erro, setErro] = useState<string | null>(null);
  const processado = useRef(false);

  useEffect(() => {
    const url =
      Platform.OS === "web" && typeof window !== "undefined" ? window.location.href : urlDoApp;
    if (!url || processado.current) return;
    if (!ehLinkDeAuth(url)) {
      router.replace("/(auth)/login");
      return;
    }
    processado.current = true;

    const recuperacao = url.includes("type=recovery");
    if (recuperacao) estadoRecuperacao.pendente = true;

    processarLinkDeAuth(url).then((r) => {
      if (!r.ok) {
        estadoRecuperacao.pendente = false;
        setErro(r.erro);
        return;
      }
      if (r.tipo === "recovery") {
        estadoRecuperacao.pendente = true;
        router.replace("/(auth)/nova-senha");
      } else {
        router.replace("/(tabs)");
      }
    });
  }, [urlDoApp]);

  return (
    <View style={styles.container}>
      {erro ? (
        <>
          <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Link inválido</Text>
          <Text style={styles.texto}>{erro}</Text>
          <TouchableOpacity style={styles.botao} onPress={() => router.replace("/(auth)/login")}>
            <Text style={styles.botaoTexto}>Ir para o login</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.texto}>Validando o link do e-mail...</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f1a",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 16,
  },
  titulo: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  texto: { color: "#94a3b8", fontSize: 14, textAlign: "center" },
  botao: { backgroundColor: "#4CAF50", borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  botaoTexto: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
