import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Faixa vermelha no topo enquanto o app estiver sem internet
export function AvisoSemConexao({ onTentar }: { onTentar: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.faixa, { paddingTop: insets.top + 8 }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID="aviso-sem-conexao"
    >
      <Text style={styles.texto}>
        📵 Sem conexão com a internet. Os dados podem estar desatualizados.
      </Text>
      <TouchableOpacity onPress={onTentar} style={styles.botao}>
        <Text style={styles.botaoTexto}>Tentar de novo</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    backgroundColor: "#b91c1c",
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  texto: { color: "#fff", fontSize: 13, fontWeight: "600", flexShrink: 1, flexGrow: 1, flexBasis: 200 },
  botao: {
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  botaoTexto: { color: "#fff", fontSize: 12, fontWeight: "bold" },
});
