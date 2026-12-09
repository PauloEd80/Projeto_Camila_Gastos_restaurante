import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { NFe } from "./nfe";
import { getWorkforce, mergeNotes, nonnegativeInteger, noteCompetence, type Workforce } from "./data";
import { uniquePurchases, type ProductPurchase } from "./produtos";

import { competenceWorkforce, snapshotNote, saveWorkforceNotes } from "./competencia";
import { reconcileSuppliers, type SupplierMonth } from "./fornecedor-planilha";

export interface SupplierImport { arquivo: string; data: string; rows: SupplierMonth[] }
interface Ctx {
  competenceWorkforce: (key: string) => Workforce;
  saveWorkforce: (key: string, w: Workforce, recalculate: boolean) => void;
  competenceKeys: string[];
  supplierImports: SupplierImport[];
  importSuppliers: (rows: SupplierMonth[], arquivo: string) => void;
  month: number;
  setMonth: (m: number) => void;
  notas: NFe[];
  addNotas: (n: NFe[]) => void;
  updateNota: (n: NFe) => void;
  removeNota: (id: string) => void;
  resetData: () => void;
  aliases: Record<string, string>;
  setAlias: (origem: string, padrao: string) => void;
  removeAlias: (origem: string) => void;
  workforce: (month: number) => Workforce;
  setHead: (month: number, index: number, value: number) => void;
  setTotalHeads: (month: number, value: number) => void;
  setDays: (month: number, value: number) => void;
  closings: Partial<Record<number, Closing>>;
  setClosing: (month: number, c: Partial<Closing>) => void;
  products: ProductPurchase[];
  productsReplaceXml: boolean;
  saveProducts: (rows: ProductPurchase[], replace: boolean) => void;
}
export interface Closing { fechado: boolean; netfoods?: number; mantimentos?: number }
const C = createContext<Ctx | null>(null);
const LEDGER_KEY = "rc-ledger-2026-v1";
const LEGACY_KEY = "rc-nfe-2026";
const ALIAS_KEY = "rc-aliases-2026";
const WORKFORCE_KEY = "rc-workforce-2026";
const CLOSING_KEY = "rc-closings-2026";
const PRODUCT_KEY = "rc-products-2026";

