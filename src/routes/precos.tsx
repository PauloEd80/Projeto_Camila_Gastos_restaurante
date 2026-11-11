import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Line, LineChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Search, TrendingDown, TrendingUp, Minus, History, Link2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { CATEGORIES, brl, pct } from "@/lib/data";
import { buildProductHistory, normalizeName, type ProdutoHistorico, type PriceStatus } from "@/lib/precos";

export const Route = createFileRoute("/precos")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Auditoria de Preços · RefeitórioPro" },
      { name: "description", content: "Histórico de preço por produto e comparação com a média histórica." },
      { property: "og:title", content: "Auditoria de Preços · RefeitórioPro" },
      { property: "og:description", content: "Monitore a flutuação de preços dos insumos comprados via NF-e." },
    ],
  }),
  component: PrecosPage,
});

const STATUS_LABEL: Record<PriceStatus, string> = {
  acima: "Acima da média",
  media: "Na média",
  abaixo: "Abaixo da média",
};

function StatusBadge({ status }: { status: PriceStatus }) {
  if (status === "acima")
    return <Badge className="border-transparent bg-destructive/15 text-destructive hover:bg-destructive/15"><TrendingUp className="mr-1 size-3" />Acima da média</Badge>;
  if (status === "abaixo")
    return <Badge className="border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15"><TrendingDown className="mr-1 size-3" />Abaixo da média</Badge>;
  return <Badge className="border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15"><Minus className="mr-1 size-3" />Na média</Badge>;
}

