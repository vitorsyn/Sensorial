import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseConfig";
import { mensagemErroBanco } from "../utils/erros";

export type TipoAlerta = "temperatura" | "umidade";
export type EstadoAlerta = "alto" | "baixo";

export type Alerta = {
  id?: number;
  sensor_id: number;
  usuario_id: string;
  tipo: TipoAlerta;
  valor_limite: number;
  valor_min: number | null;
  valor_max: number | null;
  ativo: boolean;
};

export type Resultado = { ok: true } | { ok: false; erro: string };

export const PADRAO_ALERTA: Record<TipoAlerta, { min: number; max: number }> = {
  temperatura: { min: 15, max: 30 },
  umidade: { min: 30, max: 80 },
};

export const LIMITES_PERMITIDOS: Record<TipoAlerta, { min: number; max: number }> = {
  temperatura: { min: -40, max: 80 },
  umidade: { min: 0, max: 100 },
};

function limiteMax(alerta: Alerta): number {
  return alerta.valor_max ?? alerta.valor_limite;
}

export function avaliarAlerta(
  alerta: Alerta | null,
  valor: number | null,
): EstadoAlerta | null {
  if (!alerta?.ativo || valor === null) return null;
  if (valor > limiteMax(alerta)) return "alto";
  if (alerta.valor_min !== null && valor < alerta.valor_min) return "baixo";
  return null;
}

// ─── Níveis de controle das leituras ───────────────────────────
// Normal: dentro da faixa, com folga · Atenção: perto do limite
// Crítico: fora da faixa (dispara notificação) · Sem alerta: faixa desligada
export type NivelLeitura = "normal" | "atencao" | "critico" | "sem_alerta";

// Quão perto do limite já conta como "atenção"
export const MARGEM_ATENCAO: Record<TipoAlerta, number> = {
  temperatura: 2, // °C
  umidade: 5, // %
};

export const NIVEIS_LEITURA: Record<
  NivelLeitura,
  { nome: string; cor: string; descricao: string }
> = {
  normal: { nome: "Normal", cor: "#16a34a", descricao: "Dentro da faixa configurada" },
  atencao: { nome: "Atenção", cor: "#d97706", descricao: "Perto do limite da faixa" },
  critico: { nome: "Crítico", cor: "#dc2626", descricao: "Fora da faixa — notificação enviada" },
  sem_alerta: { nome: "Sem alerta", cor: "#475569", descricao: "Alerta desligado para esta medida" },
};

export function nivelDaLeitura(
  tipo: TipoAlerta,
  alerta: Alerta | null,
  valor: number | null,
): NivelLeitura {
  if (!alerta?.ativo || valor === null) return "sem_alerta";
  if (avaliarAlerta(alerta, valor)) return "critico";
  const margem = MARGEM_ATENCAO[tipo];
  if (valor >= limiteMax(alerta) - margem) return "atencao";
  if (alerta.valor_min !== null && valor <= alerta.valor_min + margem) return "atencao";
  return "normal";
}

export function descreverFaixa(alerta: Alerta, unidade: string): string {
  const max = limiteMax(alerta);
  return alerta.valor_min !== null
    ? `faixa ${alerta.valor_min}–${max}${unidade}`
    : `máx ${max}${unidade}`;
}

export function mensagemAlerta(
  tipo: TipoAlerta,
  estado: EstadoAlerta,
  valor: number,
  alerta: Alerta,
  nomeDispositivo: string,
): { titulo: string; corpo: string } {
  const un = tipo === "temperatura" ? "°C" : "%";
  const emoji = tipo === "temperatura" ? "🌡️" : "💧";
  const nome = tipo === "temperatura" ? "Temperatura" : "Umidade";
  if (estado === "alto") {
    return {
      titulo: `${emoji} ${nome} Alta`,
      corpo: `${nomeDispositivo}: ${valor}${un} — acima da máxima de ${limiteMax(alerta)}${un}`,
    };
  }
  return {
    titulo: `${emoji} ${nome} Baixa`,
    corpo: `${nomeDispositivo}: ${valor}${un} — abaixo da mínima de ${alerta.valor_min}${un}`,
  };
}

