import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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
import { conteudoDesktop, useDesktop } from "../../hooks/use-desktop";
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
import { comTempoLimite, mensagemErroBanco } from "../../utils/erros";

type Dispositivo = {
  id: number;
  nome: string;
  localizacao: string;
  token_mqtt: string;
  ativo: boolean;
  usuario_id: string | null;
};

// Linha de um dispositivo com Editar e Remover (erros 13 e 14 do plano de testes)
function LinhaDispositivo({
  d,
  podeAlterar,
  onAlterado,
}: {
  d: Dispositivo;
  podeAlterar: boolean;
  onAlterado: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(d.nome);
  const [local, setLocal] = useState(d.localizacao ?? "");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function abrirEdicao() {
    setNome(d.nome);
    setLocal(d.localizacao ?? "");
    setErro(null);
    setEditando(true);
  }

  async function salvar() {
    if (!nome.trim()) {
      setErro("Digite um nome para o dispositivo.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const { error } = await comTempoLimite(
        supabase.rpc("editar_dispositivo", {
          p_id: d.id,
          p_nome: nome.trim(),
          p_localizacao: local.trim(),
        }),
      );
      if (error) {
        setErro(mensagemErroBanco(error));
        return;
      }
      setEditando(false);
      onAlterado();
    } catch (e) {
      setErro(mensagemErroBanco(e));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarRemocao() {
    Alert.alert(
      "Remover dispositivo",
      `Remover "${d.nome}" da sua conta? Os alertas dele serão apagados. O histórico de leituras fica guardado e o código ${d.token_mqtt.toUpperCase()} poderá ser vinculado de novo.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Remover", style: "destructive", onPress: remover },
      ],
    );
  }

  async function remover() {
    try {
      const { error } = await comTempoLimite(
        supabase.rpc("desvincular_dispositivo", { p_id: d.id }),
      );
      if (error) {
        Alert.alert("Não foi possível remover", mensagemErroBanco(error));
        return;
      }
      onAlterado();
    } catch (e) {
      Alert.alert("Não foi possível remover", mensagemErroBanco(e));
    }
  }

  if (editando) {
    return (
      <View style={styles.edicao}>
        <Text style={styles.limiteLabel}>Nome</Text>
        <TextInput
          style={styles.edicaoInput}
          value={nome}
          onChangeText={setNome}
          maxLength={40}
          placeholder="Nome do dispositivo"
          placeholderTextColor="#475569"
        />
        <Text style={styles.limiteLabel}>Local</Text>
        <TextInput
          style={styles.edicaoInput}
          value={local}
          onChangeText={setLocal}
          maxLength={60}
          placeholder="Ex: Laboratório 2"
          placeholderTextColor="#475569"
        />
        {erro && <Text style={[styles.statusTexto, { color: "#f87171" }]}>{erro}</Text>}
        <View style={styles.acoesLinha}>
          <TouchableOpacity
            style={[styles.acaoBtn, styles.acaoBtnSecundario]}
            onPress={() => setEditando(false)}
            disabled={salvando}
          >
            <Text style={styles.acaoTextoSecundario}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.acaoBtn, { backgroundColor: "#4CAF50" }, salvando && styles.salvarBtnDisabled]}
            onPress={salvar}
            disabled={salvando}
          >
            <Text style={styles.salvarBtnTexto}>{salvando ? "Salvando..." : "Salvar"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.linha}>
        <View style={{ flex: 1 }}>
          <Text style={styles.linhaTexto}>{d.nome}</Text>
          <Text style={styles.linhaSubTexto}>
            {d.localizacao || "Sem localização"} · {d.token_mqtt.toUpperCase()}
          </Text>
        </View>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: d.ativo ? "#4ade80" : "#f87171" },
          ]}
        />
      </View>
      {podeAlterar && (
        <View style={styles.acoesLinha}>
          <TouchableOpacity style={[styles.acaoBtn, styles.acaoBtnSecundario]} onPress={abrirEdicao}>
            <Text style={styles.acaoTextoSecundario}>✏️ Editar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.acaoBtn, styles.acaoBtnPerigo]} onPress={confirmarRemocao}>
            <Text style={styles.acaoTextoPerigo}>🗑️ Remover</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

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
  const desktop = useDesktop();
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [sensorId, setSensorId] = useState<number | null>(null);
  const [dispAtivo, setDispAtivo] = useState<Dispositivo | null>(null);
  const { userId, perfil, nome, email, pode, semNiveisNoBanco } = usePerfil();
  const infoPerfil = PERFIS[perfil];

  const { alertaTemp, alertaUmid, toggleAlerta, salvarFaixa } =
    useAlertas(sensorId);

  // Recarrega ao abrir a aba e quando o nível muda (admin/visualizador
  // veem mais dispositivos)
  useFocusEffect(
    useCallback(() => {
      buscarDados();
    }, [perfil]),
  );

  async function buscarDados() {
    const { data: devs, error } = await supabase
      .from("dispositivos")
      .select("id, nome, localizacao, token_mqtt, ativo, usuario_id")
      .order("criado_em", { ascending: true });
    if (error) return; // sem internet: mantém o que já estava na tela
    const lista = devs ?? [];
    setDispositivos(lista);
    // Alertas são do primeiro dispositivo da própria conta
    const meu = lista.find((d) => d.usuario_id === userId) ?? lista[0] ?? null;
    setDispAtivo(meu);
    if (meu) buscarSensor(meu.id);
    else setSensorId(null);
  }

  async function buscarSensor(dispositivoId: number) {
    const { data } = await supabase
      .from("sensores")
      .select("id")
      .eq("dispositivo_id", dispositivoId)
      .eq("ativo", true)
      .limit(1)
      .maybeSingle();
    // O hook useAlertas carrega os alertas assim que o sensorId muda
    setSensorId(data?.id ?? null);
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
        contentContainerStyle={[styles.content, desktop && conteudoDesktop, desktop && { maxWidth: 880 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Configurações</Text>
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
                <LinhaDispositivo
                  d={d}
                  podeAlterar={
                    pode("gerenciar_dispositivos") &&
                    (d.usuario_id === userId || pode("gerenciar_usuarios"))
                  }
                  onAlterado={buscarDados}
                />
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
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  linhaTexto: { color: "#fff", fontSize: 15, flexShrink: 1 },
  linhaValor: { color: "#475569", fontSize: 14, flexShrink: 1, textAlign: "right" },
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
    flexWrap: "wrap",
    gap: 10,
  },
  faixaCampo: {
    flexGrow: 1,
    flexBasis: 130,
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
  acoesLinha: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  acaoBtn: {
    flexGrow: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  acaoBtnSecundario: { borderWidth: 1, borderColor: "#3d3d4e" },
  acaoBtnPerigo: { borderWidth: 1, borderColor: "#f87171" },
  acaoTextoSecundario: { color: "#cbd5e1", fontSize: 13, fontWeight: "600" },
  acaoTextoPerigo: { color: "#f87171", fontSize: 13, fontWeight: "600" },
  edicao: { gap: 6 },
  edicaoInput: {
    backgroundColor: "#2d2d3e",
    color: "#fff",
    fontSize: 15,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#3d3d4e",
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
