import { Alert as AlertNativo, AlertButton, AlertOptions, Platform } from "react-native";

// No navegador (web/Snack) o Alert.alert do React Native não faz nada,
// então usamos as janelas nativas do browser (alert/confirm).
// As telas importam `Alert` daqui em vez de "react-native": no celular
// continua sendo o Alert normal.

const NO_NAVEGADOR = Platform.OS === "web";

function alertaWeb(titulo: string, mensagem?: string, botoes?: AlertButton[]) {
  const texto = mensagem ? `${titulo}\n\n${mensagem}` : titulo;
  const lista = botoes ?? [];
  const cancelar = lista.find((b) => b.style === "cancel");
  const acoes = lista.filter((b) => b.style !== "cancel");

  // Um botão só (ou nenhum): aviso simples com "OK"
  if (acoes.length === 0 || (acoes.length === 1 && !cancelar)) {
    window.alert(texto);
    (acoes[0] ?? cancelar)?.onPress?.();
    return;
  }

  // Cancelar + ação: janela de confirmação ("OK" = a ação)
  const acao = acoes[acoes.length - 1];
  const ok = window.confirm(`${texto}\n\n[OK] = ${acao.text}`);
  if (ok) acao.onPress?.();
  else cancelar?.onPress?.();
}

export const Alert = {
  alert(titulo: string, mensagem?: string, botoes?: AlertButton[], opcoes?: AlertOptions) {
    if (NO_NAVEGADOR) {
      alertaWeb(titulo, mensagem, botoes);
      return;
    }
    AlertNativo.alert(titulo, mensagem, botoes, opcoes);
  },
};

export function avisar(titulo: string, mensagem: string, aoFechar?: () => void) {
  Alert.alert(titulo, mensagem, [{ text: "OK", onPress: aoFechar }]);
}

export function confirmar(
  titulo: string,
  mensagem: string,
  textoConfirmar: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: textoConfirmar, style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
