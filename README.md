# Counsellore

Website for Counsellore: book paid consultation calls with verified CAs, Company Secretaries and Lawyers. Built with React, TypeScript and Vite.

There is no server yet: data is kept in the visitor's browser, and sign-in codes and payments are simulated. See [DEVELOPER-GUIDE.md](DEVELOPER-GUIDE.md) for what going live needs.

## Run locally

Needs Node 22 or later.

```
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run build` | Type-checks, builds, and writes one HTML file per page into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Structure

```
index.html           page shell
public/assets/       logos and guide covers, served as they are
scripts/             prerender step of the build
src/
  main.tsx           starts the app in the browser
  entry-server.tsx   renders pages to HTML at build time
  app/               routes, root layout, error page
  pages/             one folder per area: home, experts, services, insights, auth, account, pro, admin ...
  components/        shared parts: layout, ui, forms, booking, experts, insights, motion
  content/           text of the guides and legal pages (Markdown)
  data/              built-in experts, services, guides, professions, tax deadlines
  services/          every read and write of data: replace these with API calls
  providers/         booking window, dialogs, toasts
  hooks/  lib/       shared hooks and helpers
  config/            page titles, descriptions, links
  styles/            shared styles, and one file per page in styles/pages
  types/             shared types
```

Import from `src` with `@/`, for example `@/components/ui/Dialog`.

`website/` is the earlier plain HTML version, kept for comparison (`npm run legacy:dev`). The app does not use it, or `tools/`.

## Deploy on Vercel

Import this repo at vercel.com/new and keep the defaults: `vercel.json` builds the app and serves `dist`. Each push to `main` redeploys.
