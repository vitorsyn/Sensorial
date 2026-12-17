import mqtt from "mqtt";

export const MQTT_BROKER_URL =
  "wss://c2acc9f739334988b6f79ef00c22f2bf.s1.eu.hivemq.cloud:8884/mqtt";
export const MQTT_USER = "sensorial";
export const MQTT_PASS = "K1k2k3k4";

export function topicoDoDispositivo(token: string): string {
  return `sensorial/${token.toLowerCase()}/dados`;
}

// Escuta o tópico do dispositivo por alguns segundos para saber se ele
// (ou o simulador do Wokwi) está mesmo publicando. O firmware publica com
// "retain", então a última leitura chega na hora se ele já mandou algo.
// Resultado: "ok" (recebeu dados), "silencio" (conectou, mas nada chegou)
// ou "sem_conexao" (não conseguiu falar com o broker).
export function verificarDispositivo(
  token: string,
  tempoMs = 8000,
): Promise<"ok" | "silencio" | "sem_conexao"> {
  return new Promise((resolve) => {
    let conectou = false;
    let terminou = false;
    const client = mqtt.connect(MQTT_BROKER_URL, {
      username: MQTT_USER,
      password: MQTT_PASS,
      clientId: "sensorial-check-" + Math.random().toString(16).slice(2),
      connectTimeout: tempoMs,
      reconnectPeriod: 0,
    });

    const fim = (r: "ok" | "silencio" | "sem_conexao") => {
      if (terminou) return;
      terminou = true;
      clearTimeout(t);
      client.end(true);
      resolve(r);
    };
    const t = setTimeout(() => fim(conectou ? "silencio" : "sem_conexao"), tempoMs);

    client.on("connect", () => {
      conectou = true;
      client.subscribe(topicoDoDispositivo(token));
    });
    client.on("message", () => fim("ok"));
    client.on("error", () => fim("sem_conexao"));
  });
}
