import { describe, it, expect } from "vitest";
import { allocate } from "@/lib/data";
import { classify } from "@/lib/nfe";

describe("rateio", () => {
  it("divide proporcional aos colaboradores e fecha no total", () => {
    const v = allocate(1000, [{ colaboradores: 1 }, { colaboradores: 2 }, { colaboradores: 3 }]);
    expect(v.reduce((a, b) => a + b, 0)).toBeCloseTo(1000, 2);
    expect(v[0]).toBeCloseTo(166.67, 2);
  });
});
describe("classificação", () => {
  it("classifica por descrição", () => {
    expect(classify("FILE DE FRANGO CONG", "")).toBe("Carnes/Proteínas");
    expect(classify("ARROZ TIPO 1", "10063021")).toBe("Mercearia");
  });
});
