import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Upload, FileText, Trash2, AlertCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { parseNFe, formatCnpj, type NFe } from "@/lib/nfe";
import { CATEGORIES, brl, mergeNotes, accountingMonth } from "@/lib/data";
import { Input } from "@/components/ui/input";
import { CHART_COLORS } from "./index";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AllocationTable } from "@/components/AllocationTable";
import { invoiceMonth, MONTHS } from "@/lib/data";

export const Route = createFileRoute("/nfe")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Leitor de NF-e · RefeitórioPro" },
      { name: "description", content: "Importe XMLs de NF-e e analise produtos por categoria." },
      { property: "og:title", content: "Leitor de NF-e · RefeitórioPro" },
      { property: "og:description", content: "Leitura de XML de NF-e no navegador e controle por tipo de produto." },
    ],
  }),
  component: NfePage,
});

function NfePage() {
  const { notas: imported, addNotas, removeNota, clearNotas, workforce, month } = useApp();
  const [search, setSearch] = useState("");
  const notas = useMemo(() => mergeNotes(imported).filter((n) => accountingMonth(n) === month), [imported, month]);
  const visible = notas.filter((n) => `${n.numero} ${n.emitente}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")));
  const [drag, setDrag] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function handle(files: FileList | null) {
    if (!files) return;
    const ok: NFe[] = [];
    const errs: string[] = [];
    for (const f of Array.from(files)) {
      if (!f.name.toLowerCase().endsWith(".xml")) { errs.push(`${f.name}: não é .xml`); continue; }
      try { ok.push(parseNFe(await f.text(), f.name)); } catch (e) { errs.push(`${f.name}: ${(e as Error).message}`); }
    }
    addNotas(ok);
    setErrors(errs);
  }

  const byCat = useMemo(() => {
    const acc = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<string, number>;
    notas.forEach((n) => n.itens.forEach((i) => (acc[i.categoria] = (acc[i.categoria] ?? 0) + i.valorTotal)));
    return CATEGORIES.map((c) => ({ categoria: c, valor: Math.round((acc[c] ?? 0) * 100) / 100 }));
  }, [notas]);
  const total = notas.reduce((s, n) => s + n.valorTotal, 0);
  const selected = visible.find((n) => n.id === sel) ?? visible[0];
  const fiscalMonth = selected ? invoiceMonth(selected.dataEmissao) : null;
  const quadro = fiscalMonth === null ? null : workforce(fiscalMonth);

  return (
    <>
      <PageHeader title="Leitor e Análise de NF-e" subtitle={`Notas da planilha e XMLs · ${MONTHS[month]}/2026`} />
      {imported.length > 0 && (
        <p className="mb-4 text-sm text-muted-foreground">
          As notas importadas alimentam automaticamente a{" "}
          <Link to="/precos" className="font-medium text-primary underline-offset-4 hover:underline">Auditoria de Preços</Link>, que recalcula as médias dos produtos a cada upload.
        </p>
      )}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${drag ? "border-primary bg-accent" : "border-border bg-card hover:bg-muted"}`}
      >
        <Upload className="mx-auto size-10 text-primary" />
        <p className="mt-3 font-display font-semibold">Arraste os arquivos XML aqui</p>
        <p className="text-sm text-muted-foreground">ou clique para selecionar · múltiplos arquivos aceitos</p>
        <input ref={input} type="file" accept=".xml,text/xml" multiple hidden onChange={(e) => { handle(e.target.files); e.target.value = ""; }} />
      </div>
      {errors.length > 0 && (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {errors.map((e) => <div key={e} className="flex items-center gap-2"><AlertCircle className="size-4" />{e}</div>)}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="shadow-soft xl:col-span-3">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-display">Notas do mês</CardTitle>
              <CardDescription>{notas.length} nota(s) · {brl(total)}</CardDescription>
            </div>
            {imported.length > 0 && <Button variant="outline" size="sm" onClick={clearNotas}>Limpar XMLs</Button>}
          </CardHeader>
          <CardContent>
            <Input aria-label="Buscar nota ou fornecedor" placeholder="Buscar nota ou fornecedor" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-4" />
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma nota encontrada neste mês.</p>
            ) : (
              <div className="max-h-96 overflow-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Nº</TableHead><TableHead>Emissão</TableHead><TableHead>Emitente</TableHead><TableHead className="text-right">Valor</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {visible.map((n) => (
                    <TableRow key={n.id} onClick={() => setSel(n.id)} className={`cursor-pointer ${selected?.id === n.id ? "bg-accent" : ""}`}>
                      <TableCell className="font-medium">{n.numero}{Boolean(n.avisos?.length) && <AlertCircle aria-label="Registro com inconsistência" className="mt-1 size-4 text-destructive" />}</TableCell>
                      <TableCell>{n.dataEmissao ? n.dataEmissao.slice(0, 10).split("-").reverse().join("/") : "Inconsistente"}</TableCell>
                      <TableCell><div>{n.emitente}</div><div className="text-xs text-muted-foreground">{n.cnpj ? formatCnpj(n.cnpj) : "CNPJ não informado"} · {n.origem === "planilha" ? "Planilha" : "XML"}</div></TableCell>
                      <TableCell className="text-right">{brl(n.valorTotal)}</TableCell>
                      <TableCell>{n.origem !== "planilha" && <Button variant="ghost" size="icon" aria-label="Remover" onClick={(e) => { e.stopPropagation(); removeNota(n.id); }}><Trash2 className="size-4" /></Button>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="shadow-soft xl:col-span-2">
          <CardHeader><CardTitle className="font-display">Por tipo de produto</CardTitle><CardDescription>Itens disponíveis nos XMLs do mês</CardDescription></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <BarChart data={byCat} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis type="category" dataKey="categoria" fontSize={11} width={110} stroke="var(--muted-foreground)" />
                <Tooltip formatter={(v: number) => brl(v)} />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]}>{byCat.map((_, i) => <Cell key={i} fill={CHART_COLORS[i]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {selected && (
        <Card className="mt-6 shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display"><FileText className="size-5 text-primary" />Itens da NF {selected.numero}</CardTitle>
            <CardDescription>{selected.emitente} · {selected.arquivo}</CardDescription>
          </CardHeader>
          <CardContent>
            {selected.origem === "planilha" && <p className="mb-4 text-sm text-muted-foreground">Lançamento: {MONTHS[selected.mesLancamento ?? month]}/2026 · Competência: {selected.competencia?.slice(0, 10) || "—"} · Vencimento: {selected.vencimento?.slice(0, 10) || "—"}</p>}
            {selected.avisos?.map((a) => <p key={a} role="status" className="mb-2 text-sm text-destructive">{a}{a.startsWith("Data") ? `: ${selected.emissaoOriginal}` : ""}</p>)}
            <Tabs defaultValue="itens" key={selected.id}>
              <TabsList className="mb-4"><TabsTrigger value="itens">Itens</TabsTrigger><TabsTrigger value="rateio">Rateio por centro de custo</TabsTrigger></TabsList>
              <TabsContent value="itens">
            {selected.itens.length === 0 && <p className="mb-4 text-sm text-muted-foreground">Produtos não informados na planilha.</p>}
            <Table>
              <TableHeader><TableRow><TableHead>Descrição</TableHead><TableHead>NCM</TableHead><TableHead>Categoria</TableHead><TableHead className="text-right">Qtd</TableHead><TableHead className="text-right">Vl. unit.</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
              <TableBody>
                {selected.itens.map((i, k) => (
                  <TableRow key={k}>
                    <TableCell>{i.descricao}</TableCell>
                    <TableCell className="text-muted-foreground">{i.ncm}</TableCell>
                    <TableCell><Badge variant="secondary">{i.categoria}</Badge></TableCell>
                    <TableCell className="text-right">{i.quantidade.toLocaleString("pt-BR")} {i.unidade}</TableCell>
                    <TableCell className="text-right">{brl(i.valorUnitario)}</TableCell>
                    <TableCell className="text-right font-medium">{brl(i.valorTotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
              </TabsContent>
              <TabsContent value="rateio">
                {quadro && fiscalMonth !== null ? <>
                  <p className="mb-4 text-sm text-muted-foreground">NF {selected.numero} · {MONTHS[fiscalMonth]}/2026 · {brl(selected.valorTotal)} · {quadro.heads.reduce((sum, n) => sum + n, 0)} colaboradores</p>
                  {!quadro.heads.some((n) => n > 0) && <p role="status" className="mb-4 text-sm text-destructive">Rateio indisponível: quadro de pessoal não informado ou sem colaboradores no mês de emissão.</p>}
                  <AllocationTable total={selected.valorTotal} heads={quadro.heads} />
                </> : <p className="text-sm text-muted-foreground">Rateio indisponível: a nota precisa de uma data de emissão de 2026.</p>}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </>
  );
}
