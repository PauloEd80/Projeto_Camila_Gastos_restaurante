import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { NFe } from "./nfe";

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
}
const C = createContext<Ctx | null>(null);
const KEY = "rc-nfe-2026";
const ALIAS_KEY = "rc-aliases-2026";

export function AppProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(9);
  const [notas, setNotas] = useState<NFe[]>([]);
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setNotas(JSON.parse(raw));
      const rawAliases = localStorage.getItem(ALIAS_KEY);
      if (rawAliases) setAliases(JSON.parse(rawAliases));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      localStorage.setItem(KEY, JSON.stringify(notas));
      localStorage.setItem(ALIAS_KEY, JSON.stringify(aliases));
    }
  }, [notas, aliases, loaded]);
  return (
    <C.Provider
      value={{
        month,
        setMonth,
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
