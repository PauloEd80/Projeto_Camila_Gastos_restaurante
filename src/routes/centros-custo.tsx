import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { COST_CENTERS, HISTORY, MONTHS, allocate, brl, pct } from "@/lib/data";

export const Route = createFileRoute("/centros-custo")({
  head: () => ({
    meta: [
      { title: "Centros de Custo & Rateio · RefeitórioPro" },
      { name: "description", content: "Rateio do custo do refeitório por setor, proporcional ao número de colaboradores." },
      { property: "og:title", content: "Centros de Custo & Rateio · RefeitórioPro" },
      { property: "og:description", content: "Rateio mensal por centro de custo com histórico 2026." },
    ],
  }),
  component: CentrosCusto,
});

function CentrosCusto() {
  const { month } = useApp();
  const [heads, setHeads] = useState(COST_CENTERS.map((c) => c.colaboradores));
  const centers = COST_CENTERS.map((c, i) => ({ ...c, colaboradores: heads[i] ?? 0 }));
  const m = HISTORY[month]!;
  const total = m.netfoods + m.mantimentos;
  const vals = allocate(total, centers);
  const totalHeads = heads.reduce((a, b) => a + b, 0);
  const trend = HISTORY.slice(0, 10).map((h) => ({ mes: MONTHS[h.month], "Custo/colaborador": Math.round(((h.netfoods + h.mantimentos) / h.colaboradores) * 100) / 100 }));

  return (
    <>
      <PageHeader title="Centros de Custo & Rateio" subtitle={`Rateio de ${brl(total)} em ${MONTHS[month]}/2026 · proporcional ao nº de colaboradores`} />
      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="shadow-soft xl:col-span-3">
          <CardHeader><CardTitle className="font-display">Rateio por setor</CardTitle><CardDescription>Edite o nº de colaboradores para simular</CardDescription></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Centro de custo</TableHead><TableHead className="w-24">Colab.</TableHead><TableHead>Participação</TableHead><TableHead className="text-right">Valor rateado</TableHead></TableRow></TableHeader>
              <TableBody>
                {centers.map((c, i) => {
                  const share = totalHeads ? c.colaboradores / totalHeads : 0;
                  return (
                    <TableRow key={c.codigo}>
                      <TableCell><div className="font-medium">{c.setor}</div><div className="text-xs text-muted-foreground">{c.codigo}</div></TableCell>
                      <TableCell><Input type="number" min={0} value={c.colaboradores} onChange={(e) => setHeads((h) => h.map((v, j) => (j === i ? Math.max(0, Number(e.target.value) || 0) : v)))} className="h-8" /></TableCell>
                      <TableCell><div className="flex items-center gap-2"><Progress value={share * 100} className="h-2" /><span className="w-12 text-xs">{pct(share)}</span></div></TableCell>
                      <TableCell className="text-right font-medium">{brl(vals[i] ?? 0)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter><TableRow><TableCell>Total</TableCell><TableCell>{totalHeads}</TableCell><TableCell /><TableCell className="text-right">{brl(vals.reduce((a, b) => a + b, 0))}</TableCell></TableRow></TableFooter>
            </Table>
          </CardContent>
        </Card>
        <Card className="shadow-soft xl:col-span-2">
          <CardHeader><CardTitle className="font-display">Custo por colaborador</CardTitle><CardDescription>Histórico Jan–Out/2026</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis fontSize={11} stroke="var(--muted-foreground)" domain={["auto", "auto"]} />
                <Tooltip formatter={(v: number) => brl(v)} />
                <Area dataKey="Custo/colaborador" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
