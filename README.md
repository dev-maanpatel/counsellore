# Counsellore

Website and API (Node.js, MongoDB) for Counsellore: book paid consultation calls with verified CAs, Company Secretaries and Lawyers.

- `website/`: the site (plain HTML/CSS/JS, no framework, no build step).
- `server/`, `api/`: the API. **Start with `BACKEND.md`** for setup and going live.
- `tools/`: Node scripts for local preview and link checking; `tools/content/` holds the original source text.
- `DEVELOPER-GUIDE.md`: developer handoff notes.

## Run locally

```
npm install
npm run dev     # http://localhost:5173
npm run check   # every local link resolves
npm test        # API tests on a temporary database
```

## Deploy on Vercel

Set the environment variables listed in `BACKEND.md`, then import this repo at vercel.com/new and keep the defaults. Each push to `main` redeploys.
