import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { NFe } from "./nfe";
import { getWorkforce, nonnegativeInteger, type Workforce } from "./data";

interface Ctx {
  month: number;
  setMonth: (m: number) => void;
  notas: NFe[];
  addNotas: (n: NFe[]) => void;
  removeNota: (id: string) => void;
  clearNotas: () => void;
  aliases: Record<string, string>;
  setAlias: (origem: string, padrao: string) => void;
  removeAlias: (origem: string) => void;
  workforce: (month: number) => Workforce;
  setHead: (month: number, index: number, value: number) => void;
  setDays: (month: number, value: number) => void;
  closings: Partial<Record<number, Closing>>;
  setClosing: (month: number, c: Partial<Closing>) => void;
}
export interface Closing { fechado: boolean; netfoods?: number; mantimentos?: number }
const C = createContext<Ctx | null>(null);
const KEY = "rc-nfe-2026";
const ALIAS_KEY = "rc-aliases-2026";
const WORKFORCE_KEY = "rc-workforce-2026";
const CLOSING_KEY = "rc-closings-2026";

export function AppProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(9);
  const [notas, setNotas] = useState<NFe[]>([]);
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [workforces, setWorkforces] = useState<Partial<Record<number, Workforce>>>({});
  const [closings, setClosings] = useState<Partial<Record<number, Closing>>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setNotas(JSON.parse(raw));
      const rawAliases = localStorage.getItem(ALIAS_KEY);
      if (rawAliases) setAliases(JSON.parse(rawAliases));
      const rawWorkforces = localStorage.getItem(WORKFORCE_KEY);
      if (rawWorkforces) setWorkforces(JSON.parse(rawWorkforces));
      const rawClosings = localStorage.getItem(CLOSING_KEY);
      if (rawClosings) setClosings(JSON.parse(rawClosings));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      localStorage.setItem(KEY, JSON.stringify(notas));
      localStorage.setItem(ALIAS_KEY, JSON.stringify(aliases));
      localStorage.setItem(WORKFORCE_KEY, JSON.stringify(workforces));
      localStorage.setItem(CLOSING_KEY, JSON.stringify(closings));
    }
  }, [notas, aliases, workforces, closings, loaded]);
  return (
    <C.Provider
      value={{
        month,
        setMonth,
        workforce: (m) => getWorkforce(m, workforces),
        setHead: (m, index, value) => setWorkforces((prev) => {
          const current = getWorkforce(m, prev);
          return { ...prev, [m]: { ...current, informado: true, heads: current.heads.map((n, i) => i === index ? nonnegativeInteger(value) : n) } };
        }),
        setDays: (m, value) => setWorkforces((prev) => ({ ...prev, [m]: { ...getWorkforce(m, prev), informado: true, diasUteis: nonnegativeInteger(value) } })),
        closings,
        setClosing: (m, c) => setClosings((prev) => ({ ...prev, [m]: { fechado: false, ...prev[m], ...c } })),
        notas,
        addNotas: (n) =>
          setNotas((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            return [...prev, ...n.filter((x) => !ids.has(x.id))];
          }),
        removeNota: (id) => setNotas((p) => p.filter((x) => x.id !== id)),
        clearNotas: () => setNotas([]),
        aliases,
        setAlias: (origem, padrao) =>
          setAliases((prev) => {
            const next = { ...prev };
            if (padrao && padrao !== origem) next[origem] = padrao;
            else delete next[origem];
            return next;
          }),
        removeAlias: (origem) =>
          setAliases((prev) => {
            const next = { ...prev };
            delete next[origem];
            return next;
          }),
      }}
    >
      {children}
    </C.Provider>
  );
}
export function useApp() {
  const c = useContext(C);
  if (!c) throw new Error("useApp fora do provider");
  return c;
}
