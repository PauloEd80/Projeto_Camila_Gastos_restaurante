<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Keep uploaded workbook records in source-controlled extracted JSON and one browser-local ledger in the shared store; derive every financial view from that ledger, including manual notes and XML enrichments. Why: additions, edits and deletions must recalculate every screen without duplicating the supplied history.
- Resolve monthly workforce through the shared store for summaries and invoice allocation, retaining browser-local overrides by month; never infer missing historical staffing. Why: edits must stay consistent across screens without inventing company data.
- Use one shared allocation table and fiscal emission dates for invoice allocation; close currency rounding through allocate. Why: monthly and invoice views must apply the same accounting rule independent of the active filter.
- Use workbook tab months for historical spending, retain original emission/competence/due dates, and enrich matching supplier-and-number rows with XML items without adding their amounts again. Why: spending must reconcile with the workbook even when fiscal dates differ or source rows repeat.
- Keep product purchases in the shared browser store, separate from invoice spending, and group history by Macro plus unit; replacement affects only the product base. Why: product detail must not double-count the supplied financial ledger or combine incompatible quantities.
