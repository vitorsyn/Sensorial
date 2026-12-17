// Gráfico das leituras das últimas 24h no painel (usado no layout de PC,
// para aproveitar o espaço da coluna da esquerda)
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-chart-kit";

export type Ponto24h = { temperatura: number; umidade: number; quando: number };

const MAX_PONTOS = 48;
const ROTULOS = 6;

export function Grafico24h({ pontos }: { pontos: Ponto24h[] }) {
  const [largura, setLargura] = useState(0);

  // Até 48 pontos, para o gráfico continuar legível
  const passo = Math.max(1, Math.ceil(pontos.length / MAX_PONTOS));
  const amostra = pontos.filter((_, i) => i % passo === 0 || i === pontos.length - 1);
  const cadaRotulo = Math.max(1, Math.ceil(amostra.length / ROTULOS));
  const rotulos = amostra.map((p, i) =>
    i % cadaRotulo === 0
      ? new Date(p.quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : "",
  );

  return (
    <View style={styles.caixa} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {amostra.length < 2 ? (
        <Text style={styles.vazio}>
          O gráfico aparece quando houver pelo menos duas leituras gravadas nas últimas 24h.
        </Text>
      ) : (
        largura > 0 && (
          <LineChart
            data={{
              labels: rotulos,
              datasets: [
                { data: amostra.map((p) => p.temperatura), color: () => "#a78bfa", strokeWidth: 2 },
                { data: amostra.map((p) => p.umidade), color: () => "#2dd4bf", strokeWidth: 2 },
              ],
              legend: ["Temperatura (°C)", "Umidade (%)"],
            }}
            width={largura}
            height={260}
            withDots={amostra.length <= 24}
            chartConfig={{
              backgroundColor: "#1e1e2e",
              backgroundGradientFrom: "#1e1e2e",
              backgroundGradientTo: "#1e1e2e",
              decimalPlaces: 1,
              color: () => "#475569",
              labelColor: () => "#94a3b8",
              propsForDots: { r: "3" },
              propsForBackgroundLines: { stroke: "#2d2d3e" },
            }}
            bezier
            withOuterLines={false}
            style={styles.grafico}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: {
    backgroundColor: "#1e1e2e",
    borderRadius: 16,
    paddingVertical: 12,
    overflow: "hidden",
    minHeight: 120,
    justifyContent: "center",
  },
  grafico: { marginLeft: -8 },
  vazio: { color: "#64748b", fontSize: 13, textAlign: "center", padding: 16 },
});
