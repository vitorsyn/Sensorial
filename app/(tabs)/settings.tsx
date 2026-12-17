import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Alerta,
  LIMITES_PERMITIDOS,
  PADRAO_ALERTA,
  Resultado,
  TipoAlerta,
  useAlertas,
} from "../../hooks/use-alertas";
import { usePerfil } from "../../hooks/use-perfil";
import { PERFIS, PERMISSOES } from "../../constants/permissoes";
import { supabase } from "../../supabaseConfig";

type Dispositivo = {
  id: number;
  nome: string;
  localizacao: string;
  token_mqtt: string;
  ativo: boolean;
};

type BlocoAlertaProps = {
  tipo: TipoAlerta;
  titulo: string;
  unidade: string;
  corTrilho: string;
  corThumb: string;
  alerta: Alerta | null;
  onToggle: () => Promise<Resultado>;
  onSalvar: (min: number, max: number) => Promise<Resultado>;
};

// Um alerta (temperatura ou umidade): switch + faixa mínima/máxima
function BlocoAlerta({
  tipo,
  titulo,
  unidade,
  corTrilho,
  corThumb,
  alerta,
  onToggle,
  onSalvar,
}: BlocoAlertaProps) {
  const padrao = PADRAO_ALERTA[tipo];
  const permitido = LIMITES_PERMITIDOS[tipo];
  const [minTxt, setMinTxt] = useState(String(padrao.min));
  const [maxTxt, setMaxTxt] = useState(String(padrao.max));
  const [salvando, setSalvando] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; texto: string } | null>(null);

  // Sincroniza os campos com o que está salvo no banco
  useEffect(() => {
    if (alerta) {
      setMinTxt(String(alerta.valor_min ?? padrao.min));
      setMaxTxt(String(alerta.valor_max ?? alerta.valor_limite));
    }
  }, [alerta?.id, alerta?.valor_min, alerta?.valor_max]);

  async function aoAlternar() {
    setStatus(null);
    const r = await onToggle();
    if (!r.ok) setStatus({ ok: false, texto: r.erro });
  }

  async function aoSalvar() {
    const min = parseFloat(minTxt.replace(",", "."));
    const max = parseFloat(maxTxt.replace(",", "."));
    if (isNaN(min) || isNaN(max)) {
      setStatus({ ok: false, texto: "Digite valores numéricos." });
      return;
    }
    if (min < permitido.min || max > permitido.max) {
      setStatus({
        ok: false,
        texto: `Use valores entre ${permitido.min} e ${permitido.max}${unidade}.`,
      });
      return;
    }
    setSalvando(true);
    const r = await onSalvar(min, max);
    setSalvando(false);
    setStatus(r.ok ? { ok: true, texto: "Faixa salva ✓" } : { ok: false, texto: r.erro });
  }

  return (
    <View style={styles.alertaBloco}>
      <View style={styles.linha}>
        <View style={{ flex: 1 }}>
          <Text style={styles.linhaTexto}>{titulo}</Text>
          <Text style={styles.linhaSubTexto}>
            Notificar quando sair da faixa mínima e máxima
          </Text>
        </View>
        <Switch
          value={alerta?.ativo ?? false}
          onValueChange={aoAlternar}
          trackColor={{ false: "#2d2d3e", true: corTrilho }}
          thumbColor={alerta?.ativo ? corThumb : "#475569"}
        />
      </View>

      {alerta?.ativo && (
        <View style={styles.limiteRow}>
          <View style={styles.faixaRow}>
            <View style={styles.faixaCampo}>
              <Text style={styles.limiteLabel}>Mínima ({unidade})</Text>
              <TextInput
                style={styles.limiteInput}
                value={minTxt}
                onChangeText={setMinTxt}
                keyboardType="numbers-and-punctuation"
                placeholderTextColor="#475569"
                selectTextOnFocus
              />
            </View>
            <View style={styles.faixaCampo}>
              <Text style={styles.limiteLabel}>Máxima ({unidade})</Text>
              <TextInput
                style={styles.limiteInput}
                value={maxTxt}
                onChangeText={setMaxTxt}
                keyboardType="numbers-and-punctuation"
                placeholderTextColor="#475569"
                selectTextOnFocus
              />
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.salvarBtn,
              { backgroundColor: corTrilho },
              salvando && styles.salvarBtnDisabled,
            ]}
            onPress={aoSalvar}
            disabled={salvando}
          >
            <Text style={styles.salvarBtnTexto}>
              {salvando ? "Salvando..." : "Salvar faixa"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {status && (
        <Text style={[styles.statusTexto, { color: status.ok ? "#4ade80" : "#f87171" }]}>
          {status.texto}
        </Text>
      )}
    </View>
  );
}

