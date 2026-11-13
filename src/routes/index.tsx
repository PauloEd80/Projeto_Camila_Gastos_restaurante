import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Wallet, ChefHat, ShoppingBasket, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { CATEGORIES, HISTORY, MONTHS, brl, costPerMeal, pct, monthlyCost, monthlyAmounts, mergeNotes, accountingMonth } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Dashboard Geral · RefeitórioPro" },
      { name: "description", content: "Visão executiva dos custos do restaurante corporativo em 2026." },
      { property: "og:title", content: "Dashboard Geral · RefeitórioPro" },
      { property: "og:description", content: "Custos mensais, Netfoods vs Mantimentos e categorias de insumo." },
    ],
  }),
  component: Dashboard,
});

export const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tip = (v: number) => brl(v);

export function Kpi({ icon: Icon, label, value, hint }: { icon: typeof Wallet; label: string; value: string; hint: string }) {
  return (
    <Card className="shadow-soft">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <div className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" /></div>
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  const { month, notas, workforce } = useApp();
  const base = HISTORY[month];
  if (!base) return null;
  const quadro = workforce(month);
  const m = { ...base, ...monthlyAmounts(month, notas), colaboradores: quadro.heads.reduce((sum, n) => sum + n, 0), diasUteis: quadro.diasUteis };
  const total = monthlyCost(month, notas);
  const barData = HISTORY.slice(0, 11).map((h) => { const a = monthlyAmounts(h.month, notas); return { mes: MONTHS[h.month], Netfoods: a.netfoods, Mantimentos: a.mantimentos }; });
  const accN = barData.reduce((s, d) => s + d.Netfoods, 0);
  const accM = barData.reduce((s, d) => s + d.Mantimentos, 0);
  const monthNotes = mergeNotes(notas).filter((n) => accountingMonth(n) === month);
  const pie = CATEGORIES.map((c) => ({ name: c, value: monthNotes.reduce((s, n) => s + n.itens.filter((i) => i.categoria === c).reduce((v, i) => v + i.valorTotal, 0), 0) })).filter((d) => d.value > 0);

  return (
    <>
      <PageHeader title="Dashboard Geral" subtitle={`Planilha de despesas · ${MONTHS[month]}/2026${month === 10 ? " · parcial" : ""}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Wallet} label="Custo total do mês" value={brl(total)} hint={total ? "Netfoods + Mantimentos" : "Sem lançamentos no mês"} />
        <Kpi icon={ChefHat} label="Netfoods" value={brl(m.netfoods)} hint={`${pct(total ? m.netfoods / total : 0)} do total`} />
        <Kpi icon={ShoppingBasket} label="Mantimentos" value={brl(m.mantimentos)} hint={`${pct(total ? m.mantimentos / total : 0)} do total`} />
        <Kpi icon={Users} label="Custo colaborador/dia" value={m.colaboradores && m.diasUteis ? brl(costPerMeal({ ...m, netfoods: total, mantimentos: 0 })) : "—"} hint={`${m.colaboradores} colaboradores · ${m.diasUteis} dias úteis`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="shadow-soft xl:col-span-3">
          <CardHeader>
            <CardTitle className="font-display">Netfoods vs Mantimentos</CardTitle>
            <CardDescription>Acumulado Jan–Nov/2026 (novembro parcial): Netfoods {brl(accN)} · Mantimentos {brl(accM)}</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={tip} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="Netfoods" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Mantimentos" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="shadow-soft xl:col-span-2">
          <CardHeader>
            <CardTitle className="font-display">Gastos por categoria</CardTitle>
            <CardDescription>Itens disponíveis nos XMLs · {MONTHS[month]}/2026</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {pie.length ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                    {pie.map((_, i) => <Cell key={i} fill={CHART_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${brl(v)} (${pct(v / total)})`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="grid h-full place-items-center text-center text-sm text-muted-foreground">A planilha não contém produtos ou categorias.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
