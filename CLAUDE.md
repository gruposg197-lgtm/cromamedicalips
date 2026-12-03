# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm run dev       # Vite dev server (default port 5173, falls back to 5174+ if taken)
npm run build     # production build -> dist/
npm run preview   # serve dist/ locally
npm run lint      # oxlint
```

There is no test suite. For any visual/behavioral change, verify by actually running the app (dev server or a production build) rather than relying on lint/build passing alone.

Local test backend (Node, for the Contacto/PQRSF forms and Portal during development only — not used in production):

```
cd backend
npm start   # node --env-file-if-exists=.env server.js, listens on :4310
```

## Architecture

This is the marketing site + patient portal for Croma Medical IPS (Colombian healthcare group). React 19 + Vite SPA using `react-router-dom` v7, plain CSS (no Tailwind/CSS-in-JS) split across `src/index.css` (base/reset/`.container`/`.page-hero`/`.page-section`) and `src/styles/site.css` (page-specific styles), plus a couple of per-component CSS files (`Navbar.css`, `Footer.css`, `DemoHeroCarousel.css`).

Routing and page shell live in `src/App.jsx`: `BrowserRouter` wraps `Navbar` + `<Routes>` + `Footer` + `WhatsAppButton`. **`BrowserRouter` uses `basename={import.meta.env.BASE_URL}`** — this is load-bearing for subpath deployments (see Deployment below); don't remove it.

Each page in `src/pages/*.jsx` calls `useMeta({ title, description })` (`src/lib/useMeta.js`) to set `document.title`, meta description/OG/Twitter tags and the canonical link per route — there's no SSR/`react-helmet`, it's a plain `useEffect` hook.

### Two backends — do not confuse them

- **`backend/`** — Node/Express "test" backend used only for local dev. Sends form emails through an Ethereal (fake) test account, not real email. Uses `node:sqlite` for the Portal's user DB. Never deployed to production.
- **`backend-php/`** — the real production backend, meant to be dropped as-is onto cPanel shared hosting (no build step, no Composer deps). `backend-php/README.md` has the full deployment walkthrough. Two independent pieces:
  - `mailer.php` + `api/contacto.php` + `api/pqrsf.php`: Contacto/PQRSF forms, sent via PHP's native `mail()`.
  - `portal/`: patient/company/admin portal API (login, admin user management, document listing). PHP router in `portal/index.php` dispatching on `REQUEST_URI`/method (no framework). Auth is a hand-rolled HMAC-SHA256 JWT (`portal/auth.php`), 8h expiry, no revocation. MySQL via PDO, schema in `portal/schema.sql`. `portal/config.php` (gitignored, copy from `config.sample.php`) holds DB creds, `JWT_SECRET`, and a one-time `SETUP_KEY` used by `portal/seed-admin.php` to create the first admin — **delete `seed-admin.php` (and any one-off migration script) from the server immediately after use**, and treat `SETUP_KEY`/the admin password as logged in plaintext in the host's access logs since `seed-admin.php` reads them from `$_GET`.
  - `portal/docs-provider.php` abstracts document listing behind `DOC_PROVIDER`: `'mock'` reads local files from `portal/mock-sgd/<cedula>/`, `'graph'` calls Microsoft Graph against a SharePoint document library (credentials + folder path also in `config.php`). Patient folders in SharePoint are matched by searching recursively for `CC {cedula} - {nombre}`-style folder names, not a fixed path.

The frontend picks which backend to talk to via `VITE_CONTACTO_ENDPOINT` / `VITE_PQRSF_ENDPOINT` / `VITE_PORTAL_API` env vars read in `src/lib/api.js`; with none set it defaults to the local Node test backend at `http://<hostname>:4310`.

### Deployment (cPanel, FTP-only — no SSH, no Node hosting)

Production is static files + plain PHP, uploaded by FTP straight into the cPanel account's home dir (which **is** the doc root — no `public_html/` segment under it). Deploying correctly requires three things to agree:

1. Build with `--base=/some/path/` matching where the build will live (root deploys use the default `/`).
2. Set `VITE_CONTACTO_ENDPOINT`, `VITE_PQRSF_ENDPOINT`, `VITE_PORTAL_API` to paths under that same base (e.g. `/api/contacto.php`, `/api/portal`) before building — they don't default to anything usable in production.
3. `public/.htaccess` is the SPA fallback (rewrite everything that isn't a real file/dir to `index.html`) **plus** `Options -Indexes`. It already carries a `# BEGIN cPanel-generated php ini directives` block at the top — that block is written by cPanel's MultiPHP INI Editor; preserve it verbatim if you ever regenerate this file, don't replace the whole thing.

Any hardcoded absolute path like `src="/aliados/x.png"` or `href="/documentos/x.pdf"` breaks under a non-root base — use `` `${import.meta.env.BASE_URL}aliados/x.png` `` instead (see `AliadosCarousel.jsx`, `Footer.jsx` for the pattern). Vite only rewrites asset URLs it processes itself (HTML `<link>`/`<script>`, imported modules); raw string literals in JSX are not touched.

`backend-php/mailer.php` and `backend-php/portal/bootstrap.php` set `Access-Control-Allow-Origin` to the real domain, not `*` — same-origin requests don't need it anyway since the PHP API is deployed under the same domain as the SPA.

`design-reference/` (gitignored) holds source documents (RUT, Cámara de Comercio, RUP, etc.); individual files get copied into `public/documentos/` only when they should actually be published on the site.