export function useAlertas(sensorId: number | null) {
  const [alertaTemp, setAlertaTemp] = useState<Alerta | null>(null);
  const [alertaUmid, setAlertaUmid] = useState<Alerta | null>(null);
  const [carregando, setCarregando] = useState(false);

  const alertaTempRef = useRef<Alerta | null>(null);
  const alertaUmidRef = useRef<Alerta | null>(null);
  alertaTempRef.current = alertaTemp;
  alertaUmidRef.current = alertaUmid;

  const buscarAlertas = useCallback(async (sid: number) => {
    setCarregando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("alertas")
        .select("*")
        .eq("sensor_id", sid)
        .eq("usuario_id", user.id);

      if (error) {
        console.error("Erro ao buscar alertas:", error.message);
        return;
      }
      setAlertaTemp(data.find((a) => a.tipo === "temperatura") ?? null);
      setAlertaUmid(data.find((a) => a.tipo === "umidade") ?? null);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {

    setAlertaTemp(null);
    setAlertaUmid(null);
    if (!sensorId) return;
    buscarAlertas(sensorId);
  }, [sensorId, buscarAlertas]);

  function estadoDe(tipo: TipoAlerta) {
    return tipo === "temperatura"
      ? { atual: alertaTemp, setter: setAlertaTemp }
      : { atual: alertaUmid, setter: setAlertaUmid };
  }

  async function toggleAlerta(tipo: TipoAlerta): Promise<Resultado> {
    if (!sensorId) {
      return { ok: false, erro: "Nenhum sensor vinculado a este dispositivo." };
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, erro: "Sessão expirada. Entre novamente." };

    const { atual, setter } = estadoDe(tipo);

    if (!atual) {
      const padrao = PADRAO_ALERTA[tipo];
      const { data, error } = await supabase
        .from("alertas")
        .insert([
          {
            sensor_id: sensorId,
            usuario_id: user.id,
            tipo,
            valor_limite: padrao.max,
            valor_min: padrao.min,
            valor_max: padrao.max,
            ativo: true,
          },
        ])
        .select()
        .single();
      if (error || !data) {
        console.error("Erro ao criar alerta:", error?.message);
        return { ok: false, erro: error ? mensagemErroBanco(error) : "Não foi possível criar o alerta." };
      }
      setter(data);
      return { ok: true };
    }

    const { data, error } = await supabase
      .from("alertas")
      .update({ ativo: !atual.ativo })
      .eq("id", atual.id)
      .select()
      .single();
    if (error || !data) {
      console.error("Erro ao alternar alerta:", error?.message);
      return { ok: false, erro: error ? mensagemErroBanco(error) : "Não foi possível atualizar o alerta." };
    }
    setter(data);
    return { ok: true };
  }

  async function salvarFaixa(
    tipo: TipoAlerta,
    min: number,
    max: number,
  ): Promise<Resultado> {
    if (min >= max) {
      return { ok: false, erro: "A mínima precisa ser menor que a máxima." };
    }
    const { atual, setter } = estadoDe(tipo);
    if (!atual?.id) {
      return { ok: false, erro: "Ligue o alerta antes de definir a faixa." };
    }

    const { data, error } = await supabase
      .from("alertas")
      .update({ valor_min: min, valor_max: max, valor_limite: max })
      .eq("id", atual.id)
      .select()
      .single();
    if (error || !data) {
      console.error("Erro ao salvar faixa:", error?.message);
      return { ok: false, erro: error ? mensagemErroBanco(error) : "Não foi possível salvar a faixa." };
    }
    setter(data);
    return { ok: true };
  }

  return {
    alertaTemp,
    alertaUmid,
    alertaTempRef,
    alertaUmidRef,
    carregando,
    toggleAlerta,
    salvarFaixa,
    recarregar: buscarAlertas,
  };
}
