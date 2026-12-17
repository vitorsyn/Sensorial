import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import {
  LARGURA_MAXIMA_CONTEUDO,
  LARGURA_MENU_LATERAL,
  conteudoDesktop,
  useDesktop,
} from "../../hooks/use-desktop";
import { supabase } from "../../supabaseConfig";

// Quantas leituras buscar (limite padrão da API do Supabase) e quantos
// pontos desenhar no gráfico, para ele continuar legível.
const MAX_LEITURAS = 1000;
const MAX_PONTOS_GRAFICO = 60;
// Plano B caso o Realtime não esteja ligado: recarrega a cada 15 s
const INTERVALO_ATUALIZACAO_MS = 15000;

type Leitura = {
  id: number;
  temperatura: number;
  umidade: number;
  criado_em: string;
};

type Sensor = {
  id: number;
  tipo: string;
  dispositivo_id: number;
};

type Dispositivo = {
  id: number;
  nome: string;
};

type Periodo = "24h" | "7d" | "30d";

function inicioDoPeriodo(periodo: Periodo): Date {
  const agora = new Date();
  const inicio = new Date(agora);
  if (periodo === "24h") inicio.setHours(agora.getHours() - 24);
  else if (periodo === "7d") inicio.setDate(agora.getDate() - 7);
  else inicio.setDate(agora.getDate() - 30);
  return inicio;
}

// Pega até "max" pontos espalhados igualmente, sempre incluindo o último
function amostrar<T>(lista: T[], max: number): T[] {
  if (lista.length <= max) return lista;
  const passo = (lista.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => lista[Math.round(i * passo)]);
}

