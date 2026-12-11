import { Alert, Platform } from "react-native";

// No navegador (web/Snack) o Alert.alert do React Native não faz nada,
// então usamos as janelas nativas do browser.

export function avisar(titulo: string, mensagem: string, aoFechar?: () => void) {
  if (Platform.OS === "web") {
    window.alert(`${titulo}\n\n${mensagem}`);
    aoFechar?.();
    return;
  }
  Alert.alert(titulo, mensagem, [{ text: "OK", onPress: aoFechar }]);
}

export function confirmar(
  titulo: string,
  mensagem: string,
  textoConfirmar: string,
): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`${titulo}\n\n${mensagem}`));
  }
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
