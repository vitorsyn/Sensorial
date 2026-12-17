import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import mqtt from "mqtt";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Grafico24h, Ponto24h } from "../../components/grafico-24h";
import { PERFIS } from "../../constants/permissoes";
import {
  Alerta,
  avaliarAlerta,
  descreverFaixa,
  mensagemAlerta,
  NIVEIS_LEITURA,
  NivelLeitura,
  nivelDaLeitura,
  useAlertas,
} from "../../hooks/use-alertas";
import { conteudoDesktop, useDesktop } from "../../hooks/use-desktop";
import { useNotificacoes } from "../../hooks/use-notificacoes";
import { usePerfil } from "../../hooks/use-perfil";
import { supabase } from "../../supabaseConfig";
import {
  pontoDeOrvalho,
  Resumo,
  resumir,
  sensacaoTermica,
  tempoDesde,
} from "../../utils/clima";

type Dispositivo = {
  id: number;
  nome: string;
  token_mqtt: string;
  ativo: boolean;
};

type Resumo24h = {
  temp: Resumo | null;
  umid: Resumo | null;
  total: number;
  ultimaGravacao: Date | null;
  pontos: Ponto24h[];
};

const INTERVALO_RESUMO_MS = 60 * 1000;
// Sem dado novo por mais que isso, o sensor é considerado parado
const LIMITE_SENSOR_PARADO_MS = 60 * 1000;

function fmt(v: number | null | undefined, casas = 1): string {
  return v === null || v === undefined || !Number.isFinite(v) ? "--" : v.toFixed(casas);
}

function setaVariacao(v: number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  if (Math.abs(v) < 0.05) return "→ estável";
  return `${v > 0 ? "↑" : "↓"} ${v > 0 ? "+" : ""}${v.toFixed(1)}`;
}

