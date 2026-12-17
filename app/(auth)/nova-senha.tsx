import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import { Alert } from "../../utils/avisos";
import { CampoSenha } from "../../components/campo-senha";
import { supabase } from "../../supabaseConfig";
import { estadoRecuperacao } from "../../utils/auth-links";
import { comTempoLimite, mensagemErroAuth } from "../../utils/erros";

// Aberta pelo link ou pelo código de recuperação de senha
export default function NovaSenhaScreen() {
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function handleSalvar() {
    if (senha.length < 6) {
      Alert.alert("Atenção", "A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmar) {
      Alert.alert("Atenção", "As senhas não coincidem.");
      return;
    }
    setSalvando(true);
    try {
      const { error } = await comTempoLimite(supabase.auth.updateUser({ password: senha }));
      if (error) {
        Alert.alert("Não foi possível trocar a senha", mensagemErroAuth(error));
        return;
      }
      estadoRecuperacao.pendente = false;
      await supabase.auth.signOut();
      Alert.alert("Senha alterada ✅", "Entre com a sua nova senha.");
      router.replace("/(auth)/login");
    } catch (e) {
      Alert.alert("Não foi possível trocar a senha", mensagemErroAuth(e));
    } finally {
      setSalvando(false);
    }
  }

  async function handleCancelar() {
    estadoRecuperacao.pendente = false;
    await supabase.auth.signOut();
    router.replace("/(auth)/login");
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Nova senha</Text>
        <Text style={styles.subtitulo}>Escolha uma nova senha para sua conta.</Text>

        <Text style={styles.label}>Nova senha</Text>
        <CampoSenha value={senha} onChangeText={setSenha} />

        <Text style={styles.label}>Confirmar nova senha</Text>
        <CampoSenha value={confirmar} onChangeText={setConfirmar} />

        <TouchableOpacity
          style={[styles.botao, salvando && { opacity: 0.6 }]}
          onPress={handleSalvar}
          disabled={salvando}
        >
          {salvando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.botaoTexto}>Salvar nova senha</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleCancelar}>
          <Text style={styles.cancelar}>Cancelar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 28 },
  titulo: { fontSize: 32, fontWeight: "bold", color: "#fff", marginBottom: 6 },
  subtitulo: { color: "#94a3b8", fontSize: 14, marginBottom: 24 },
  label: { color: "#94a3b8", fontSize: 13, marginBottom: 6, marginTop: 16 },
  botao: {
    backgroundColor: "#4CAF50",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 28,
  },
  botaoTexto: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  cancelar: { color: "#94a3b8", textAlign: "center", marginTop: 20, fontSize: 14 },
});
