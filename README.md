# Counsellore

Static website for Counsellore: book paid consultation calls with verified CAs, Company Secretaries and Lawyers.

- `website/`: the site (plain HTML/CSS/JS, no framework, no build step).
- `tools/`: Node scripts for local preview and link checking; `tools/content/` holds the original source text.
- `DEVELOPER-GUIDE.md`: developer handoff notes.

## Run locally

```
npm run dev     # http://localhost:5173
npm run check   # every local link resolves
```

## Deploy on Vercel

Import this repo at vercel.com/new and keep the defaults: `vercel.json` serves the `website` folder. Each push to `main` redeploys.
