// Cálculos derivados de temperatura (°C) e umidade relativa (%)

// Ponto de orvalho pela fórmula de Magnus
export function pontoDeOrvalho(temp: number, umid: number): number | null {
  if (umid <= 0) return null;
  const a = 17.62;
  const b = 243.12;
  const gama = Math.log(umid / 100) + (a * temp) / (b + temp);
  return (b * gama) / (a - gama);
}

// Sensação térmica (índice de calor, NOAA/Rothfusz). Abaixo de 27 °C ou
// 40 % de umidade o índice não se aplica e vale a própria temperatura.
export function sensacaoTermica(temp: number, umid: number): number {
  if (temp < 27 || umid < 40) return temp;
  const t = (temp * 9) / 5 + 32;
  const r = umid;
  const hi =
    -42.379 +
    2.04901523 * t +
    10.14333127 * r -
    0.22475541 * t * r -
    0.00683783 * t * t -
    0.05481717 * r * r +
    0.00122874 * t * t * r +
    0.00085282 * t * r * r -
    0.00000199 * t * t * r * r;
  return ((hi - 32) * 5) / 9;
}

export function tempoDesde(data: Date | null, agora: number): string {
  if (!data) return "—";
  const s = Math.max(0, Math.round((agora - data.getTime()) / 1000));
  if (s < 60) return `há ${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h}h`;
  return `há ${Math.round(h / 24)} dia(s)`;
}

export type Resumo = {
  min: number;
  max: number;
  media: number;
  // diferença entre a leitura mais recente e a de ~1h antes
  variacao1h: number | null;
};

export function resumir(
  leituras: { valor: number; quando: number }[],
): Resumo | null {
  if (leituras.length === 0) return null;
  const valores = leituras.map((l) => l.valor);
  const ultima = leituras[leituras.length - 1];
  const umaHoraAntes = ultima.quando - 60 * 60 * 1000;
  // primeira leitura dentro da última hora
  const base = leituras.find((l) => l.quando >= umaHoraAntes);
  return {
    min: Math.min(...valores),
    max: Math.max(...valores),
    media: valores.reduce((a, b) => a + b, 0) / valores.length,
    variacao1h: base && base !== ultima ? ultima.valor - base.valor : null,
  };
}
