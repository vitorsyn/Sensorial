// No navegador o Alert.alert do React Native não mostra nada. Aqui ele é
// trocado (só na web) por uma janela própria, com os mesmos botões do
// celular. Assim as telas continuam chamando Alert.alert normalmente.
import { useEffect, useState } from "react";
import {
  Alert,
  AlertButton,
  AlertOptions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Dialogo = {
  id: number;
  titulo: string;
  mensagem?: string;
  botoes: AlertButton[];
  opcoes?: AlertOptions;
};

let fila: Dialogo[] = [];
let proximoId = 1;
const ouvintes = new Set<(f: Dialogo[]) => void>();

function avisarOuvintes() {
  for (const o of ouvintes) o(fila);
}

function mostrar(titulo: string, mensagem?: string, botoes?: AlertButton[], opcoes?: AlertOptions) {
  fila = [
    ...fila,
    {
      id: proximoId++,
      titulo,
      mensagem,
      botoes: botoes && botoes.length > 0 ? botoes : [{ text: "OK" }],
      opcoes,
    },
  ];
  avisarOuvintes();
}

function fechar(id: number) {
  fila = fila.filter((d) => d.id !== id);
  avisarOuvintes();
}

if (Platform.OS === "web") {
  Alert.alert = mostrar;
}

export function DialogoWeb() {
  const [itens, setItens] = useState<Dialogo[]>(fila);

  useEffect(() => {
    ouvintes.add(setItens);
    return () => {
      ouvintes.delete(setItens);
    };
  }, []);

  const atual = itens[0];

  function apertar(botao: AlertButton) {
    if (!atual) return;
    fechar(atual.id);
    botao.onPress?.();
  }

  function cancelar() {
    if (!atual) return;
    const botaoCancelar = atual.botoes.find((b) => b.style === "cancel");
    if (botaoCancelar) return apertar(botaoCancelar);
    if (atual.botoes.length === 1) return apertar(atual.botoes[0]);
    if (atual.opcoes?.cancelable) {
      fechar(atual.id);
      atual.opcoes.onDismiss?.();
    }
  }

  // Esc cancela, Enter aperta o botão principal (o último que não é "cancelar")
  useEffect(() => {
    if (!atual || typeof window === "undefined") return;
    function tecla(e: KeyboardEvent) {
      if (!atual) return;
      if (e.key === "Escape") {
        e.preventDefault();
        cancelar();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const principal = [...atual.botoes].reverse().find((b) => b.style !== "cancel") ?? atual.botoes[0];
        apertar(principal);
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  if (!atual) return null;

  return (
    <View style={styles.fundo} accessibilityRole="alert">
      <Pressable style={StyleSheet.absoluteFill} onPress={cancelar} accessibilityLabel="Fechar" />
      <View style={styles.caixa}>
        <Text style={styles.titulo}>{atual.titulo}</Text>
        {!!atual.mensagem && <Text style={styles.mensagem}>{atual.mensagem}</Text>}
        <View style={styles.botoes}>
          {atual.botoes.map((b, i) => (
            <Pressable
              key={i}
              onPress={() => apertar(b)}
              style={({ pressed }) => [
                styles.botao,
                b.style === "cancel" && styles.botaoCancelar,
                b.style === "destructive" && styles.botaoPerigo,
                pressed && styles.botaoHover,
              ]}
            >
              <Text
                style={[
                  styles.botaoTexto,
                  b.style === "cancel" && styles.botaoTextoCancelar,
                ]}
              >
                {b.text ?? "OK"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    zIndex: 1000,
  },
  caixa: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "#1e1e2e",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2d2d3e",
    padding: 24,
  },
  titulo: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  mensagem: { color: "#cbd5e1", fontSize: 14, lineHeight: 21 },
  botoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 20,
  },
  botao: {
    backgroundColor: "#7c3aed",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  botaoCancelar: { backgroundColor: "transparent", borderWidth: 1, borderColor: "#2d2d3e" },
  botaoPerigo: { backgroundColor: "#dc2626" },
  botaoHover: { opacity: 0.85 },
  botaoTexto: { color: "#fff", fontWeight: "600", fontSize: 14 },
  botaoTextoCancelar: { color: "#94a3b8" },
});
