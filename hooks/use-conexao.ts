import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { SUPABASE_KEY, SUPABASE_URL } from "../supabaseConfig";

const INTERVALO_ONLINE_MS = 15000;
const INTERVALO_OFFLINE_MS = 5000;
const TEMPO_LIMITE_MS = 6000;

// Testa a internet tentando falar com o Supabase. Qualquer resposta HTTP
// conta como "online"; só falha de rede (ou demora demais) conta como
// "offline". Não precisa de biblioteca nativa, então funciona no Expo Go,
// no APK e na versão web.
async function temInternet(): Promise<boolean> {
  const controle = new AbortController();
  const t = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_KEY },
      signal: controle.signal,
      cache: "no-store",
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export function useConexao(): { online: boolean; verificar: () => void } {
  const [online, setOnline] = useState(true);
  const onlineRef = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verificarRef = useRef<() => void>(() => {});

  useEffect(() => {
    let ativo = true;

    async function verificar() {
      if (timer.current) clearTimeout(timer.current);
      const ok = await temInternet();
      if (!ativo) return;
      onlineRef.current = ok;
      setOnline(ok);
      timer.current = setTimeout(verificar, ok ? INTERVALO_ONLINE_MS : INTERVALO_OFFLINE_MS);
    }
    verificarRef.current = verificar;
    verificar();

    // Ao voltar para o app, confere na hora
    const sub = AppState.addEventListener("change", (estado) => {
      if (estado === "active") verificar();
    });

    // No navegador, o próprio sistema avisa quando a rede cai/volta
    const aoMudarRede = () => verificar();
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.addEventListener("online", aoMudarRede);
      window.addEventListener("offline", aoMudarRede);
    }

    return () => {
      ativo = false;
      sub.remove();
      if (timer.current) clearTimeout(timer.current);
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.removeEventListener("online", aoMudarRede);
        window.removeEventListener("offline", aoMudarRede);
      }
    };
  }, []);

  return { online, verificar: () => verificarRef.current() };
}
