<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Frontend-only client for the external ResQBD Express API (default http://localhost:5000/api, overridable via header settings, stored in localStorage) — backend lives outside this project.
- Auth token + socket.io connection live in src/lib/auth.tsx; socket events invalidate all React Query caches — single source of real-time refresh.
- Leaflet map is lazy-loaded via src/components/ClientMap.tsx — Leaflet breaks SSR if imported statically.
- Reuse DashboardShell, EmergencyIcon, and the incident primitives in Bits.tsx across role surfaces so navigation and emergency states remain consistent.
- Public site content is shared through `src/lib/site-content.ts`: the homepage reads `/site-content`, media uploads use `/admin/site-content/media`, and publishing uses `PUT /admin/site-content`; bundled hero photos remain the fallback when the external service is unavailable.
