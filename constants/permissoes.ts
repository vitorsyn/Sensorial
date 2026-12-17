// Níveis de usuário e o que cada um pode fazer.
// A mesma matriz está no banco (supabase/sql/niveis-de-acesso.sql), que é
// quem realmente bloqueia. Aqui ela serve para a tela esconder/travar o que
// o usuário não pode usar e para mostrar a tabela de permissões.

export type Perfil = "admin" | "operador" | "visualizador";

export type Permissao =
  | "ver_painel"
  | "ver_historico"
  | "ver_todos_dispositivos"
  | "gerenciar_dispositivos"
  | "configurar_alertas"
  | "gerenciar_usuarios"
  | "ver_registro_acoes";

export const PERFIS: Record<
  Perfil,
  { nome: string; nivel: number; descricao: string; cor: string }
> = {
  admin: {
    nome: "Administrador",
    nivel: 3,
    descricao: "Controle total: usuários, dispositivos, alertas e auditoria.",
    cor: "#f59e0b",
  },
  operador: {
    nome: "Operador",
    nivel: 2,
    descricao: "Vincula os próprios dispositivos e configura alertas.",
    cor: "#a78bfa",
  },
  visualizador: {
    nome: "Visualizador",
    nivel: 1,
    descricao: "Somente leitura: acompanha painel e histórico.",
    cor: "#2dd4bf",
  },
};

// Do maior para o menor nível
export const ORDEM_PERFIS: Perfil[] = ["admin", "operador", "visualizador"];

export const PERMISSOES: { chave: Permissao; descricao: string }[] = [
  { chave: "ver_painel", descricao: "Ver o painel em tempo real" },
  { chave: "ver_historico", descricao: "Ver o histórico de leituras" },
  { chave: "ver_todos_dispositivos", descricao: "Ver dispositivos de todos os usuários" },
  { chave: "gerenciar_dispositivos", descricao: "Vincular e alterar dispositivos" },
  { chave: "configurar_alertas", descricao: "Ligar alertas e definir faixas" },
  { chave: "gerenciar_usuarios", descricao: "Alterar o nível de outros usuários" },
  { chave: "ver_registro_acoes", descricao: "Ver o registro de ações (auditoria)" },
];

export const MATRIZ: Record<Perfil, Permissao[]> = {
  admin: [
    "ver_painel",
    "ver_historico",
    "ver_todos_dispositivos",
    "gerenciar_dispositivos",
    "configurar_alertas",
    "gerenciar_usuarios",
    "ver_registro_acoes",
  ],
  operador: ["ver_painel", "ver_historico", "gerenciar_dispositivos", "configurar_alertas"],
  visualizador: ["ver_painel", "ver_historico", "ver_todos_dispositivos"],
};

export function pode(perfil: Perfil, permissao: Permissao): boolean {
  return MATRIZ[perfil].includes(permissao);
}

export function ehPerfil(valor: unknown): valor is Perfil {
  return valor === "admin" || valor === "operador" || valor === "visualizador";
}
