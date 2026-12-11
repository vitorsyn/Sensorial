import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

const NO_NAVEGADOR = Platform.OS === "web";

// Configura como as notificações aparecem enquanto o app está aberto
// (só no celular; no navegador usamos a Notification API do browser)
if (!NO_NAVEGADOR) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function navegadorTemNotificacao() {
  return NO_NAVEGADOR && typeof window !== "undefined" && "Notification" in window;
}

export function useNotificacoes() {
  const permissaoSolicitada = useRef(false);

  useEffect(() => {
    solicitarPermissao().catch((e) =>
      console.warn("Não foi possível pedir permissão de notificação:", e),
    );
  }, []);

  async function solicitarPermissao() {
    if (permissaoSolicitada.current) return;
    permissaoSolicitada.current = true;

    if (NO_NAVEGADOR) {
      if (navegadorTemNotificacao() && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      return;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("alertas-sensorial", {
        name: "Alertas Sensorial",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#a78bfa",
      });
    }

    await Notifications.requestPermissionsAsync();
  }

  async function enviarAlerta(titulo: string, corpo: string) {
    try {
      if (NO_NAVEGADOR) {
        // No PC aparece como notificação do sistema (canto da tela)
        if (navegadorTemNotificacao() && Notification.permission === "granted") {
          new Notification(titulo, { body: corpo });
        } else {
          console.log(`[Alerta] ${titulo}: ${corpo}`);
        }
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: titulo,
          body: corpo,
          sound: true,
          ...(Platform.OS === "android" && {
            channelId: "alertas-sensorial",
          }),
        },
        trigger: null, // dispara imediatamente
      });
    } catch (e) {
      console.warn("Falha ao mostrar notificação:", e);
    }
  }

  return { enviarAlerta };
}
