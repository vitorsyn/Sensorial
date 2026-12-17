import { Platform, useWindowDimensions } from "react-native";

// A partir desta largura (em px) o site mostra o layout de computador:
// menu lateral e conteúdo em colunas. Abaixo disso (ou no celular),
// tudo fica como no app.
export const LARGURA_DESKTOP = 900;
// Largura máxima do conteúdo no PC, para não esticar em monitores grandes
export const LARGURA_MAXIMA_CONTEUDO = 1180;
// Largura do menu lateral (aba de navegação na esquerda)
export const LARGURA_MENU_LATERAL = 220;

export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === "web" && width >= LARGURA_DESKTOP;
}

// Estilo para centralizar o conteúdo de uma tela no PC
export const conteudoDesktop = {
  width: "100%",
  maxWidth: LARGURA_MAXIMA_CONTEUDO,
  alignSelf: "center",
  paddingHorizontal: 40,
  paddingTop: 40,
} as const;
