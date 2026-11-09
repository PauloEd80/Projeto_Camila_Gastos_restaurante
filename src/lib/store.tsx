import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { NFe } from "./nfe";

interface Ctx {
  month: number;
  setMonth: (m: number) => void;
  notas: NFe[];
  addNotas: (n: NFe[]) => void;
  removeNota: (id: string) => void;
  clearNotas: () => void;
}
const C = createContext<Ctx | null>(null);
const KEY = "rc-nfe-2026";

export function AppProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(9);
  const [notas, setNotas] = useState<NFe[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setNotas(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(notas));
  }, [notas, loaded]);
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
