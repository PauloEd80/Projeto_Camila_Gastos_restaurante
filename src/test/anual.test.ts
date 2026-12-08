import { describe, it, expect } from "vitest";
import { yearRows, yearSummary } from "@/lib/anual";
import { getWorkforce, SHEET_NOTES } from "@/lib/data";

describe("visão anual", () => {
  const rows = yearRows(SHEET_NOTES, (m) => getWorkforce(m), {});
  const s = yearSummary(rows);
  it("consolida Jan–Out", () => {
    expect(s.meses).toBe(10);
    expect(s.total).toBeCloseTo(890868.36, 2);
    expect(s.colaboradores).toBeCloseTo(193.5, 1);
    expect(s.diasUteis).toBe(203);
  });
  it("Jan bate com a planilha", () => {
    expect(rows[0]!.porMes).toBeCloseTo(434.72, 2);
    expect(rows[0]!.porDia).toBeCloseTo(21.74, 2);
  });
  it("Nov entra ao fechar", () => {
    const r = yearRows([], (m) => getWorkforce(m), { 10: { fechado: true } });
    expect(yearSummary(r).meses).toBe(11);
  });
});