export default function HomeScreen() {
  const [temperatura, setTemperatura] = useState<number | null>(null);
  const [umidade, setUmidade] = useState<number | null>(null);
  const [ultimaMensagem, setUltimaMensagem] = useState<Date | null>(null);
  const [conectado, setConectado] = useState<boolean>(false);
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [totalDispositivos, setTotalDispositivos] = useState(0);
  const [dispositivoAtivo, setDispositivoAtivo] = useState<Dispositivo | null>(null);
  const [carregandoDispositivos, setCarregandoDispositivos] = useState(true);
  const [sensorId, setSensorId] = useState<number | null>(null);
  const [resumo, setResumo] = useState<Resumo24h | null>(null);
  const [agora, setAgora] = useState(() => Date.now());

  // Cooldown para não disparar a mesma notificação várias vezes seguidas
  const ultimoAlertaTemp = useRef<number>(0);
  const ultimoAlertaUmid = useRef<number>(0);
  const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutos

  const { perfil, pode } = usePerfil();
  // Fonte do sistema aumentada (acessibilidade): troca para layout em coluna
  const fonteGrande = useWindowDimensions().fontScale > 1.3;
  const { enviarAlerta } = useNotificacoes();
  const desktop = useDesktop();
  const { alertaTemp, alertaUmid, alertaTempRef, alertaUmidRef, recarregar } =
    useAlertas(sensorId);

  // Relógio para o "há X s" da última leitura
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  // As abas ficam montadas: sem isso, os alertas ligados/alterados em
  // Configurações nunca chegariam aqui até reiniciar o app.
  useFocusEffect(
    useCallback(() => {
      if (sensorId) recarregar(sensorId);
    }, [sensorId, recarregar]),
  );

  // Recarrega ao voltar para a aba (ex.: dispositivo editado ou removido
  // em Configurações) e quando o nível muda
  useFocusEffect(
    useCallback(() => {
      buscarDispositivos();
    }, [perfil]),
  );

  async function buscarDispositivos() {
    const { data, error } = await supabase
      .from("dispositivos")
      .select("id, nome, token_mqtt, ativo")
      .order("criado_em", { ascending: true });

    // Sem internet: mantém o que já estava na tela
    if (error) {
      setCarregandoDispositivos(false);
      return;
    }

    const ativos = (data ?? []).filter((d) => d.ativo);
    setTotalDispositivos(data?.length ?? 0);
    setDispositivos(ativos);
    // Mantém o mesmo objeto se nada mudou, para não reconectar o MQTT à toa
    setDispositivoAtivo((atual) => {
      const novo = ativos.find((d) => d.id === atual?.id) ?? ativos[0] ?? null;
      if (atual && novo && atual.id === novo.id && atual.nome === novo.nome && atual.token_mqtt === novo.token_mqtt) {
        return atual;
      }
      return novo;
    });
    setCarregandoDispositivos(false);
  }

  // Busca o sensor quando o dispositivo ativo muda
  const dispId = dispositivoAtivo?.id ?? null;
  useEffect(() => {
    if (dispId === null) return;
    buscarSensor(dispId);
  }, [dispId]);

  async function buscarSensor(dispositivoId: number) {
    setSensorId(null);
    setResumo(null);
    const { data } = await supabase
      .from("sensores")
      .select("id")
      .eq("dispositivo_id", dispositivoId)
      .eq("ativo", true)
      .limit(1)
      .maybeSingle();

    if (data) {
      setSensorId(data.id);
      recarregar(data.id);
    }
  }

  // Resumo das últimas 24h (gravadas pelo ESP32 no Supabase)
  const buscarResumo = useCallback(async () => {
    if (sensorId === null) return;
    const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("leituras")
      .select("temperatura, umidade, criado_em")
      .eq("sensor_id", sensorId)
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(1000);
    if (error) {
      console.error("Erro ao buscar resumo:", error.message);
      return;
    }
    const lista = (data ?? []).reverse();
    const tempo = (l: { criado_em: string }) => new Date(l.criado_em).getTime();
    setResumo({
      temp: resumir(lista.map((l) => ({ valor: Number(l.temperatura), quando: tempo(l) }))),
      umid: resumir(lista.map((l) => ({ valor: Number(l.umidade), quando: tempo(l) }))),
      total: lista.length,
      ultimaGravacao: lista.length ? new Date(lista[lista.length - 1].criado_em) : null,
      pontos: lista.map((l) => ({
        temperatura: Number(l.temperatura),
        umidade: Number(l.umidade),
        quando: tempo(l),
      })),
    });
  }, [sensorId]);

  useFocusEffect(
    useCallback(() => {
      buscarResumo();
      const t = setInterval(buscarResumo, INTERVALO_RESUMO_MS);
      return () => clearInterval(t);
    }, [buscarResumo]),
  );

  // Conecta ao MQTT quando o dispositivo ativo muda
  useEffect(() => {
    if (!dispositivoAtivo) return;

    const BROKER_URL =
      "wss://c2acc9f739334988b6f79ef00c22f2bf.s1.eu.hivemq.cloud:8884/mqtt";
    const MQTT_USER = "sensorial";
    const MQTT_PASS = "K1k2k3k4";
    const TOPIC = `sensorial/${dispositivoAtivo.token_mqtt}/dados`;

    setTemperatura(null);
    setUmidade(null);
    setUltimaMensagem(null);
    setConectado(false);

    const client = mqtt.connect(BROKER_URL, {
      username: MQTT_USER,
      password: MQTT_PASS,
      clientId: "sensorial-app-" + Math.random().toString(16).slice(2),
    });

    client.on("connect", () => {
      setConectado(true);
      client.subscribe(TOPIC);
    });

    client.on("message", async (_topic: string, message: Buffer) => {
      let dados: { temperatura?: unknown; umidade?: unknown };
      try {
        dados = JSON.parse(message.toString());
      } catch {
        console.warn("Mensagem MQTT inválida:", message.toString());
        return;
      }
      const temp = Number(dados.temperatura);
      const umid = Number(dados.umidade);
      if (!Number.isFinite(temp) || !Number.isFinite(umid)) return;

      setTemperatura(temp);
      setUmidade(umid);
      setUltimaMensagem(new Date());

      // --- Checagem de alertas ---
      const agoraMs = Date.now();

      // Dispara quando a leitura sai da faixa mínima/máxima configurada
      const aTemp = alertaTempRef.current;
      const estadoTemp = avaliarAlerta(aTemp, temp);
      if (aTemp && estadoTemp && agoraMs - ultimoAlertaTemp.current > COOLDOWN_MS) {
        ultimoAlertaTemp.current = agoraMs;
        const m = mensagemAlerta("temperatura", estadoTemp, temp, aTemp, dispositivoAtivo.nome);
        await enviarAlerta(m.titulo, m.corpo);
      }

      const aUmid = alertaUmidRef.current;
      const estadoUmid = avaliarAlerta(aUmid, umid);
      if (aUmid && estadoUmid && agoraMs - ultimoAlertaUmid.current > COOLDOWN_MS) {
        ultimoAlertaUmid.current = agoraMs;
        const m = mensagemAlerta("umidade", estadoUmid, umid, aUmid, dispositivoAtivo.nome);
        await enviarAlerta(m.titulo, m.corpo);
      }
      // --- Fim checagem ---

      // O histórico é gravado pelo próprio ESP32 (firmware/main.ino), que
      // funciona mesmo com o app fechado. Gravar aqui também duplicaria as
      // leituras no gráfico.
    });

    client.on("error", (err: Error) => {
      console.error("Erro MQTT:", err);
      setConectado(false);
    });

    return () => {
      client.end();
    };
  }, [dispositivoAtivo]);

  const infoPerfil = PERFIS[perfil];

  if (!carregandoDispositivos && dispositivos.length === 0) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={[styles.vazioWrap, desktop && conteudoDesktop]}>
          <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Sensorial</Text>
          <View style={styles.semDispositivo}>
            <Text style={styles.semDispositivoIcone}>📡</Text>
            <Text style={styles.semDispositivoTexto}>Nenhum dispositivo vinculado</Text>
            {pode("gerenciar_dispositivos") ? (
              <>
                <Text style={styles.semDispositivoSub}>
                  Adicione seu primeiro sensor para começar o monitoramento
                </Text>
                <TouchableOpacity
                  style={styles.botaoAdicionar}
                  onPress={() => router.push("/(auth)/adicionar-dispositivo")}
                >
                  <Text style={styles.botaoAdicionarTexto}>+ Adicionar dispositivo</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.semDispositivoSub}>
                Seu nível ({infoPerfil.nome}) é somente leitura. Peça a um
                administrador ou operador para vincular um dispositivo.
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  }

  const nivelTemp = nivelDaLeitura("temperatura", alertaTemp, temperatura);
  const nivelUmid = nivelDaLeitura("umidade", alertaUmid, umidade);
  const orvalho =
    temperatura !== null && umidade !== null ? pontoDeOrvalho(temperatura, umidade) : null;
  const sensacao =
    temperatura !== null && umidade !== null ? sensacaoTermica(temperatura, umidade) : null;
  const alertasLigados = [alertaTemp, alertaUmid].filter((a) => a?.ativo).length;
  const sensorParado =
    ultimaMensagem !== null && agora - ultimaMensagem.getTime() > LIMITE_SENSOR_PARADO_MS;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ScrollView contentContainerStyle={[styles.scroll, desktop && conteudoDesktop]}>
        <View style={styles.cabecalho}>
          <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Sensorial</Text>
          <View style={[styles.badgePerfil, { borderColor: infoPerfil.cor }]}>
            <Text style={[styles.badgePerfilTexto, { color: infoPerfil.cor }]}>
              {infoPerfil.nome}
            </Text>
          </View>
        </View>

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
                  dispositivoAtivo?.id === d.id && styles.seletorBotaoAtivo,
                ]}
                onPress={() => setDispositivoAtivo(d)}
              >
                <Text
                  style={[
                    styles.seletorTexto,
                    dispositivoAtivo?.id === d.id && styles.seletorTextoAtivo,
                  ]}
                >
                  {d.nome}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={styles.statusRow}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor: !conectado
                  ? "#f87171"
                  : sensorParado || ultimaMensagem === null
                    ? "#fbbf24"
                    : "#4ade80",
              },
            ]}
          />
          <Text style={styles.statusTexto}>
            {!conectado
              ? "Conectando..."
              : ultimaMensagem === null
                ? `${dispositivoAtivo?.nome} conectado · aguardando leitura`
                : `${dispositivoAtivo?.nome} · última leitura ${tempoDesde(ultimaMensagem, agora)}`}
          </Text>
        </View>

        {/* No PC: leituras na coluna da esquerda, resumo e visão geral na da direita */}
        <View style={desktop && styles.colunasDesktop}>
          <View style={desktop && styles.colunaDesktop}>
            {carregandoDispositivos ? (
              <ActivityIndicator size="large" color="#a78bfa" style={{ marginTop: 60 }} />
            ) : temperatura === null ? (
              <View style={styles.aguardando}>
                <ActivityIndicator size="large" color="#a78bfa" />
                <Text style={styles.aguardandoTexto}>Aguardando dados do sensor...</Text>
              </View>
            ) : (
              <View style={[styles.cardsRow, fonteGrande && styles.coluna]}>
                <CardLeitura
                  icone="🌡️"
                  valor={`${temperatura}°`}
                  rotulo="Temperatura"
                  nivel={nivelTemp}
                  alerta={alertaTemp}
                  unidade="°C"
                />
                <CardLeitura
                  icone="💧"
                  valor={`${umidade}%`}
                  rotulo="Umidade"
                  nivel={nivelUmid}
                  alerta={alertaUmid}
                  unidade="%"
                />
              </View>
            )}

            {/* Condições derivadas */}
            {temperatura !== null && (
              <View style={[styles.linhaMetricas, fonteGrande && styles.coluna]}>
                <Metrica titulo="Sensação térmica" valor={`${fmt(sensacao)}°C`} />
                <Metrica titulo="Ponto de orvalho" valor={`${fmt(orvalho)}°C`} />
              </View>
            )}

            {/* No PC: gráfico das 24h para ocupar a coluna da esquerda */}
            {desktop && resumo && resumo.total > 0 && (
              <>
                <Text style={styles.secaoTitulo}>GRÁFICO DAS ÚLTIMAS 24 HORAS</Text>
                <Grafico24h pontos={resumo.pontos} />
              </>
            )}
          </View>

          <View style={desktop && styles.colunaDesktop}>
            {/* Resumo 24h */}
            <Text style={[styles.secaoTitulo, desktop && styles.primeiroTituloDesktop]}>ÚLTIMAS 24 HORAS</Text>
            <View style={styles.secao}>
              {!resumo || resumo.total === 0 ? (
                <Text style={styles.vazio}>
                  {sensorId === null ? "Dispositivo sem sensor ativo." : "Nenhuma leitura gravada nas últimas 24h."}
                </Text>
              ) : (
                <>
                  {fonteGrande ? (
                    <>
                      <ResumoEmLista nome="Temperatura" un="°C" r={resumo.temp} cor="#a78bfa" />
                      <ResumoEmLista nome="Umidade" un="%" r={resumo.umid} cor="#2dd4bf" />
                    </>
                  ) : (
                    <>
                      <View style={styles.tabelaLinha}>
                        <Text style={[styles.tabelaCab, { flex: 1.4 }]} />
                        <Text style={styles.tabelaCab}>Mín</Text>
                        <Text style={styles.tabelaCab}>Média</Text>
                        <Text style={styles.tabelaCab}>Máx</Text>
                        <Text style={[styles.tabelaCab, { flex: 1.3 }]}>Última 1h</Text>
                      </View>
                      <LinhaResumo nome="Temperatura" un="°C" r={resumo.temp} cor="#a78bfa" />
                      <LinhaResumo nome="Umidade" un="%" r={resumo.umid} cor="#2dd4bf" />
                    </>
                  )}
                  <View style={styles.separador} />
                  <Text style={styles.rodapeSecao}>
                    {resumo.total} leituras gravadas · última {tempoDesde(resumo.ultimaGravacao, agora)}
                  </Text>
                </>
              )}
            </View>

            {/* Visão geral */}
            <Text style={styles.secaoTitulo}>VISÃO GERAL</Text>
            <View style={[styles.linhaMetricas, fonteGrande && styles.coluna]}>
              <Metrica
                titulo="Dispositivos ativos"
                valor={`${dispositivos.length}/${totalDispositivos}`}
              />
              <Metrica titulo="Alertas ligados" valor={`${alertasLigados}/2`} />
              <Metrica
                titulo="Conexão"
                valor={conectado ? (sensorParado ? "Parado" : "Online") : "Offline"}
              />
            </View>

            {/* Legenda dos níveis */}
            <Text style={styles.secaoTitulo}>NÍVEIS DE CONTROLE DAS LEITURAS</Text>
            <View style={styles.secao}>
              {(Object.keys(NIVEIS_LEITURA) as NivelLeitura[]).map((n) => (
                <View key={n} style={styles.legendaLinha}>
                  <View style={[styles.legendaCor, { backgroundColor: NIVEIS_LEITURA[n].cor }]} />
                  <Text style={styles.legendaNome}>{NIVEIS_LEITURA[n].nome}</Text>
                  <Text style={styles.legendaDesc}>{NIVEIS_LEITURA[n].descricao}</Text>
                </View>
              ))}
              <Text style={styles.rodapeSecao}>
                Atenção = a menos de 2 °C ou 5 % do limite da faixa.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function CardLeitura({
  icone,
  valor,
  rotulo,
  nivel,
  alerta,
  unidade,
}: {
  icone: string;
  valor: string;
  rotulo: string;
  nivel: NivelLeitura;
  alerta: Alerta | null;
  unidade: string;
}) {
  const info = NIVEIS_LEITURA[nivel];
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: nivel === "sem_alerta" ? "#1e1e2e" : info.cor + "33", borderColor: info.cor },
      ]}
    >
      <Text style={styles.cardIcone}>{icone}</Text>
      <Text
        style={styles.cardValor}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.6}
      >
        {valor}
      </Text>
      <Text style={styles.cardLabel}>{rotulo}</Text>
      <View style={[styles.nivelChip, { backgroundColor: info.cor }]}>
        <Text style={styles.nivelChipTexto}>{info.nome}</Text>
      </View>
      {alerta?.ativo && (
        <Text style={styles.cardLimite}>{descreverFaixa(alerta, unidade)}</Text>
      )}
    </View>
  );
}