export function AppProvider({ children }: { children: ReactNode }) {
  const [supplierImports, setSupplierImports] = useState<SupplierImport[]>([]);
  const [month, setMonth] = useState(9);
  const [notas, setNotas] = useState<NFe[]>(() => mergeNotes([]));
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [workforces, setWorkforces] = useState<Partial<Record<string, Workforce>>>({});
  const [closings, setClosings] = useState<Partial<Record<number, Closing>>>({});
  const [productBase, setProductBase] = useState<{ rows: ProductPurchase[]; replaceXml: boolean }>({ rows: [], replaceXml: false });

  useEffect(() => {
    try {
      const rawImport = localStorage.getItem("rc-supplier-imports-2026");
      if (rawImport) setSupplierImports(JSON.parse(rawImport));
      const rawLedger = localStorage.getItem(LEDGER_KEY);
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (rawLedger) {
        const parsed = JSON.parse(rawLedger);
        if (Array.isArray(parsed)) setNotas(parsed);
      } else if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) setNotas(mergeNotes(parsed));
      }
      const rawAliases = localStorage.getItem(ALIAS_KEY);
      if (rawAliases) setAliases(JSON.parse(rawAliases));
      const rawWorkforces = localStorage.getItem(WORKFORCE_KEY);
      if (rawWorkforces) setWorkforces(JSON.parse(rawWorkforces));
      const rawClosings = localStorage.getItem(CLOSING_KEY);
      if (rawClosings) setClosings(JSON.parse(rawClosings));
      const rawProducts = localStorage.getItem(PRODUCT_KEY);
      if (rawProducts) setProductBase(JSON.parse(rawProducts));
    } catch {}
    setNotas(prev => prev.map(n => n.rateio ? n : snapshotNote(n, competenceWorkforce(noteCompetence(n) ?? "", JSON.parse(localStorage.getItem(WORKFORCE_KEY) ?? "{}")))));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("rc-supplier-imports-2026", JSON.stringify(supplierImports));
      localStorage.setItem(LEDGER_KEY, JSON.stringify(notas));
      localStorage.setItem(ALIAS_KEY, JSON.stringify(aliases));
      localStorage.setItem(WORKFORCE_KEY, JSON.stringify(workforces));
      localStorage.setItem(CLOSING_KEY, JSON.stringify(closings));
      localStorage.setItem(PRODUCT_KEY, JSON.stringify(productBase));
    }
  }, [notas, aliases, workforces, closings, productBase, supplierImports, loaded]);

  const setTotalHeads = (month: number, value: number) => setWorkforces((prev) => {
    const current = getWorkforce(month, prev);
    const difference = nonnegativeInteger(value) - current.heads.reduce((sum, n) => sum + n, 0);
    const index = current.heads.reduce((largest, n, i) => n > (current.heads[largest] ?? 0) ? i : largest, 0);
    return { ...prev, [month]: { ...current, informado: true, heads: current.heads.map((n, i) => i === index ? Math.max(0, n + difference) : n) } };
  });

  return (
    <C.Provider value={{
      month, setMonth, notas,
      competenceWorkforce: key => competenceWorkforce(key, workforces),
      competenceKeys: [...new Set([...Array.from({ length: 12 }, (_, m) => `2026.${String(m + 1).padStart(2, "0")}`), ...Object.keys(workforces).filter(k => k.includes(".")), ...notas.map(n => noteCompetence(n)).filter((k): k is string => !!k)])].sort(),
      saveWorkforce: (key, w, recalculate) => {
        setWorkforces(prev => ({ ...prev, [key.startsWith("2026.") ? Number(key.slice(5)) - 1 : key]: w }));
        setNotas(prev => saveWorkforceNotes(prev, key, w, recalculate));
      },
      supplierImports,
      importSuppliers: (rows, arquivo) => {
        setNotas(prev => reconcileSuppliers(rows, prev).map(n => n.rateio ? n : snapshotNote(n, competenceWorkforce(noteCompetence(n) ?? "", workforces))));
        setSupplierImports(prev => [...prev, { rows, arquivo, data: new Date().toISOString() }]);
      },
      addNotas: (incoming) => setNotas((prev) => mergeNotes(incoming.map(n => snapshotNote(n, competenceWorkforce(noteCompetence(n) ?? "", workforces))), prev)),
      updateNota: (note) => setNotas((prev) => prev.map((n) => n.id === note.id ? (n.valorTotal === note.valorTotal && noteCompetence(n) === noteCompetence(note) ? { ...note, ...(n.rateio ? { rateio: n.rateio, rateioGravadoEm: n.rateioGravadoEm ?? "" } : {}) } : snapshotNote(note, competenceWorkforce(noteCompetence(note) ?? "", workforces))) : n)),
      removeNota: (id) => setNotas((prev) => prev.filter((n) => n.id !== id)),
      resetData: () => { setNotas(mergeNotes([]).map(n => snapshotNote(n, competenceWorkforce(noteCompetence(n) ?? "", {})))); setWorkforces({}); setSupplierImports([]); setClosings({}); setAliases({}); setProductBase({ rows: [], replaceXml: false }); },
      products: productBase.rows,
      productsReplaceXml: productBase.replaceXml,
      saveProducts: (rows, replace) => setProductBase((prev) => ({ rows: uniquePurchases(replace ? rows : [...prev.rows, ...rows]), replaceXml: replace || prev.replaceXml })),
      workforce: (m) => getWorkforce(m, workforces),
      setHead: (m, index, value) => setWorkforces((prev) => {
        const current = getWorkforce(m, prev);
        return { ...prev, [m]: { ...current, informado: true, heads: current.heads.map((n, i) => i === index ? nonnegativeInteger(value) : n) } };
      }),
      setTotalHeads,
      setDays: (m, value) => setWorkforces((prev) => ({ ...prev, [m]: { ...getWorkforce(m, prev), informado: true, diasUteis: nonnegativeInteger(value) } })),
      closings,
      setClosing: (m, c) => setClosings((prev) => ({ ...prev, [m]: { fechado: false, ...prev[m], ...c } })),
      aliases,
      setAlias: (origem, padrao) => setAliases((prev) => {
        const next = { ...prev };
        if (padrao && padrao !== origem) next[origem] = padrao; else delete next[origem];
        return next;
      }),
      removeAlias: (origem) => setAliases((prev) => { const next = { ...prev }; delete next[origem]; return next; }),
    }}>
      {children}
    </C.Provider>
  );
}

export function useApp() {
  const context = useContext(C);
  if (!context) throw new Error("useApp fora do provider");
  return context;
}
