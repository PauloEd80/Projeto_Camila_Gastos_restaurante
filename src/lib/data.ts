export const MONTHS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
] as const;

export const CATEGORIES = [
  "Carnes/Proteínas",
  "Hortifrúti",
  "Mercearia",
  "Laticínios",
  "Descartáveis/Embalagens",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface MonthData {
  month: number; // 0-11
  netfoods: number;
  mantimentos: number;
  colaboradores: number;
  diasUteis: number;
  categorias: Record<Category, number>;
}

// Histórico 2026 (Jan–Out realizados; Nov–Dez sem lançamentos)
const base: [number, number, number, number][] = [
  [48250, 21430, 182, 20],
  [45980, 20110, 184, 19],
  [51320, 23870, 186, 22],
  [49870, 22640, 185, 20],
  [52440, 24120, 189, 21],
  [50110, 23050, 190, 21],
  [53680, 25310, 192, 23],
  [54920, 24780, 195, 21],
  [52760, 23990, 193, 21],
  [55340, 26150, 196, 22],
  [0, 0, 196, 20],
  [0, 0, 196, 19],
];
const split: Record<Category, number> = {
  "Carnes/Proteínas": 0.38,
  Hortifrúti: 0.18,
  Mercearia: 0.24,
  Laticínios: 0.12,
  "Descartáveis/Embalagens": 0.08,
};

export const HISTORY: MonthData[] = base.map(([n, m, c, d], i) => {
  const total = n + m;
  const wobble = ((i % 3) - 1) * 0.01;
  const categorias = Object.fromEntries(
    CATEGORIES.map((k, j) => [k, Math.round(total * (split[k] + (j === 0 ? wobble : j === 1 ? -wobble : 0)))]),
  ) as Record<Category, number>;
  return { month: i, netfoods: n, mantimentos: m, colaboradores: c, diasUteis: d, categorias };
});

export const SUPPLIERS = [
  { nome: "Netfoods Alimentação Ltda", cnpj: "12.345.678/0001-90", tipo: "Netfoods", share: 1 },
  { nome: "Atacadão Distribuidora S.A.", cnpj: "75.315.333/0001-09", tipo: "Mantimentos", share: 0.34 },
  { nome: "Frigorífico Serra Gaúcha", cnpj: "08.912.443/0001-21", tipo: "Mantimentos", share: 0.27 },
  { nome: "Hortifruti Vale Verde", cnpj: "21.778.010/0001-55", tipo: "Mantimentos", share: 0.19 },
  { nome: "Laticínios Bom Pasto", cnpj: "33.410.902/0001-40", tipo: "Mantimentos", share: 0.12 },
  { nome: "EmbalaSul Descartáveis", cnpj: "44.120.665/0001-02", tipo: "Mantimentos", share: 0.08 },
] as const;

export const COST_CENTERS = [
  { codigo: "CC-101", setor: "Produção", colaboradores: 78 },
  { codigo: "CC-102", setor: "Logística", colaboradores: 34 },
  { codigo: "CC-103", setor: "Manutenção", colaboradores: 22 },
  { codigo: "CC-201", setor: "Administrativo", colaboradores: 26 },
  { codigo: "CC-202", setor: "Comercial", colaboradores: 18 },
  { codigo: "CC-301", setor: "Qualidade", colaboradores: 12 },
  { codigo: "CC-302", setor: "TI", colaboradores: 6 },
];

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function costPerMeal(m: MonthData) {
  const total = m.netfoods + m.mantimentos;
  const refeicoes = m.colaboradores * m.diasUteis;
  return refeicoes ? total / refeicoes : 0;
}

/** Rateio proporcional ao nº de colaboradores do setor; resíduo de arredondamento vai ao maior setor. */
export function allocate(total: number, centers: { colaboradores: number }[]) {
  const heads = centers.reduce((s, c) => s + c.colaboradores, 0);
  if (!heads) return centers.map(() => 0);
  const vals = centers.map((c) => Math.round((total * c.colaboradores * 100) / heads) / 100);
  const diff = Math.round((total - vals.reduce((a, b) => a + b, 0)) * 100) / 100;
  const maxI = centers.reduce((mi, c, i) => (c.colaboradores > centers[mi]!.colaboradores ? i : mi), 0);
  vals[maxI] = Math.round((vals[maxI]! + diff) * 100) / 100;
  return vals;
}
