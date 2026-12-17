import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Alert } from "../../utils/avisos";
import { supabase } from "../../supabaseConfig";
import { estadoRecuperacao, urlDeRetorno } from "../../utils/auth-links";
import { comTempoLimite, mensagemErroAuth } from "../../utils/erros";

const ESPERA_REENVIO_S = 60;

// Tela mostrada depois do cadastro (tipo=cadastro) e depois do pedido de
// recuperação de senha (tipo=recuperacao). Antes as duas usavam o mesmo
// texto de recuperação, e o reenvio levava para a tela de recuperar senha.
export default function ConfirmacaoEmailScreen() {
  const params = useLocalSearchParams<{ tipo?: string; email?: string }>();
  const recuperacao = params.tipo === "recuperacao";
  const email = params.email ?? "";

  const [codigo, setCodigo] = useState("");
  const [validando, setValidando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO_S);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function handleValidarCodigo() {
    const token = codigo.replace(/\D/g, "");
    if (token.length < 6) {
      Alert.alert("Atenção", "Digite o código de 6 dígitos que chegou no seu e-mail.");
      return;
    }
    if (!email) {
      Alert.alert("Atenção", "Volte e informe seu e-mail novamente.");
      return;
    }
    setValidando(true);
    if (recuperacao) estadoRecuperacao.pendente = true;
    try {
      const { error } = await comTempoLimite(
        supabase.auth.verifyOtp({
          email,
          token,
          type: recuperacao ? "recovery" : "signup",
        }),
      );
      if (error) {
        estadoRecuperacao.pendente = false;
        Alert.alert("Código inválido", mensagemErroAuth(error));
        return;
      }
      if (recuperacao) {
        router.replace("/(auth)/nova-senha");
      } else {
        Alert.alert("E-mail confirmado ✅", "Sua conta está ativa. Bem-vindo ao Sensorial!");
        // O _layout leva para o painel assim que a sessão é aberta
      }
    } catch (e) {
      estadoRecuperacao.pendente = false;
      Alert.alert("Código inválido", mensagemErroAuth(e));
    } finally {
      setValidando(false);
    }
  }

  async function handleReenviar() {
    if (!email) {
      router.replace(recuperacao ? "/(auth)/recuperar-senha" : "/(auth)/cadastro");
      return;
    }
    setReenviando(true);
    try {
      const { error } = await comTempoLimite<{ error: unknown }>(
        recuperacao
          ? supabase.auth.resetPasswordForEmail(email, { redirectTo: urlDeRetorno() })
          : supabase.auth.resend({
              type: "signup",
              email,
              options: { emailRedirectTo: urlDeRetorno() },
            }),
      );
      if (error) {
        Alert.alert("Não foi possível reenviar", mensagemErroAuth(error));
        return;
      }
      setEspera(ESPERA_REENVIO_S);
      Alert.alert("E-mail reenviado", `Enviamos uma nova mensagem para ${email}.`);
    } catch (e) {
      Alert.alert("Não foi possível reenviar", mensagemErroAuth(e));
    } finally {
      setReenviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Sensorial</Text>
        <Text style={styles.subtitulo}>
          {recuperacao ? "Recuperação de senha" : "Confirmação de cadastro"}
        </Text>

        <View style={styles.card}>
          <Text style={styles.icone}>✉️</Text>
          <Text style={styles.cardTitulo}>Verifique seu e-mail</Text>
          <Text style={styles.cardTexto}>
            {recuperacao
              ? "Enviamos um link para criar uma nova senha"
              : "Enviamos um link para confirmar sua conta"}
            {email ? ` para ${email}` : ""}. Abra o link no celular com o app
            instalado ou digite abaixo o código que veio no e-mail.
          </Text>
          <Text style={styles.cardDica}>Não chegou? Confira a caixa de spam.</Text>
        </View>

        <Text style={styles.label}>Código do e-mail</Text>
        <TextInput
          style={styles.inputCodigo}
          placeholder="000000"
          placeholderTextColor="#475569"
          keyboardType="number-pad"
          maxLength={10}
          value={codigo}
          onChangeText={setCodigo}
        />

        <TouchableOpacity
          style={[styles.botaoPrimario, validando && styles.desabilitado]}
          onPress={handleValidarCodigo}
          disabled={validando}
        >
          {validando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.botaoTexto}>
              {recuperacao ? "Continuar" : "Confirmar e-mail"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.botaoSecundario, (espera > 0 || reenviando) && styles.desabilitado]}
          onPress={handleReenviar}
          disabled={espera > 0 || reenviando}
        >
          <Text style={styles.botaoTextoSecundario}>
            {reenviando
              ? "Reenviando..."
              : espera > 0
                ? `Reenviar e-mail (${espera}s)`
                : "Reenviar e-mail"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.rodape}>
          {recuperacao ? "Lembrou a senha? " : "Já confirmou? "}
          <Text style={styles.linkAzul} onPress={() => router.replace("/(auth)/login")}>
            Entrar
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  scroll: { flexGrow: 1, padding: 28, justifyContent: "center" },
  titulo: { fontSize: 36, fontWeight: "bold", color: "#fff", marginBottom: 6 },
  subtitulo: { color: "#94a3b8", fontSize: 14, marginBottom: 24 },
  card: {
    backgroundColor: "#1e1e2e",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
  },
  icone: { fontSize: 40, marginBottom: 12 },
  cardTitulo: { color: "#fff", fontSize: 20, fontWeight: "bold", marginBottom: 10, textAlign: "center" },
  cardTexto: { color: "#94a3b8", fontSize: 13, textAlign: "center", lineHeight: 20 },
  cardDica: { color: "#475569", fontSize: 12, textAlign: "center", marginTop: 10 },
  label: { color: "#94a3b8", fontSize: 13, marginBottom: 6, marginTop: 8 },
  inputCodigo: {
    backgroundColor: "#1e1e2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d3e",
    color: "#4CAF50",
    fontSize: 22,
    fontWeight: "bold",
    letterSpacing: 6,
    textAlign: "center",
    paddingVertical: 12,
    marginBottom: 12,
  },
  botaoPrimario: {
    backgroundColor: "#4CAF50",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  botaoSecundario: {
    backgroundColor: "#1e1e2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d3e",
    paddingVertical: 14,
    alignItems: "center",
  },
  desabilitado: { opacity: 0.6 },
  botaoTexto: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  botaoTextoSecundario: { color: "#94a3b8", fontWeight: "bold", fontSize: 16 },
  rodape: { color: "#475569", textAlign: "center", marginTop: 28, fontSize: 13 },
  linkAzul: { color: "#60A5FA" },
});