function fmtVar(v: number) {
  const s = `${v > 0 ? "+" : ""}${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  return s;
}

function PrecosPage() {
  const { notas, aliases, setAlias, removeAlias } = useApp();
  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState<string>("todas");
  const [status, setStatus] = useState<string>("todos");
  const [sel, setSel] = useState<ProdutoHistorico | null>(null);
  const [aliasOpen, setAliasOpen] = useState(false);
  const [aliasDrafts, setAliasDrafts] = useState<Record<string, string>>({});

  const produtos = useMemo(() => buildProductHistory(notas, aliases), [notas, aliases]);

  const filtrados = useMemo(() => {
    const q = normalizeName(busca);
    return produtos.filter((p) => {
      if (q && !normalizeName(p.nome).includes(q)) return false;
      if (cat !== "todas" && p.categoria !== cat) return false;
      if (status !== "todos" && p.status !== status) return false;
      return true;
    });
  }, [produtos, busca, cat, status]);

  const counts = useMemo(
    () => ({
      acima: produtos.filter((p) => p.status === "acima").length,
      abaixo: produtos.filter((p) => p.status === "abaixo").length,
      media: produtos.filter((p) => p.status === "media").length,
    }),
    [produtos],
  );

  // Nomes brutos distintos para a tela de padronização
  const nomesBrutos = useMemo(() => {
    const set = new Map<string, string>();
    notas.forEach((n) => n.itens.forEach((i) => set.set(normalizeName(i.descricao), i.descricao.trim())));
    return Array.from(set.entries()).sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [notas]);

  return (
    <>
      <PageHeader title="Auditoria e Histórico de Preços" subtitle="Flutuação de preços dos produtos comprados via NF-e · comparação com a média histórica" />

      {produtos.length === 0 ? (
        <Card className="shadow-soft">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nenhum produto no histórico ainda. Importe XMLs de NF-e na tela <strong>Leitor de NF-e</strong> para alimentar a auditoria de preços.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="shadow-soft"><CardContent className="p-5"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Itens com aumento</p><p className="mt-2 font-display text-2xl font-bold text-destructive">{counts.acima}</p><p className="mt-1 text-xs text-muted-foreground">Variação acima de +3%</p></CardContent></Card>
            <Card className="shadow-soft"><CardContent className="p-5"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Itens estáveis</p><p className="mt-2 font-display text-2xl font-bold text-amber-600 dark:text-amber-400">{counts.media}</p><p className="mt-1 text-xs text-muted-foreground">Variação entre -3% e +3%</p></CardContent></Card>
            <Card className="shadow-soft"><CardContent className="p-5"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Itens em queda</p><p className="mt-2 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">{counts.abaixo}</p><p className="mt-1 text-xs text-muted-foreground">Variação abaixo de -3%</p></CardContent></Card>
          </div>

          <Card className="mt-6 shadow-soft">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="font-display">Monitoramento de itens</CardTitle>
                <CardDescription>{filtrados.length} de {produtos.length} produto(s)</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setAliasDrafts({}); setAliasOpen(true); }}>
                <Link2 className="mr-2 size-4" />Padronizar nomes
              </Button>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar produto (ex: Alcatra, Arroz, Óleo…)" className="pl-9" />
                </div>
                <Select value={cat} onValueChange={setCat}>
                  <SelectTrigger className="w-full md:w-56"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as categorias</SelectItem>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-full md:w-52"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os status</SelectItem>
                    <SelectItem value="acima">Itens com Aumento</SelectItem>
                    <SelectItem value="abaixo">Itens em Queda</SelectItem>
                    <SelectItem value="media">Itens Estáveis</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead><TableHead>Categoria</TableHead><TableHead>Último Fornecedor</TableHead>
                    <TableHead className="text-right">Último Preço</TableHead><TableHead className="text-right">Preço Médio</TableHead>
                    <TableHead className="text-right">Variação</TableHead><TableHead>Status</TableHead><TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtrados.map((p) => (
                    <TableRow key={p.key} className="cursor-pointer" onClick={() => setSel(p)}>
                      <TableCell className="font-medium">{p.nome}</TableCell>
                      <TableCell><Badge variant="secondary">{p.categoria}</Badge></TableCell>
                      <TableCell className="text-sm">{p.ultimoFornecedor}</TableCell>
                      <TableCell className="text-right">{brl(p.ultimoPreco)}<span className="text-xs text-muted-foreground">/{p.unidade}</span></TableCell>
                      <TableCell className="text-right">{brl(p.precoMedio)}</TableCell>
                      <TableCell className={`text-right font-medium ${p.variacao > 0.03 ? "text-destructive" : p.variacao < -0.03 ? "text-emerald-600 dark:text-emerald-400" : ""}`}>{fmtVar(p.variacao)}</TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSel(p); }}>
                          <History className="mr-1 size-4" />Ver Histórico
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtrados.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">Nenhum produto encontrado com os filtros atuais.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Detalhe do produto */}
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          {sel && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-display">{sel.nome} <StatusBadge status={sel.status} /></DialogTitle>
                <DialogDescription>
                  {sel.categoria} · {sel.compras.length} compra(s) · Média {brl(sel.precoMedio)}/{sel.unidade} · Menor preço {brl(sel.menorPreco)}
                </DialogDescription>
              </DialogHeader>

              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={sel.compras.map((c) => ({ data: c.data ? new Date(c.data).toLocaleDateString("pt-BR") : "—", preco: c.precoUnitario }))} margin={{ left: 8, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="data" fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v) => `R$${v}`} domain={["auto", "auto"]} />
                    <Tooltip formatter={(v: number) => [brl(v), "Preço unitário"]} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <ReferenceLine y={sel.precoMedio} stroke="var(--muted-foreground)" strokeDasharray="6 4" label={{ value: `Média ${brl(sel.precoMedio)}`, position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <Line type="monotone" dataKey="preco" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 4, fill: "var(--chart-1)" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {sel.maisBarato && sel.diferencaFornecedores !== null && (
                <Card className="border-primary/30 bg-accent/50">
                  <CardContent className="p-4 text-sm">
                    <p className="font-semibold">Comparativo entre fornecedores</p>
                    <p className="mt-1 text-muted-foreground">
                      <strong className="text-foreground">{sel.maisBarato.fornecedor}</strong> vendeu mais barato ({brl(sel.maisBarato.precoMedio)}/{sel.unidade}) —{" "}
                      {pct(sel.diferencaFornecedores)} abaixo do fornecedor mais caro.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sel.fornecedores.map((f) => (
                        <Badge key={f.fornecedor} variant="secondary">{f.fornecedor}: {brl(f.precoMedio)} ({f.compras}×)</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Emissão</TableHead><TableHead>NF-e</TableHead><TableHead>Fornecedor</TableHead>
                    <TableHead className="text-right">Qtd</TableHead><TableHead className="text-right">Preço unit.</TableHead><TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...sel.compras].reverse().map((c, k) => (
                    <TableRow key={k}>
                      <TableCell>{c.data ? new Date(c.data).toLocaleDateString("pt-BR") : "—"}</TableCell>
                      <TableCell>{c.nf}</TableCell>
                      <TableCell>{c.fornecedor}</TableCell>
                      <TableCell className="text-right">{c.quantidade.toLocaleString("pt-BR")} {c.unidade}</TableCell>
                      <TableCell className="text-right">{brl(c.precoUnitario)}</TableCell>
                      <TableCell className="text-right font-medium">{brl(c.valorTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Padronização de nomes */}
      <Dialog open={aliasOpen} onOpenChange={setAliasOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Vincular / Padronizar nomes</DialogTitle>
            <DialogDescription>
              Una variações de nome (ex: "ALCATRA RESF" e "ALCATRA BOVINA KG") em um único produto. Deixe em branco para manter o nome original.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {nomesBrutos.map(([norm, original]) => (
              <div key={norm} className="flex items-center gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{original}</p>
                  {aliases[norm] && <p className="text-xs text-muted-foreground">→ padronizado como <strong>{aliases[norm]}</strong></p>}
                </div>
                <Input
                  className="w-56"
                  placeholder="Nome padronizado…"
                  defaultValue={aliases[norm] ?? ""}
                  onChange={(e) => setAliasDrafts((d) => ({ ...d, [norm]: e.target.value }))}
                />
                {aliases[norm] && (
                  <Button variant="ghost" size="icon" aria-label="Remover vínculo" onClick={() => removeAlias(norm)}>
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {nomesBrutos.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Importe NF-e para ver os nomes dos produtos aqui.</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAliasOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => {
                Object.entries(aliasDrafts).forEach(([norm, padrao]) => setAlias(norm, normalizeName(padrao)));
                setAliasOpen(false);
              }}
            >
              Salvar vínculos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
