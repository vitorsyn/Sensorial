import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

// Campo de senha com botão de mostrar/ocultar.
// O ícone mostra o ESTADO atual do campo:
//   🙈 (olhos tapados) = senha oculta  ·  👁️ (olho aberto) = senha visível
// e o texto ao lado diz o que o toque faz ("Mostrar" / "Ocultar").
export function CampoSenha(props: Omit<TextInputProps, "secureTextEntry">) {
  const [visivel, setVisivel] = useState(false);
  return (
    <View style={styles.linha}>
      <TextInput
        placeholder="••••••••"
        placeholderTextColor="#475569"
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        style={[styles.input, props.style]}
        secureTextEntry={!visivel}
      />
      <TouchableOpacity
        onPress={() => setVisivel((v) => !v)}
        style={styles.botao}
        accessibilityRole="button"
        accessibilityLabel={visivel ? "Ocultar senha" : "Mostrar senha"}
        testID="alternar-senha"
      >
        <Text style={styles.icone}>{visivel ? "👁️" : "🙈"}</Text>
        <Text style={styles.acao} maxFontSizeMultiplier={1.4}>
          {visivel ? "Ocultar" : "Mostrar"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#1e1e2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d3e",
    color: "#fff",
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  botao: { paddingHorizontal: 6, paddingVertical: 4, alignItems: "center" },
  icone: { fontSize: 18 },
  acao: { color: "#94a3b8", fontSize: 10, marginTop: 2 },
});