export default function SettingsScreen() {
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [sensorId, setSensorId] = useState<number | null>(null);
  const [dispAtivo, setDispAtivo] = useState<Dispositivo | null>(null);
  const { perfil, nome, email, pode, semNiveisNoBanco } = usePerfil();
  const infoPerfil = PERFIS[perfil];

  const { alertaTemp, alertaUmid, toggleAlerta, salvarFaixa } =
    useAlertas(sensorId);

  // Recarrega quando o nível muda (admin/visualizador veem mais dispositivos)
  useEffect(() => {
    buscarDados();
  }, [perfil]);

  async function buscarDados() {
    const { data: devs } = await supabase
      .from("dispositivos")
      .select("id, nome, localizacao, token_mqtt, ativo")
      .order("criado_em", { ascending: true });
    if (devs && devs.length > 0) {
      setDispositivos(devs);
      const primeiro = devs[0];
      setDispAtivo(primeiro);
      buscarSensor(primeiro.id);
    }
  }

  async function buscarSensor(dispositivoId: number) {
    const { data } = await supabase
      .from("sensores")
      .select("id")
      .eq("dispositivo_id", dispositivoId)
      .eq("ativo", true)
      .limit(1)
      .single();
    // O hook useAlertas carrega os alertas assim que o sensorId muda
    if (data) setSensorId(data.id);
  }

  async function handleLogout() {
    Alert.alert("Sair", "Deseja encerrar sua sessão?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.titulo}>Configurações</Text>
        <Text style={styles.subtitulo}>Personalize o comportamento do app</Text>

        {/* Perfil */}
        <Text style={styles.secaoTitulo}>PERFIL</Text>
        <View style={styles.secao}>
          <View style={styles.linha}>
            <Text style={styles.linhaTexto}>Nome</Text>
            <Text style={styles.linhaValor}>{nome ?? "—"}</Text>
          </View>
          <View style={styles.separador} />
          <View style={styles.linha}>
            <Text style={styles.linhaTexto}>E-mail</Text>
            <Text style={styles.linhaValor}>{email ?? "—"}</Text>
          </View>
          <View style={styles.separador} />
          <View style={styles.linha}>
            <Text style={styles.linhaTexto}>Nível de acesso</Text>
            <View style={[styles.badgePerfil, { borderColor: infoPerfil.cor }]}>
              <Text style={[styles.badgePerfilTexto, { color: infoPerfil.cor }]}>
                Nível {infoPerfil.nivel} · {infoPerfil.nome}
              </Text>
            </View>
          </View>
        </View>

        {/* O que este nível pode fazer (explícito) */}
        <Text style={styles.secaoTitulo}>PERMISSÕES DO SEU NÍVEL</Text>
        <View style={styles.secao}>
          <Text style={styles.linhaSubTexto}>{infoPerfil.descricao}</Text>
          {semNiveisNoBanco && (
            <Text style={styles.avisoTexto}>
              Os níveis ainda não foram ativados no banco
              (supabase/sql/niveis-de-acesso.sql). Todos estão como Operador.
            </Text>
          )}
          <View style={styles.separador} />
          {PERMISSOES.map((p) => {
            const ok = pode(p.chave);
            return (
              <View key={p.chave} style={styles.permLinha}>
                <Text style={[styles.permIcone, { color: ok ? "#4ade80" : "#f87171" }]}>
                  {ok ? "✓" : "✕"}
                </Text>
                <Text style={[styles.permTexto, !ok && styles.permTextoNegado]}>
                  {p.descricao}
                </Text>
              </View>
            );
          })}
          {pode("gerenciar_usuarios") && (
            <>
              <View style={styles.separador} />
              <TouchableOpacity
                style={styles.botaoAdicionar}
                onPress={() => router.push("/usuarios")}
              >
                <Text style={[styles.botaoAdicionarTexto, { color: "#f59e0b" }]}>
                  Gerenciar usuários e níveis →
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Dispositivos */}
        <Text style={styles.secaoTitulo}>
          {pode("ver_todos_dispositivos") ? "DISPOSITIVOS (TODOS)" : "MEUS DISPOSITIVOS"}
        </Text>
        <View style={styles.secao}>
          {dispositivos.length === 0 ? (
            <Text style={styles.vazio}>Nenhum dispositivo vinculado ainda.</Text>
          ) : (
            dispositivos.map((d, i) => (
              <View key={d.id}>
                {i > 0 && <View style={styles.separador} />}
                <View style={styles.linha}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.linhaTexto}>{d.nome}</Text>
                    <Text style={styles.linhaSubTexto}>
                      {d.localizacao || "Sem localização"} ·{" "}
                      {d.token_mqtt.toUpperCase()}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: d.ativo ? "#4ade80" : "#f87171" },
                    ]}
                  />
                </View>
              </View>
            ))
          )}
          {pode("gerenciar_dispositivos") && (
            <>
              <View style={dispositivos.length > 0 ? styles.separador : undefined} />
              <TouchableOpacity
                style={styles.botaoAdicionar}
                onPress={() => router.push("/(auth)/adicionar-dispositivo")}
              >
                <Text style={styles.botaoAdicionarTexto}>+ Adicionar dispositivo</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Alertas */}
        <Text style={styles.secaoTitulo}>ALERTAS</Text>
        {!pode("configurar_alertas") ? (
          <View style={styles.secao}>
            <Text style={styles.vazio}>
              🔒 Seu nível ({infoPerfil.nome}) não permite configurar alertas.
            </Text>
          </View>
        ) : !sensorId ? (
          <View style={styles.secao}>
            <Text style={styles.vazio}>
              Vincule um dispositivo para configurar alertas.
            </Text>
          </View>
        ) : (
          <View style={styles.secao}>
            {dispAtivo && (
              <Text style={styles.alertaDispositivo}>
                Dispositivo: {dispAtivo.nome}
              </Text>
            )}
            <BlocoAlerta
              tipo="temperatura"
              titulo="Alerta de temperatura"
              unidade="°C"
              corTrilho="#7c3aed"
              corThumb="#a78bfa"
              alerta={alertaTemp}
              onToggle={() => toggleAlerta("temperatura")}
              onSalvar={(min, max) => salvarFaixa("temperatura", min, max)}
            />

            <View style={styles.separador} />

            <BlocoAlerta
              tipo="umidade"
              titulo="Alerta de umidade"
              unidade="%"
              corTrilho="#0369a1"
              corThumb="#2dd4bf"
              alerta={alertaUmid}
              onToggle={() => toggleAlerta("umidade")}
              onSalvar={(min, max) => salvarFaixa("umidade", min, max)}
            />
          </View>
        )}

        {/* Sobre */}
        <Text style={styles.secaoTitulo}>SOBRE</Text>
        <View style={styles.secao}>
          <View style={styles.linha}>
            <Text style={styles.linhaTexto}>Versão</Text>
            <Text style={styles.linhaValor}>1.0.0</Text>
          </View>
          <View style={styles.separador} />
          <View style={styles.linha}>
            <Text style={styles.linhaTexto}>Broker</Text>
            <Text style={styles.linhaValor}>HiveMQ Cloud</Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.botaoLogout} onPress={handleLogout}>
          <Text style={styles.botaoLogoutTexto}>Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  titulo: { fontSize: 28, fontWeight: "bold", color: "#fff", marginBottom: 6 },
  subtitulo: { color: "#94a3b8", fontSize: 14, marginBottom: 24 },
  secaoTitulo: {
    fontSize: 11,
    color: "#475569",
    letterSpacing: 1.5,
    marginBottom: 8,
    marginTop: 8,
  },
  secao: {
    backgroundColor: "#1e1e2e",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  linha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  linhaTexto: { color: "#fff", fontSize: 15 },
  linhaValor: { color: "#475569", fontSize: 14 },
  linhaSubTexto: {
    color: "#475569",
    fontSize: 13,
    marginTop: 2,
    marginBottom: 4,
  },
  separador: { height: 1, backgroundColor: "#2d2d3e", marginVertical: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 8 },
  vazio: {
    color: "#475569",
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 8,
  },
  botaoAdicionar: { paddingVertical: 10, alignItems: "center", marginTop: 4 },
  botaoAdicionarTexto: { color: "#4CAF50", fontSize: 15, fontWeight: "500" },
  alertaBloco: {
    gap: 4,
  },
  limiteRow: {
    marginTop: 10,
    gap: 8,
  },
  limiteLabel: {
    color: "#94a3b8",
    fontSize: 13,
  },
  faixaRow: {
    flexDirection: "row",
    gap: 10,
  },
  faixaCampo: {
    flex: 1,
    gap: 6,
  },
  alertaDispositivo: {
    color: "#94a3b8",
    fontSize: 13,
    marginBottom: 12,
  },
  statusTexto: {
    fontSize: 13,
    marginTop: 8,
  },
  limiteInput: {
    backgroundColor: "#2d2d3e",
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#3d3d4e",
  },
  salvarBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
  },
  salvarBtnDisabled: {
    opacity: 0.5,
  },
  salvarBtnTexto: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  badgePerfil: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgePerfilTexto: { fontSize: 12, fontWeight: "bold" },
  avisoTexto: { color: "#fbbf24", fontSize: 12, marginTop: 6 },
  permLinha: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  permIcone: { fontSize: 15, fontWeight: "bold", width: 16, textAlign: "center" },
  permTexto: { color: "#fff", fontSize: 14, flex: 1 },
  permTextoNegado: { color: "#475569", textDecorationLine: "line-through" },
  botaoLogout: {
    backgroundColor: "#1e1e2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#f87171",
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  botaoLogoutTexto: { color: "#f87171", fontWeight: "bold", fontSize: 16 },
});
