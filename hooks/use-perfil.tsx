import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { ehPerfil, Perfil, Permissao, pode as podeNaMatriz } from "../constants/permissoes";
import { supabase } from "../supabaseConfig";

type EstadoPerfil = {
  userId: string | null;
  perfil: Perfil;
  nome: string | null;
  email: string | null;
  carregando: boolean;
  // true quando o banco ainda não tem a coluna "perfil" (SQL não rodado)
  semNiveisNoBanco: boolean;
  pode: (permissao: Permissao) => boolean;
  recarregar: () => Promise<void>;
};

// Enquanto não sabe o nível, assume o mais baixo (nada de liberar a mais)
const PERFIL_PADRAO: Perfil = "visualizador";

const PerfilContext = createContext<EstadoPerfil | null>(null);

export function PerfilProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_PADRAO);
  const [nome, setNome] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [semNiveisNoBanco, setSemNiveisNoBanco] = useState(false);

  const recarregar = useCallback(async () => {
    if (!userId) {
      setPerfil(PERFIL_PADRAO);
      setNome(null);
      setEmail(null);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    const { data, error } = await supabase
      .from("usuarios")
      .select("nome, email, perfil")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      // Coluna "perfil" ainda não existe: mantém o app como era antes
      // (todo usuário com acesso de operador) até o SQL ser rodado.
      console.warn("Níveis de acesso indisponíveis:", error.message);
      setSemNiveisNoBanco(true);
      setPerfil("operador");
      const { data: basico } = await supabase
        .from("usuarios")
        .select("nome, email")
        .eq("id", userId)
        .maybeSingle();
      setNome(basico?.nome ?? null);
      setEmail(basico?.email ?? null);
    } else {
      setSemNiveisNoBanco(false);
      setPerfil(ehPerfil(data?.perfil) ? data.perfil : PERFIL_PADRAO);
      setNome(data?.nome ?? null);
      setEmail(data?.email ?? null);
    }
    setCarregando(false);
  }, [userId]);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const pode = useCallback(
    (permissao: Permissao) => podeNaMatriz(perfil, permissao),
    [perfil],
  );

  return (
    <PerfilContext.Provider
      value={{ userId, perfil, nome, email, carregando, semNiveisNoBanco, pode, recarregar }}
    >
      {children}
    </PerfilContext.Provider>
  );
}

export function usePerfil(): EstadoPerfil {
  const ctx = useContext(PerfilContext);
  if (!ctx) throw new Error("usePerfil precisa estar dentro de <PerfilProvider>");
  return ctx;
}
