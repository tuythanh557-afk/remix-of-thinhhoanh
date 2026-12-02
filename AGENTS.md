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

## Thịnh Gia site
- The public site is the uploaded static page public/thinh-gia.html shown in an iframe from /; edit that file, not React, for site content. Why: preserves the user's original design.
- Character lists come from public.characters (season 1/2, jsonb data) via a sync XHR loader in the page head; empty season falls back to embedded data. Why: lets admins edit without rewriting the page's scripts.
- Admin is /quan-tri under _authenticated; role in user_roles, first signup auto-admin via trigger. Why: no seeded admin email.
- Family tree model and page-text overrides live in public.site_content (keys "tree", "texts"); the page head loader puts them on window.__TGC, the tree script uses it instead of its embedded model and the text script merges "texts" into its replacement dictionary. public/cay-goc.json is the original tree for first import. Why: reuses the page's own renderer and edit hooks (__tgEdit/__tgCollect).
- Member photos go in private bucket anh-thanh-vien and are stored on tree nodes as 10-year signed URLs. Why: workspace blocks public buckets.
- Email signups auto-confirm. Why: owner asked for no email verification.
