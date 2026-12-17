import { Link, router } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
} from "react-native";
import { Alert } from "../../utils/avisos";
import { CampoSenha } from "../../components/campo-senha";
import { supabase } from "../../supabaseConfig";
import { urlDeRetorno } from "../../utils/auth-links";
import { comTempoLimite, ehErroDeRede, mensagemErroAuth, MSG_SEM_INTERNET } from "../../utils/erros";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleLogin() {
    if (!email || !senha) {
      Alert.alert("Atenção", "Preencha e-mail e senha.");
      return;
    }

    setCarregando(true);
    try {
      const { data, error } = await comTempoLimite(
        supabase.auth.signInWithPassword({ email: email.trim(), password: senha }),
      );

      if (error) {
        if (error.code === "email_not_confirmed") {
          avisarEmailNaoConfirmado();
        } else {
          Alert.alert("Erro ao entrar", mensagemErroAuth(error));
        }
        return;
      }

      // Conta que ainda não confirmou o e-mail não entra no app
      if (data.user && !data.user.email_confirmed_at) {
        await supabase.auth.signOut();
        avisarEmailNaoConfirmado();
      }
      // Se deu certo, o _layout redireciona para o painel
    } catch (e) {
      Alert.alert("Erro ao entrar", ehErroDeRede(e) ? MSG_SEM_INTERNET : mensagemErroAuth(e));
    } finally {
      setCarregando(false);
    }
  }

  function avisarEmailNaoConfirmado() {
    Alert.alert(
      "Confirme seu e-mail",
      "Sua conta ainda não foi confirmada. Abra o link ou use o código que enviamos para o seu e-mail.",
      [
        { text: "OK", style: "cancel" },
        {
          text: "Já tenho o código",
          onPress: () =>
            router.push({
              pathname: "/(auth)/confirmacao-email",
              params: { tipo: "cadastro", email: email.trim() },
            }),
        },
        { text: "Reenviar e-mail", onPress: reenviarConfirmacao },
      ],
    );
  }

  async function reenviarConfirmacao() {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: urlDeRetorno() },
    });
    if (error) {
      Alert.alert("Não foi possível reenviar", mensagemErroAuth(error));
      return;
    }
    router.push({
      pathname: "/(auth)/confirmacao-email",
      params: { tipo: "cadastro", email: email.trim() },
    });
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Sensorial</Text>

        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          placeholder="exemplo@sensorial.io"
          placeholderTextColor="#475569"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Senha</Text>
        <CampoSenha value={senha} onChangeText={setSenha} />

        <TouchableOpacity
          onPress={() => router.push({ pathname: "/(auth)/recuperar-senha", params: { email: email.trim() } })}
        >
          <Text style={styles.linkVerde}>Esqueceu a senha?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.botao, carregando && styles.botaoDesabilitado]}
          onPress={handleLogin}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.botaoTexto}>Entrar</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.rodape}>
          Não tem uma conta?{" "}
          <Link href="/(auth)/cadastro" style={styles.linkAzul}>
            Cadastre-se
          </Link>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 28 },
  titulo: { fontSize: 36, fontWeight: "bold", color: "#fff", marginBottom: 40 },
  label: { color: "#94a3b8", fontSize: 13, marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: "#1e1e2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d3e",
    color: "#fff",
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 4,
  },
  linkVerde: {
    color: "#4CAF50",
    fontSize: 13,
    textAlign: "right",
    marginTop: 8,
    marginBottom: 28,
  },
  botao: {
    backgroundColor: "#4CAF50",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  botaoDesabilitado: { opacity: 0.6 },
  botaoTexto: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  rodape: {
    color: "#475569",
    textAlign: "center",
    marginTop: 32,
    fontSize: 13,
  },
  linkAzul: { color: "#60A5FA" },
});