function Metrica({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <View style={styles.metrica}>
      <Text style={styles.metricaValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={styles.metricaTitulo}>{titulo}</Text>
    </View>
  );
}

// Versão do resumo para fonte grande: uma informação por linha, sem tabela
function ResumoEmLista({
  nome,
  un,
  r,
  cor,
}: {
  nome: string;
  un: string;
  r: Resumo | null;
  cor: string;
}) {
  return (
    <View style={{ paddingVertical: 6 }}>
      <Text style={[styles.tabelaNome, { color: cor }]}>{nome}</Text>
      <Text style={styles.resumoLista}>Mínima: {fmt(r?.min)}{un}</Text>
      <Text style={styles.resumoLista}>Média: {fmt(r?.media)}{un}</Text>
      <Text style={styles.resumoLista}>Máxima: {fmt(r?.max)}{un}</Text>
      <Text style={styles.resumoLista}>Última 1h: {setaVariacao(r?.variacao1h)}</Text>
    </View>
  );
}

function LinhaResumo({
  nome,
  un,
  r,
  cor,
}: {
  nome: string;
  un: string;
  r: Resumo | null;
  cor: string;
}) {
  return (
    <View style={styles.tabelaLinha}>
      <Text style={[styles.tabelaNome, { color: cor, flex: 1.4 }]}>{nome}</Text>
      <Text style={styles.tabelaValor}>{fmt(r?.min)}{un}</Text>
      <Text style={styles.tabelaValor}>{fmt(r?.media)}{un}</Text>
      <Text style={styles.tabelaValor}>{fmt(r?.max)}{un}</Text>
      <Text style={[styles.tabelaValor, { flex: 1.3 }]}>{setaVariacao(r?.variacao1h)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f1a",
  },
  scroll: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  vazioWrap: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  coluna: { flexDirection: "column" },
  colunasDesktop: { flexDirection: "row", gap: 32, alignItems: "flex-start" },
  colunaDesktop: { flex: 1, minWidth: 0 },
  primeiroTituloDesktop: { marginTop: 0 },
  resumoLista: { color: "#fff", fontSize: 13, paddingVertical: 1 },
  cabecalho: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  titulo: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#ffffff",
    letterSpacing: 2,
  },
  badgePerfil: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgePerfilTexto: { fontSize: 12, fontWeight: "bold" },
  seletorScroll: {
    marginBottom: 16,
    flexGrow: 0,
  },
  seletorBotao: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1e1e2e",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#2d2d3e",
  },
  seletorBotaoAtivo: {
    backgroundColor: "#7c3aed",
    borderColor: "#7c3aed",
  },
  seletorTexto: {
    color: "#94a3b8",
    fontSize: 13,
  },
  seletorTextoAtivo: {
    color: "#fff",
    fontWeight: "bold",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusTexto: {
    color: "#94a3b8",
    fontSize: 14,
    flexShrink: 1,
  },
  aguardando: {
    alignItems: "center",
    gap: 16,
    marginVertical: 40,
  },
  aguardandoTexto: {
    color: "#94a3b8",
    fontSize: 16,
  },
  cardsRow: {
    flexDirection: "row",
    gap: 16,
  },
  card: {
    flex: 1,
    paddingHorizontal: 8,
    minHeight: 200,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
  },
  cardIcone: { fontSize: 36 },
  cardValor: { fontSize: 40, fontWeight: "bold", color: "#ffffff" },
  cardLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  nivelChip: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
  },
  nivelChipTexto: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  cardLimite: {
    fontSize: 11,
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
  },
  linhaMetricas: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    marginBottom: 8,
  },
  metrica: {
    flex: 1,
    backgroundColor: "#1e1e2e",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  metricaValor: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  metricaTitulo: { color: "#94a3b8", fontSize: 11, marginTop: 4, textAlign: "center" },
  secaoTitulo: {
    fontSize: 11,
    color: "#475569",
    letterSpacing: 1.5,
    marginBottom: 8,
    marginTop: 20,
  },
  secao: {
    backgroundColor: "#1e1e2e",
    borderRadius: 12,
    padding: 16,
  },
  vazio: { color: "#475569", fontSize: 14, textAlign: "center" },
  tabelaLinha: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  tabelaCab: { flex: 1, color: "#475569", fontSize: 11, textAlign: "center" },
  tabelaNome: { fontSize: 13, fontWeight: "bold" },
  tabelaValor: { flex: 1, color: "#fff", fontSize: 13, textAlign: "center" },
  separador: { height: 1, backgroundColor: "#2d2d3e", marginVertical: 10 },
  rodapeSecao: { color: "#475569", fontSize: 12, marginTop: 6 },
  legendaLinha: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, paddingVertical: 4 },
  legendaCor: { width: 12, height: 12, borderRadius: 6 },
  legendaNome: { color: "#fff", fontSize: 13, fontWeight: "bold", minWidth: 80 },
  legendaDesc: { color: "#94a3b8", fontSize: 12, flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  semDispositivo: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 24,
  },
  semDispositivoIcone: { fontSize: 56, marginBottom: 8 },
  semDispositivoTexto: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  semDispositivoSub: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
  botaoAdicionar: {
    backgroundColor: "#4CAF50",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 16,
  },
  botaoAdicionarTexto: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
