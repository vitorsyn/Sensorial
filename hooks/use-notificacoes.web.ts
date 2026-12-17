// Versão para navegador (site na Vercel). O Expo escolhe este arquivo
// sozinho quando roda na web; o celular continua usando use-notificacoes.ts.
// No PC o alerta aparece como notificação do sistema (canto da tela).
import { useEffect } from "react";

function temNotificacao() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function useNotificacoes() {
  useEffect(() => {
    if (temNotificacao() && Notification.permission === "default") {
      Notification.requestPermission().catch((e) =>
        console.warn("Não foi possível pedir permissão de notificação:", e),
      );
    }
  }, []);

  async function enviarAlerta(titulo: string, corpo: string) {
    try {
      if (temNotificacao() && Notification.permission === "granted") {
        new Notification(titulo, { body: corpo, icon: "/favicon.ico" });
      } else {
        console.log(`[Alerta] ${titulo}: ${corpo}`);
      }
    } catch (e) {
      console.warn("Falha ao mostrar notificação:", e);
    }
  }

  return { enviarAlerta };
}
