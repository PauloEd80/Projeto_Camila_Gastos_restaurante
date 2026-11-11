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
  [48250, 21430, 205, 20],
  [45980, 20110, 184, 19],
  [51320, 23870, 186, 22],
  [49870, 22640, 185, 20],
  [52440, 24120, 189, 21],
  [50110, 23050, 190, 21],
  [53680, 25310, 192, 23],
  [54920, 24780, 195, 21],
  [52760, 23990, 193, 21],
  [55340, 26150, 185, 21],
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
  { codigo: "10100", setor: "DIRETORIA" },
  { codigo: "10200", setor: "ADMINISTRATIVO" },
  { codigo: "20130", setor: "ALMOXARIFADO" },
  { codigo: "20700", setor: "ANTISSEPTICO" },
  { codigo: "10802", setor: "COMERCIAL - ADM" },
  { codigo: "20500", setor: "EMBALAGEM + BLISTAGEM" },
  { codigo: "20300", setor: "ENCERDAGEM (TUFAGEM)" },
  { codigo: "20600", setor: "FIO DENTAL" },
  { codigo: "20800", setor: "GEL / CREME DENTAL" },
  { codigo: "20101", setor: "GESTÃO INDUSTRIAL" },
  { codigo: "20200", setor: "INJEÇÃO" },
  { codigo: "20102", setor: "MANUTENÇÃO" },
  { codigo: "10803", setor: "MARKETING" },
  { codigo: "29000", setor: "MONTAGEM / REVISÕES" },
  { codigo: "10601", setor: "P&D" },
  { codigo: "20120", setor: "QUALIDADE" },
  { codigo: "10400", setor: "RH / SEGURANÇA" },
  { codigo: "20701", setor: "SOPRO" },
  { codigo: "10700", setor: "LOGÍSTICA" },
  { codigo: "20400", setor: "MÁSCARA" },
];

export interface Workforce {
  heads: number[];
  diasUteis: number;
  informado: boolean;
}

export const OFFICIAL_WORKFORCE: Partial<Record<number, Workforce>> = {
  0: { heads: [2, 2, 19, 9, 0, 22, 19, 31, 8, 10, 19, 13, 2, 11, 2, 14, 6, 4, 11, 1], diasUteis: 20, informado: true },
  9: { heads: [2, 2, 15, 8, 0, 19, 14, 25, 11, 9, 17, 14, 2, 13, 2, 12, 6, 4, 10, 0], diasUteis: 21, informado: true },
};

export function getWorkforce(month: number, overrides: Partial<Record<number, Workforce>> = {}): Workforce {
  return overrides[month] ?? OFFICIAL_WORKFORCE[month] ?? { heads: COST_CENTERS.map(() => 0), diasUteis: 0, informado: false };
}

export const nonnegativeInteger = (value: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

/** Uses the fiscal date as written in the document, without browser timezone conversion. */
export function invoiceMonth(date: string): number | null {
  const match = /^2026-(0[1-9]|1[0-2])-\d{2}(?:T|$)/.exec(date);
  return match?.[1] ? Number(match[1]) - 1 : null;
}

export function monthlyCost(month: number, notas: { dataEmissao: string; valorTotal: number }[]) {
  const base = HISTORY[month];
  return (base ? base.netfoods + base.mantimentos : 0) + notas.filter((n) => invoiceMonth(n.dataEmissao) === month).reduce((sum, n) => sum + n.valorTotal, 0);
}

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function costPerMeal(m: Pick<MonthData, "netfoods" | "mantimentos" | "colaboradores" | "diasUteis">) {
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
  const maxI = centers.reduce((mi, c, i) => (c.colaboradores > (centers[mi]?.colaboradores ?? 0) ? i : mi), 0);
  vals[maxI] = Math.round(((vals[maxI] ?? 0) + diff) * 100) / 100;
  return vals;
}
