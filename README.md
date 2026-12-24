# Nfe Cost Compass

Crie um aplicativo web completo e profissional de Gestão Financeira e Controle de Restaurante Corporativo. O sistema deve processar notas fiscais eletrônicas (arquivos XML de NF-e), analisar despesas por fornecedor e por categoria de produto, e manter o controle de rateio por centro de custo com base no histórico de 2026.

### 1. Design & UI

- Estilo: Dashboard corporativo moderno, clean e intuitivo (estilo SaaS B2B), utilizando Tailwind CSS, componentes do shadcn/ui, ícones da biblioteca lucide-react e gráficos interativos com Recharts.

- Navegação: Barra lateral fixa (Sidebar) contendo logotipo, indicador de mês ativo e links para:

  1. Dashboard Geral

  2. Leitor e Análise de NF-e (XML)

  3. Despesas por Fornecedor

  4. Centros de Custo & Rateio por Setor

---

### 2. Estrutura e Funcionalidades das Telas

#### Tela 1: Dashboard Geral (Visão Executiva)

- Filtro superior global por mês (Jan/2026 a Dez/2026).

- 4 Cards de KPI no topo:

  * Custo Total do Mês (R$)

  * Gasto com Netfoods (R$ e % do total)

  * Gasto com Mantimentos (R$ e % do total)

  * Custo por Colaborador/Dia (R$) com indicador de total de colaboradores e dias úteis trabalhados.

- Gráfico de barras comparando a evolução mês a mês de Netfoods vs Mantimentos (com valores acumulados de Jan a Out/2026).

- Gráfico de pizza/rosca exibindo a distribuição percentual de gastos por categoria de insumo (ex.: Carnes/Proteínas, Hortifrúti, Mercearia, Laticínios, Descartáveis/Embalagens).

#### Tela 2: Leitor de NF-e e Controle por Tipo de Produto

- Área de upload de arquivos (Drag & Drop) que aceite múltiplos arquivos `.xml` de NF-e.

- Parser de XML no navegador (utilizando DOMParser nativo) para ler a estrutura da NF-e brasileira (`<infNFe>`):

  * Extrair cabeçalho: Número da NF (`<nNF>`), Data de emissão (`<dhEmi>`), Razão Social do Emitente (`<xNome>`), CNPJ (`<CNPJ>`) e Valor Total da NF (`<vNF>`).

  * Extrair lista de produtos (`<det>`): Descrição (`<xProd>`), Quant

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nfe-cost-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c862b7ad-edc3-45d5-9e69-e142e267a829).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
