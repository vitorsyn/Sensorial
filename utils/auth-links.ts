// Links que o Supabase manda por e-mail (confirmação de cadastro e
// recuperação de senha). Antes eles caíam no "Site URL" do projeto
// (http://localhost:3000), que não abre no celular. Agora o app informa
// para onde o link deve voltar: o próprio app (sensorial://...) ou, na
// versão web, a página atual.
import * as Linking from "expo-linking";
import { Platform } from "react-native";
import { supabase } from "../supabaseConfig";

export const CAMINHO_CALLBACK = "auth-callback";

export function urlDeRetorno(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.origin}/${CAMINHO_CALLBACK}`;
  }
  // sensorial://auth-callback no APK; exp://IP:8081/--/auth-callback no Expo Go
  return Linking.createURL(CAMINHO_CALLBACK);
}

export type ResultadoLink =
  | { ok: true; tipo: string }
  | { ok: false; erro: string };

// Lê os parâmetros do link (vêm depois do "#" ou do "?")
function parametrosDaUrl(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const partes = [url.split("#")[1] ?? "", (url.split("?")[1] ?? "").split("#")[0]];
  for (const parte of partes) {
    for (const par of parte.split("&")) {
      if (!par) continue;
      const [k, v = ""] = par.split("=");
      params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " "));
    }
  }
  return params;
}

export function ehLinkDeAuth(url: string | null | undefined): boolean {
  if (!url) return false;
  const p = parametrosDaUrl(url);
  return Boolean(p.access_token || p.code || p.token_hash || p.error || p.error_description);
}

// Abre a sessão a partir do link do e-mail
export async function processarLinkDeAuth(url: string): Promise<ResultadoLink> {
  const p = parametrosDaUrl(url);

  if (p.error || p.error_description) {
    const expirado = (p.error_code ?? "").includes("expired") || (p.error_description ?? "").toLowerCase().includes("expired");
    return {
      ok: false,
      erro: expirado
        ? "Este link expirou ou já foi usado. Peça um novo e-mail."
        : "Não foi possível validar o link. Peça um novo e-mail.",
    };
  }

  try {
    if (p.access_token && p.refresh_token) {
      const { error } = await supabase.auth.setSession({
        access_token: p.access_token,
        refresh_token: p.refresh_token,
      });
      if (error) throw error;
      return { ok: true, tipo: p.type ?? "signup" };
    }
    if (p.token_hash && p.type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: p.token_hash,
        type: p.type as "signup" | "recovery" | "email" | "invite" | "magiclink" | "email_change",
      });
      if (error) throw error;
      return { ok: true, tipo: p.type };
    }
    if (p.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(p.code);
      if (error) throw error;
      return { ok: true, tipo: p.type ?? "signup" };
    }
  } catch {
    return { ok: false, erro: "Este link expirou ou já foi usado. Peça um novo e-mail." };
  }
  return { ok: false, erro: "Link inválido." };
}

// Enquanto o usuário troca a senha (veio do link ou código de recuperação),
// ele já tem sessão, mas não deve ir para o painel antes de definir a nova
// senha. O _layout consulta esta marca.
export const estadoRecuperacao = { pendente: false };
