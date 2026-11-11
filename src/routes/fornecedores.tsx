import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { HISTORY, MONTHS, SUPPLIERS, brl, pct } from "@/lib/data";
import { formatCnpj } from "@/lib/nfe";

export const Route = createFileRoute("/fornecedores")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Despesas por Fornecedor · RefeitórioPro" },
      { name: "description", content: "Ranking de gastos por fornecedor do restaurante corporativo." },
      { property: "og:title", content: "Despesas por Fornecedor · RefeitórioPro" },
      { property: "og:description", content: "Gastos do mês e acumulado 2026 por fornecedor." },
    ],
  }),
  component: Fornecedores,
});

function Fornecedores() {
  const { month, notas } = useApp();
  const m = HISTORY[month]!;
  const rows = useMemo(() => {
    const acc = HISTORY.slice(0, 10);
    const list = SUPPLIERS.map((s) => {
      const of = (h: (typeof HISTORY)[number]) => (s.tipo === "Netfoods" ? h.netfoods : h.mantimentos) * s.share;
      return { nome: s.nome as string, cnpj: s.cnpj as string, tipo: s.tipo as string, mes: Math.round(of(m) * 100) / 100, ano: Math.round(acc.reduce((t, h) => t + of(h), 0) * 100) / 100, notas: 0 };
    });
    // Notas importadas do mês ativo
    notas.filter((n) => new Date(n.dataEmissao).getMonth() === month).forEach((n) => {
      const cnpj = formatCnpj(n.cnpj);
      const r = list.find((x) => x.cnpj === cnpj);
      if (r) { r.mes += n.valorTotal; r.ano += n.valorTotal; r.notas++; }
      else list.push({ nome: n.emitente, cnpj, tipo: "NF-e importada", mes: n.valorTotal, ano: n.valorTotal, notas: 1 });
    });
    return list.sort((a, b) => b.mes - a.mes);
  }, [m, month, notas]);
  const total = rows.reduce((s, r) => s + r.mes, 0);

  return (
    <>
      <PageHeader title="Despesas por Fornecedor" subtitle={`Gastos de ${MONTHS[month]}/2026 e acumulado Jan–Out`} />
      <Card className="shadow-soft">
        <CardHeader><CardTitle className="font-display">Ranking do mês</CardTitle><CardDescription>Total: {brl(total)}</CardDescription></CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer>
            <BarChart data={rows.map((r) => ({ nome: r.nome.split(" ").slice(0, 2).join(" "), valor: r.mes }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="nome" fontSize={11} stroke="var(--muted-foreground)" />
              <YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v: number) => brl(v)} />
              <Bar dataKey="valor" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="mt-6 shadow-soft">
        <CardContent className="pt-6">
          <Table>
            <TableHeader><TableRow><TableHead>Fornecedor</TableHead><TableHead>Tipo</TableHead><TableHead className="text-right">Mês</TableHead><TableHead className="text-right">% mês</TableHead><TableHead className="text-right">Acumulado 2026</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.cnpj}>
                  <TableCell><div className="font-medium">{r.nome}</div><div className="text-xs text-muted-foreground">{r.cnpj}{r.notas ? ` · ${r.notas} NF-e importada(s)` : ""}</div></TableCell>
                  <TableCell><Badge variant={r.tipo === "Netfoods" ? "default" : "secondary"}>{r.tipo}</Badge></TableCell>
                  <TableCell className="text-right">{brl(r.mes)}</TableCell>
                  <TableCell className="text-right">{pct(total ? r.mes / total : 0)}</TableCell>
                  <TableCell className="text-right font-medium">{brl(r.ano)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
