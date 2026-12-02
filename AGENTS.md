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
- Character lists and site_content overrides load via a single same-origin sync XHR in public/thinh-gia.html's head to /api/public/site-data (which reads public.characters and public.site_content with the publishable client and no-store caching); empty season falls back to embedded data. Why: stays linked across remixes without hardcoding backend URLs or rewriting page scripts.
- Admin is /quan-tri under _authenticated; admin role lives in public.user_roles for the owner account, public signups are disabled in auth config, and /auth renders login only. Why: owner requested exclusive admin access with no self-signup.
- Family tree model and page-text overrides live in public.site_content (keys "tree", "texts"); the page head loader puts them on window.__TGC, the tree script uses it instead of its embedded model and the text script merges "texts" into its replacement dictionary. public/cay-goc.json is the original tree for first import. Why: reuses the page's own renderer and edit hooks (__tgEdit/__tgCollect).
- Member photos go in private bucket anh-thanh-vien and are stored on tree nodes as 10-year signed URLs. Why: workspace blocks public buckets.
- Email signups auto-confirm. Why: owner asked for no email verification.
- Gallery images in the season tabs (#m1gal, #m1vt, #m2gal) come from site_content key "gallery" ({galleryId: [{src,path?,name,sub,alt,rows?}]}), rendered by window.__tgGal called right after each gallery div so the page's zoom handlers bind to the new figures; originals are extracted to public/anh-goc/ and listed in public/thu-vien-goc.json for first import. Why: lets admins add/replace/remove images without touching the embedded base64.
- Season exam/finance/trade tables and exam achievements live in site_content key "extra" ({season: {K, DW, TX, KT, A:[{oc,ach}], dn, tn}}); the page's season scripts override their embedded tables from window.__TGC.extra, and admin falls back to public/mua-goc.json until first save. The member form edits a person's rows in those tables via src/lib/extras.ts (matched by OC name, then position). Why: one source for both the per-table and per-person editors, no import step.
- Backup export (admin "Sao lưu") is built in the browser: src/lib/export.ts shapes the sheets, BackupPanel prepares the Excel (write-excel-file) and JSON blobs before the click. Why: admin reads go through RLS in the browser, and prebuilt blobs download reliably on phones.
- Deleting a character in admin also runs dropPerson (src/lib/tree.ts) on the saved tree: removes them as a partner or as a childless node, keeps a node that has descendants, and skips the tree when the same OC name still exists in the other season. Why: owner wants list deletes mirrored in the tree without losing whole branches.
- Tree nodes carry optional own `pos` (title on the card) and `info` (post); the page uses them only when no character row with the same OC name supplies a profile. Why: people who exist only in the tree still show a title like everyone else, without duplicating the character list.
