import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { conteudoDesktop, useDesktop } from "../hooks/use-desktop";
import {
  ehPerfil,
  MATRIZ,
  ORDEM_PERFIS,
  Perfil,
  PERFIS,
  PERMISSOES,
} from "../constants/permissoes";
import { usePerfil } from "../hooks/use-perfil";
import { supabase } from "../supabaseConfig";
import { mensagemErroBanco } from "../utils/erros";

type Usuario = { id: string; nome: string | null; email: string | null; perfil: Perfil };
type Acao = {
  id: number;
  criado_em: string;
  usuario_id: string | null;
  acao: string;
  detalhe: string | null;
};

const NOMES_ACOES: Record<string, string> = {
  nivel_alterado: "Nível alterado",
  alerta_criado: "Alerta criado",
  alerta_alterado: "Alerta alterado",
  dispositivo_insert: "Dispositivo criado",
  dispositivo_update: "Dispositivo alterado",
  dispositivo_delete: "Dispositivo removido",
};

function formatarData(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${mi}`;
}

export default function UsuariosScreen() {
  const desktop = useDesktop();
  const { pode, carregando: carregandoPerfil, recarregar: recarregarPerfil } = usePerfil();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [meuId, setMeuId] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; texto: string } | null>(null);

  const podeGerenciar = pode("gerenciar_usuarios");

  const buscar = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setMeuId(user?.id ?? null);

    const { data, error } = await supabase
      .from("usuarios")
      .select("id, nome, email, perfil")
      .order("nome", { ascending: true });
    if (error) setStatus({ ok: false, texto: mensagemErroBanco(error) });
    setUsuarios(
      (data ?? []).map((u) => ({ ...u, perfil: ehPerfil(u.perfil) ? u.perfil : "visualizador" })),
    );

    const { data: registro } = await supabase
      .from("registro_acoes")
      .select("id, criado_em, usuario_id, acao, detalhe")
      .order("criado_em", { ascending: false })
      .limit(30);
    setAcoes(registro ?? []);
    setCarregando(false);
  }, []);

  useEffect(() => {
    if (podeGerenciar) buscar();
  }, [podeGerenciar, buscar]);

  async function alterar(u: Usuario, novo: Perfil) {
    if (u.perfil === novo) return;
    setStatus(null);
    setSalvandoId(u.id);
    const { error } = await supabase.rpc("alterar_perfil", {
      p_usuario: u.id,
      p_perfil: novo,
    });
    setSalvandoId(null);
    if (error) {
      setStatus({ ok: false, texto: mensagemErroBanco(error) });
      return;
    }
    setStatus({
      ok: true,
      texto: `${u.nome ?? u.email}: ${PERFIS[u.perfil].nome} → ${PERFIS[novo].nome}`,
    });
    if (u.id === meuId) await recarregarPerfil();
    buscar();
  }

  const nomeDe = (id: string | null) => {
    if (!id) return "Sistema";
    const u = usuarios.find((x) => x.id === id);
    return u?.nome ?? u?.email ?? "Usuário";
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, desktop && conteudoDesktop, desktop && { maxWidth: 880 }]}>
      <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 20 }}>
        <Text style={styles.voltar}>← Voltar</Text>
      </TouchableOpacity>
      <Text style={styles.titulo} maxFontSizeMultiplier={1.5}>Usuários e níveis</Text>
      <Text style={styles.subtitulo}>
        Controle de acesso do Sensorial: defina o que cada pessoa pode fazer.
      </Text>

      {carregandoPerfil ? (
        <ActivityIndicator color="#a78bfa" />
      ) : !podeGerenciar ? (
        <View style={styles.secao}>
          <Text style={styles.vazio}>🔒 Apenas administradores acessam esta tela.</Text>
        </View>
      ) : (
        <>
          {/* Resumo por nível */}
          <View style={styles.contagemRow}>
            {ORDEM_PERFIS.map((p) => (
              <View key={p} style={[styles.contagem, { borderColor: PERFIS[p].cor }]}>
                <Text style={[styles.contagemNum, { color: PERFIS[p].cor }]}>
                  {usuarios.filter((u) => u.perfil === p).length}
                </Text>
                <Text style={styles.contagemTxt}>{PERFIS[p].nome}</Text>
              </View>
            ))}
          </View>

          {/* Usuários */}
          <Text style={styles.secaoTitulo}>USUÁRIOS</Text>
          <View style={styles.secao}>
            {carregando ? (
              <ActivityIndicator color="#a78bfa" />
            ) : usuarios.length === 0 ? (
              <Text style={styles.vazio}>Nenhum usuário encontrado.</Text>
            ) : (
              usuarios.map((u, i) => (
                <View key={u.id}>
                  {i > 0 && <View style={styles.separador} />}
                  <Text style={styles.usuarioNome}>
                    {u.nome ?? "Sem nome"}
                    {u.id === meuId ? "  (você)" : ""}
                  </Text>
                  <Text style={styles.usuarioEmail}>{u.email}</Text>
                  <View style={styles.chipsRow}>
                    {ORDEM_PERFIS.map((p) => {
                      const ativo = u.perfil === p;
                      return (
                        <TouchableOpacity
                          key={p}
                          disabled={salvandoId !== null}
                          onPress={() => alterar(u, p)}
                          style={[
                            styles.chip,
                            { borderColor: PERFIS[p].cor },
                            ativo && { backgroundColor: PERFIS[p].cor },
                          ]}
                        >
                          <Text style={[styles.chipTxt, { color: ativo ? "#0f0f1a" : PERFIS[p].cor }]}>
                            {PERFIS[p].nome}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                    {salvandoId === u.id && <ActivityIndicator size="small" color="#a78bfa" />}
                  </View>
                </View>
              ))
            )}
            {status && (
              <Text style={[styles.status, { color: status.ok ? "#4ade80" : "#f87171" }]}>
                {status.texto}
              </Text>
            )}
          </View>

          {/* Matriz de permissões */}
          <Text style={styles.secaoTitulo}>MATRIZ DE PERMISSÕES</Text>
          <View style={styles.secao}>
            <View style={styles.matrizLinha}>
              <Text style={[styles.matrizCab, { flex: 2.2, textAlign: "left" }]}>Permissão</Text>
              {ORDEM_PERFIS.map((p) => (
                <Text key={p} style={[styles.matrizCab, { color: PERFIS[p].cor }]}>
                  {PERFIS[p].nome.slice(0, 5)}.
                </Text>
              ))}
            </View>
            {PERMISSOES.map((perm) => (
              <View key={perm.chave} style={styles.matrizLinha}>
                <Text style={styles.matrizDesc}>{perm.descricao}</Text>
                {ORDEM_PERFIS.map((p) => {
                  const ok = MATRIZ[p].includes(perm.chave);
                  return (
                    <Text
                      key={p}
                      style={[styles.matrizCel, { color: ok ? "#4ade80" : "#475569" }]}
                    >
                      {ok ? "✓" : "—"}
                    </Text>
                  );
                })}
              </View>
            ))}
            <Text style={styles.rodape}>
              As regras valem também no banco (RLS do Supabase): mesmo fora do app,
              um nível não consegue fazer o que não está marcado.
            </Text>
          </View>

          {/* Registro de ações */}
          <Text style={styles.secaoTitulo}>REGISTRO DE AÇÕES (ÚLTIMAS 30)</Text>
          <View style={styles.secao}>
            {acoes.length === 0 ? (
              <Text style={styles.vazio}>Nenhuma ação registrada ainda.</Text>
            ) : (
              acoes.map((a, i) => (
                <View key={a.id}>
                  {i > 0 && <View style={styles.separador} />}
                  <Text style={styles.acaoTitulo}>
                    {NOMES_ACOES[a.acao] ?? a.acao}
                    <Text style={styles.acaoQuando}>  · {formatarData(a.criado_em)}</Text>
                  </Text>
                  <Text style={styles.acaoDetalhe}>
                    {nomeDe(a.usuario_id)} — {a.detalhe}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  voltar: { color: "#94a3b8", fontSize: 15 },
  titulo: { fontSize: 28, fontWeight: "bold", color: "#fff", marginBottom: 6 },
  subtitulo: { color: "#94a3b8", fontSize: 14, marginBottom: 20 },
  secaoTitulo: {
    fontSize: 11,
    color: "#475569",
    letterSpacing: 1.5,
    marginBottom: 8,
    marginTop: 8,
  },
  secao: { backgroundColor: "#1e1e2e", borderRadius: 12, padding: 16, marginBottom: 20 },
  vazio: { color: "#475569", fontSize: 14, textAlign: "center", paddingVertical: 8 },
  separador: { height: 1, backgroundColor: "#2d2d3e", marginVertical: 12 },
  contagemRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  contagem: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#1e1e2e",
  },
  contagemNum: { fontSize: 22, fontWeight: "bold" },
  contagemTxt: { color: "#94a3b8", fontSize: 12, marginTop: 2 },
  usuarioNome: { color: "#fff", fontSize: 15, fontWeight: "bold" },
  usuarioEmail: { color: "#475569", fontSize: 13, marginBottom: 8 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  chip: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  chipTxt: { fontSize: 12, fontWeight: "bold" },
  status: { fontSize: 13, marginTop: 12 },
  matrizLinha: { flexDirection: "row", alignItems: "center", paddingVertical: 5 },
  matrizCab: { flex: 1, color: "#94a3b8", fontSize: 11, fontWeight: "bold", textAlign: "center" },
  matrizDesc: { flex: 2.2, color: "#fff", fontSize: 13 },
  matrizCel: { flex: 1, fontSize: 15, fontWeight: "bold", textAlign: "center" },
  rodape: { color: "#475569", fontSize: 12, marginTop: 10 },
  acaoTitulo: { color: "#fff", fontSize: 14, fontWeight: "bold" },
  acaoQuando: { color: "#475569", fontSize: 12, fontWeight: "normal" },
  acaoDetalhe: { color: "#94a3b8", fontSize: 13, marginTop: 2 },
});
