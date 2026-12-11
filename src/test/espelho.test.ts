import { describe, expect, it } from "vitest";
import { snapshotNote } from "@/lib/competencia";
import { allocationCopy, allocationMirror, allocationMirrorTotals, formatCompetence, formatDocumentDate } from "@/lib/espelho";
import type { NFe } from "@/lib/nfe";

const note: NFe = { id: "nf-1", numero: "123", emitente: "Fornecedor A", arquivo: "", cnpj: "", dataEmissao: "2026-11-10", competencia: "2026.10", vencimento: "2026-12-10", valorTotal: 1850, itens: [] };
const workforce = { heads: [2, 2, 15, 8, 0, 19, 14, 25, 11, 9, 17, 14, 2, 13, 2, 12, 6, 4, 10, 0], diasUteis: 21, informado: true };

describe("Espelho de Rateio da Nota Fiscal", () => {
  it("reproduz os vinte centros e fecha o total da NF com 185 funcionários", () => {
    const rows = allocationMirror(snapshotNote(note, workforce));
    expect(rows).toHaveLength(20);
    expect(rows[0]).toEqual({ codigo: "10100", setor: "DIRETORIA", colaboradores: 2, valor: 20 });
    expect(allocationMirrorTotals(rows)).toEqual({ colaboradores: 185, valor: 1850 });
  });

  it("não recalcula o espelho histórico quando o quadro atual muda", () => {
    const saved = snapshotNote(note, workforce);
    const rows = allocationMirror(saved);
    expect(rows[0]?.valor).toBe(20);
    expect(allocationMirrorTotals(rows).valor).toBe(note.valorTotal);
  });

  it("copia código e valor separados por tabulação, incluindo o total exato", () => {
    const text = allocationCopy(allocationMirror(snapshotNote(note, workforce)));
    expect(text.split("\n")[0]).toBe("Centro de Custo\tValor Rateado (R$)");
    expect(text).toContain("10100\t20,00");
    expect(text.split("\n").at(-1)).toBe("TOTAL\t1.850,00");
  });

  it("formata competência e vencimento para o documento", () => {
    expect(formatCompetence("2026.12")).toBe("12/2026");
    expect(formatDocumentDate("2026-12-10T00:00:00")).toBe("10/12/2026");
    expect(formatDocumentDate()).toBe("—");
  });
});