export default function HistoricoScreen() {
  const { width: larguraJanela } = useWindowDimensions();
  const desktop = useDesktop();
  // Largura útil do gráfico: no PC desconta o menu lateral e as margens
  const larguraGrafico = desktop
    ? Math.min(larguraJanela - LARGURA_MENU_LATERAL, LARGURA_MAXIMA_CONTEUDO) - 80
    : larguraJanela - 48;

  const [periodo, setPeriodo] = useState<Periodo>("24h");
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [dispAtivo, setDispAtivo] = useState<Dispositivo | null>(null);
  const [sensor, setSensor] = useState<Sensor | null>(null);
  const [carregando, setCarregando] = useState(true);

  const buscarDispositivos = useCallback(async () => {
    const { data, error } = await supabase
      .from("dispositivos")
      .select("id, nome")
      .eq("ativo", true)
      .order("criado_em", { ascending: true });

    // Sem internet: mantém o que já estava na tela
    if (error) {
      setCarregando(false);
      return;
    }
    if (data && data.length > 0) {
      setDispositivos(data);
      setDispAtivo((atual) => data.find((d) => d.id === atual?.id) ?? data[0]);
    } else {
      // Dispositivo removido em Configurações: limpa a tela
      setDispositivos([]);
      setDispAtivo(null);
      setSensor(null);
      setLeituras([]);
      setCarregando(false);
    }
  }, []);

  // Os efeitos abaixo dependem só dos IDs. Depender dos objetos criava um
  // loop: cada busca gerava um objeto novo, que disparava outra busca, e a
  // tela ficava em "Buscando dados..." para sempre.
  const dispId = dispAtivo?.id ?? null;
  const sensorId = sensor?.id ?? null;

  // Busca o sensor ativo quando muda o dispositivo
  useEffect(() => {
    if (dispId === null) return;
    let cancelado = false;
    (async () => {
      const { data } = await supabase
        .from("sensores")
        .select("id, tipo, dispositivo_id")
        .eq("dispositivo_id", dispId)
        .eq("ativo", true)
        .limit(1)
        .maybeSingle();
      if (cancelado) return;
      setSensor((atual) =>
        atual && data && atual.id === data.id ? atual : (data ?? null),
      );
      if (!data) {
        setLeituras([]);
        setCarregando(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [dispId]);

  // Busca as leituras mais recentes do período (do mais novo para o mais
  // antigo, depois inverte para o gráfico ficar em ordem cronológica)
  const buscarLeituras = useCallback(
    async (silencioso: boolean) => {
      if (sensorId === null) return;
      if (!silencioso) setCarregando(true);
      const { data, error } = await supabase
        .from("leituras")
        .select("id, temperatura, umidade, criado_em")
        .eq("sensor_id", sensorId)
        .gte("criado_em", inicioDoPeriodo(periodo).toISOString())
        .order("criado_em", { ascending: false })
        .limit(MAX_LEITURAS);

      if (error) console.error("Erro ao buscar leituras:", error.message);
      else setLeituras((data ?? []).reverse());
      setCarregando(false);
    },
    [sensorId, periodo],
  );

  // Carrega ao trocar sensor/período
  useEffect(() => {
    buscarLeituras(false);
  }, [buscarLeituras]);

  // Ao abrir ou voltar para esta aba: atualiza a lista de dispositivos
  useFocusEffect(
    useCallback(() => {
      buscarDispositivos();
    }, [buscarDispositivos]),
  );

  // Enquanto a aba estiver aberta, recarrega as leituras periodicamente
  // (plano B caso o Realtime não esteja ligado)
  useFocusEffect(
    useCallback(() => {
      if (sensorId === null) return;
      buscarLeituras(true);
      const timer = setInterval(
        () => buscarLeituras(true),
        INTERVALO_ATUALIZACAO_MS,
      );
      return () => clearInterval(timer);
    }, [sensorId, buscarLeituras]),
  );

  // Tempo real: cada leitura nova gravada pelo ESP32 entra no gráfico na hora
  useEffect(() => {
    if (sensorId === null) return;
    const canal = supabase
      .channel(`leituras-sensor-${sensorId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "leituras",
          filter: `sensor_id=eq.${sensorId}`,
        },
        (payload) => {
          const nova = payload.new as Leitura;
          setLeituras((atuais) => {
            if (atuais.some((l) => l.id === nova.id)) return atuais;
            const lista = [...atuais, nova];
            return lista.length > MAX_LEITURAS
              ? lista.slice(lista.length - MAX_LEITURAS)
              : lista;
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [sensorId]);

  // Pontos do gráfico (amostrados) e labels
  const pontos = amostrar(leituras, MAX_PONTOS_GRAFICO);
  const labels = pontos.map((l) => {
    const d = new Date(l.criado_em);
    if (periodo === "24h")
      return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });

  const step = Math.max(1, Math.floor(labels.length / 6));
  const labelsAmostrados = labels.map((l, i) =>
    i % step === 0 || i === labels.length - 1 ? l : "",
  );

  // Estatísticas usam todas as leituras buscadas, não só os pontos do gráfico
  const temperaturas = leituras.map((l) => l.temperatura);
  const umidades = leituras.map((l) => l.umidade);
  const tempGrafico = pontos.map((l) => l.temperatura);
  const umidGrafico = pontos.map((l) => l.umidade);

  const tempMedia = leituras.length
    ? (temperaturas.reduce((a, b) => a + b, 0) / leituras.length).toFixed(1)
    : "--";
  const umidMedia = leituras.length
    ? (umidades.reduce((a, b) => a + b, 0) / leituras.length).toFixed(1)
    : "--";
  const tempMaxima = leituras.length
    ? Math.max(...temperaturas).toFixed(1)
    : "--";
  const umidMaxima = leituras.length ? Math.max(...umidades).toFixed(1) : "--";
  const tempMinima = leituras.length
    ? Math.min(...temperaturas).toFixed(1)
    : "--";
  const umidMinima = leituras.length ? Math.min(...umidades).toFixed(1) : "--";

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, desktop && conteudoDesktop]}>
      <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Histórico de Dados</Text>
      <Text style={styles.subtitulo}>
        Comportamento dos sensores ao longo do tempo
      </Text>

      {/* Seletor de dispositivo */}
      {dispositivos.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.seletorScroll}
        >
          {dispositivos.map((d) => (
            <TouchableOpacity
              key={d.id}
              style={[
                styles.seletorBotao,
                dispAtivo?.id === d.id && styles.seletorBotaoAtivo,
              ]}
              onPress={() => setDispAtivo(d)}
            >
              <Text
                style={[
                  styles.seletorTexto,
                  dispAtivo?.id === d.id && styles.seletorTextoAtivo,
                ]}
              >
                {d.nome}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Filtros de período */}
      <View style={styles.filtros}>
        {(["24h", "7d", "30d"] as Periodo[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[
              styles.filtroBotao,
              periodo === p && styles.filtroBotaoAtivo,
            ]}
            onPress={() => setPeriodo(p)}
          >
            <Text
              style={[
                styles.filtroTexto,
                periodo === p && styles.filtroTextoAtivo,
              ]}
            >
              {p === "24h"
                ? "Últimas 24h"
                : p === "7d"
                  ? "Últimos 7 dias"
                  : "Últimos 30 dias"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Gráfico */}
      <View style={styles.graficoContainer}>
        <Text style={styles.graficoTitulo}>
          Temperatura e Umidade {sensor ? `— ${sensor.tipo}` : ""}
        </Text>

        {carregando ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#a78bfa" />
            <Text style={styles.loadingTexto}>Buscando dados...</Text>
          </View>
        ) : leituras.length === 0 ? (
          <View style={styles.loading}>
            <Text style={styles.loadingTexto}>
              Nenhuma leitura neste período
            </Text>
          </View>
        ) : (
          <LineChart
            data={{
              labels: labelsAmostrados,
              datasets: [
                { data: tempGrafico, color: () => "#a78bfa", strokeWidth: 2 },
                { data: umidGrafico, color: () => "#2dd4bf", strokeWidth: 2 },
              ],
              legend: ["Temperatura (°C)", "Umidade (%)"],
            }}
            width={larguraGrafico}
            height={desktop ? 320 : 220}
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
            style={styles.grafico}
            withInnerLines={true}
            withOuterLines={false}
          />
        )}
      </View>

      {/* Cards de estatísticas */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Temp. Média</Text>
          <Text style={styles.statValor} numberOfLines={1} adjustsFontSizeToFit>
            {tempMedia}
            {tempMedia !== "--" ? "°C" : ""}
          </Text>
        </View>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Umidade Média</Text>
          <Text style={styles.statValor} numberOfLines={1} adjustsFontSizeToFit>
            {umidMedia}
            {umidMedia !== "--" ? "%" : ""}
          </Text>
        </View>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Temp. Máxima</Text>
          <Text style={[styles.statValor, { color: "#f87171" }]} numberOfLines={1} adjustsFontSizeToFit>
            {tempMaxima}
            {tempMaxima !== "--" ? "°C" : ""}
          </Text>
        </View>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Temp. Mínima</Text>
          <Text style={[styles.statValor, { color: "#60a5fa" }]} numberOfLines={1} adjustsFontSizeToFit>
            {tempMinima}
            {tempMinima !== "--" ? "°C" : ""}
          </Text>
        </View>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Umidade Máx.</Text>
          <Text style={[styles.statValor, { color: "#2dd4bf" }]} numberOfLines={1} adjustsFontSizeToFit>
            {umidMaxima}
            {umidMaxima !== "--" ? "%" : ""}
          </Text>
        </View>
        <View style={[styles.statCard, { width: desktop ? (larguraGrafico - 24) / 3 : (larguraJanela - 60) / 2 }]}>
          <Text style={styles.statLabel}>Umidade Mín.</Text>
          <Text style={[styles.statValor, { color: "#a78bfa" }]} numberOfLines={1} adjustsFontSizeToFit>
            {umidMinima}
            {umidMinima !== "--" ? "%" : ""}
          </Text>
        </View>
      </View>

      <Text style={styles.totalLeituras}>
        {leituras.length >= MAX_LEITURAS
          ? `Mostrando as ${MAX_LEITURAS} leituras mais recentes do período`
          : `${leituras.length} leitura${leituras.length !== 1 ? "s" : ""} no período`}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  titulo: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 6,
  },
  subtitulo: { fontSize: 14, color: "#94a3b8", marginBottom: 24 },
  seletorScroll: { alignSelf: "stretch", marginBottom: 16 },
  seletorBotao: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1e1e2e",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#2d2d3e",
  },
  seletorBotaoAtivo: { backgroundColor: "#7c3aed", borderColor: "#7c3aed" },
  seletorTexto: { color: "#94a3b8", fontSize: 13 },
  seletorTextoAtivo: { color: "#fff", fontWeight: "bold" },
  filtros: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  filtroBotao: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1e1e2e",
  },
  filtroBotaoAtivo: { backgroundColor: "#2dd4bf" },
  filtroTexto: { color: "#94a3b8", fontSize: 13 },
  filtroTextoAtivo: { color: "#0f0f1a", fontWeight: "bold" },
  graficoContainer: {
    backgroundColor: "#1e1e2e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  graficoTitulo: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "500",
    marginBottom: 12,
  },
  grafico: { borderRadius: 8, marginLeft: -16 },
  loading: {
    height: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingTexto: { color: "#94a3b8", fontSize: 14 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    backgroundColor: "#1e1e2e",
    borderRadius: 12,
    padding: 16,
  },
  statLabel: { color: "#94a3b8", fontSize: 13, marginBottom: 8, flexShrink: 1 },
  statValor: { color: "#ffffff", fontSize: 24, fontWeight: "bold" },
  totalLeituras: {
    color: "#475569",
    fontSize: 12,
    textAlign: "center",
    marginTop: 16,
  },
});
