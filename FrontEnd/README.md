# CreditReady Frontend

React + Vite single-page app for CreditReady (see the [root README](../README.md)
for full project, setup, and deployment documentation).

## Develop

```bash
npm install
npm run dev        # http://localhost:5173 (proxies /api to http://localhost:5000)
```

No environment variables are needed in development. For separately-hosted
deployments, copy `.env.example` to `.env` (or `.env.production` for builds) and
set `VITE_API_URL` to the backend's URL.

## Build

```bash
npm run build      # outputs FrontEnd/dist
npm run preview    # preview the production build
npm run lint       # ESLint
```

## Structure

- `src/App.jsx` — app shell, sidebar/topbar, tab routing, demo sign-in
- `src/api.js` — API client (JWT in `localStorage`) and currency/formatting helpers
- `src/components/` — `LandingPage`, `AuthPage`, `OverviewTab`, `RecordsTab`,
  `AnalysisTab`, `VerificationTab`, `ProfileTab`, `SettingsTab`, `AdminPage`,
  `Charts`, `PasswordInput`
- `src/index.css` — all custom styles (no CSS framework)
