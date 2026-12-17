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
import { comTempoLimite, mensagemErroAuth } from "../../utils/erros";

export default function CadastroScreen() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleCadastro() {
    if (!nome || !email || !senha || !confirmar) {
      Alert.alert("Atenção", "Preencha todos os campos.");
      return;
    }
    if (senha !== confirmar) {
      Alert.alert("Atenção", "As senhas não coincidem.");
      return;
    }
    if (senha.length < 6) {
      Alert.alert("Atenção", "A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      Alert.alert("Atenção", "Digite um e-mail válido.");
      return;
    }

    setCarregando(true);
    try {
      const { data, error } = await comTempoLimite(
        supabase.auth.signUp({
          email: emailLimpo,
          password: senha,
          options: {
            data: { nome: nome.trim() },
            // Link do e-mail volta para o app (antes ia para o localhost)
            emailRedirectTo: urlDeRetorno(),
          },
        }),
      );

      if (error) {
        Alert.alert("Erro no cadastro", mensagemErroAuth(error));
        return;
      }

      // E-mail já cadastrado: o Supabase não devolve erro (para não revelar
      // quem tem conta), mas manda um usuário sem "identities".
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        Alert.alert(
          "E-mail já cadastrado",
          "Já existe uma conta com este e-mail. Entre com sua senha ou use \"Esqueceu a senha?\".",
          [
            { text: "Cancelar", style: "cancel" },
            { text: "Ir para o login", onPress: () => router.replace("/(auth)/login") },
          ],
        );
        return;
      }

      // A conta só entra no app depois de confirmar o e-mail
      if (data.session && !data.user?.email_confirmed_at) {
        await supabase.auth.signOut();
      }

      if (data.session && data.user?.email_confirmed_at) {
        // Projeto com confirmação de e-mail desligada: já entra direto
        return;
      }

      router.replace({
        pathname: "/(auth)/confirmacao-email",
        params: { tipo: "cadastro", email: emailLimpo },
      });
    } catch (e) {
      Alert.alert("Erro no cadastro", mensagemErroAuth(e));
    } finally {
      setCarregando(false);
    }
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
        <Text style={styles.subtitulo}>
          Crie sua conta para monitoramento IoT
        </Text>

        <Text style={styles.label}>Nome completo</Text>
        <TextInput
          style={styles.input}
          placeholder="Seu nome completo"
          placeholderTextColor="#475569"
          value={nome}
          onChangeText={setNome}
        />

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

        <Text style={styles.label}>Confirmar senha</Text>
        <CampoSenha value={confirmar} onChangeText={setConfirmar} />

        <TouchableOpacity
          style={[styles.botao, carregando && styles.botaoDesabilitado]}
          onPress={handleCadastro}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.botaoTexto}>Cadastrar</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.rodape}>
          Já tem uma conta?{" "}
          <Link href="/(auth)/login" style={styles.linkAzul}>
            Entrar
          </Link>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 28 },
  titulo: { fontSize: 36, fontWeight: "bold", color: "#fff", marginBottom: 6 },
  subtitulo: { color: "#94a3b8", fontSize: 14, marginBottom: 32 },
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
  botao: {
    backgroundColor: "#4CAF50",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 28,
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
