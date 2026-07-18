# NDPR/NDPA Compliance Scanner

Automated technical compliance screening tool for Nigerian web portals, checking
surface-level indicators against NDPA 2023 / NDPR 2019 principles.

## Project structure

```
backend/
  src/
    checks/    one file per check category (see checks/README.md)
    routes/    Express route handlers (see routes/README.md)
    utils/     fetch, TLS inspection, scoring logic (see utils/README.md)
    server.js  entry point
  tests/       mock HTML fixtures + test scripts
frontend/
  public/      index.html
  src/         JS/React files
```

## Getting started (backend)

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Then visit http://localhost:4000/health — you should see `{"status":"ok",...}`.
That confirms the server runs before you write a single check.

## Build order

1. **Phase 1 — Core scanner engine**: write check functions in `src/checks/`,
   test them against mock HTML in `tests/`, no server involved yet.
2. **Phase 2 — API**: wire the engine into `POST /scan` in `src/routes/`.
3. **Phase 3 — Frontend**: build the form + report UI in `frontend/`.
4. **Phase 4 — Polish**: PDF export, scan history, batch comparison across
   university portals for your report's results section.

## Requirements

- Node.js v18+
- npm
