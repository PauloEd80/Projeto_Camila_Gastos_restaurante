import { COST_CENTERS } from "./data";
import type { NFe } from "./nfe";

export interface AllocationMirrorRow {
  codigo: string;
  setor: string;
  colaboradores: number;
  valor: number;
}

/** Reproduz apenas o rateio gravado na nota, sem alterar o histórico. */
export function allocationMirror(note: Pick<NFe, "rateio">): AllocationMirrorRow[] {
  return COST_CENTERS.map((center) => {
    const saved = note.rateio?.find((row) => row.codigo === center.codigo);
    return { ...center, colaboradores: saved?.colaboradores ?? 0, valor: saved?.valor ?? 0 };
  });
}

export function allocationMirrorTotals(rows: AllocationMirrorRow[]) {
  return {
    colaboradores: rows.reduce((sum, row) => sum + row.colaboradores, 0),
    valor: Math.round(rows.reduce((sum, row) => sum + row.valor, 0) * 100) / 100,
  };
}

const copyNumber = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Texto separado por tabulações para colar código e valor diretamente no ERP. */
export function allocationCopy(rows: AllocationMirrorRow[]): string {
  const totals = allocationMirrorTotals(rows);
  return [
    "Centro de Custo\tValor Rateado (R$)",
    ...rows.map((row) => `${row.codigo}\t${copyNumber(row.valor)}`),
    `TOTAL\t${copyNumber(totals.valor)}`,
  ].join("\n");
}

export const formatCompetence = (value: string | null): string => value ? `${value.slice(5)}/${value.slice(0, 4)}` : "—";
export const formatDocumentDate = (value?: string): string => value?.slice(0, 10).split("-").reverse().join("/") || "—";
