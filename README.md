# CreditReady — SME Financial Health & Credit Readiness

A full-stack web app (React + Node.js/Express + MongoDB) that helps Ghanaian SMEs
organize financial records, verify their business with documents, and generate a
lender-ready credit profile with a transparent 0–100 **CreditReady Score**.

Instead of lenders guessing from paperwork, CreditReady turns a business's own
records — revenue, expenses, cash balance, debts, and supporting documents — into
clear financial-health analytics and a single readiness score with a plain-language
tier, so owners can see exactly what to improve before applying for a loan.

## Features

**For business owners (SMEs)**

- Landing page with one-click **View Demo** sign-in (no account needed to explore)
- Dashboard overview: KPI cards (revenue, expenses, net income, cash balance,
  runway), monthly cash-flow trend chart, and a smart-insight summary
- Financial records: add/edit/delete income & expense records by category and
  source — including optional file attachments on Bank Statement, Invoice, and
  Tax Return entries
- Analytics: margin, cash-flow stability, debt-service coverage (DSCR), loan-size
  vs. revenue fit, and the five CreditReady Score pillars (see below)
- Business Verification: business details (registration number, Ghana Card, phones,
  address) plus uploads of the 3 required supporting documents — Business
  Registration Certificate, 6-Month Bank Statement, Tax Return — with
  thumbnails, status badges, replace/remove
- Print-ready lender profile (PDF via browser print) summarizing the business,
  score, pillars, and key ratios
- Settings: account details, password change (with show/hide visibility toggles),
  currency (GHS by default) and loan preferences, collapsible sidebar preference

**For administrators**

- Review queue of all registered businesses with owner info, record/document
  counts, and each business's credit score/tier
- Approve / reject / return-to-pending verification reviews, with notes
- Per-document review: view uploaded certificate/statement/tax-return images and
  mark each **Verified** or **Rejected**
- Delete a business account entirely (removes user, profile, records, documents)

## The CreditReady Score (0–100)

Computed server-side in `Backend/src/analytics.js` from the business profile and
its financial records:

| Pillar | Max points | What it measures |
|---|---|---|
| Profitability & Margin | 25 | Net operating income ÷ revenue |
| Cash Flow Stability | 20 | Month-to-month net cash-flow consistency |
| Debt Service Coverage | 20 | DSCR = (NOI + debt service) ÷ debt service |
| Record Completeness | 20 | How completely the business actually keeps records |
| Document Verification | 15 | Verified business details + supporting documents |

Tiers: **≥ 80 Lender-Ready** · **≥ 60 Near-Ready** · otherwise **Building
Readiness**. A business with no financial records scores 0 on the first three
pillars — the score rewards real record-keeping, not just paperwork. Other ratios
shown in Analytics include cash runway (cash ÷ average monthly expenses) and
target-loan-to-annual-revenue fit.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, custom CSS (no UI framework), `lucide-react` icons |
| Backend | Express 5, Node.js |
| Database | MongoDB via Mongoose 9 (Atlas in production) |
| Auth | JWT bearer tokens (`jsonwebtoken`), bcryptjs password hashing |
| Tooling | ESLint (frontend), dotenv, CORS |

## Project structure

```
CreditReady/
├── FrontEnd/   React + Vite single-page app
│   └── src/
│       ├── App.jsx            app shell, sidebar/topbar, routing between tabs
│       ├── api.js             API client + formatting helpers (currency defaults to GHS)
│       └── components/        LandingPage, AuthPage, OverviewTab, RecordsTab,
│                              AnalysisTab, VerificationTab, ProfileTab,
│                              SettingsTab, AdminPage, Charts, PasswordInput
├── Backend/    Express API + MongoDB (Mongoose)
│   ├── index.js               app entry; in production also serves FrontEnd/dist
│   └── src/
│       ├── analytics.js       financial health + CreditReady Score computation
│       ├── routes/            authRoutes, apiRoutes (SME), adminRoutes
│       ├── models/            User, BusinessProfile, FinancialRecord, Document
│       ├── middleware/auth.js JWT auth + admin guard
│       └── config/db.js       Mongo connection, admin/demo seeding on boot
└── README.md
```

## Local development

Prerequisites: Node.js 18+ and MongoDB (local instance or a free Atlas cluster).

**Backend** (terminal 1):

```bash
cd Backend
cp .env.example .env   # then fill in values (MongoDB URI, JWT_SECRET, ...)
npm install
npm start              # http://localhost:5000
```

**Frontend** (terminal 2):

```bash
cd FrontEnd
npm install
npm run dev            # http://localhost:5173  (proxies /api to :5000)
```

Open http://localhost:5173. In development the frontend calls relative `/api`
paths through the Vite proxy, so no frontend env vars are needed locally.

### Accounts

| Account | Email | Password | Notes |
|---|---|---|---|
| Demo SME | `demo@creditready.io` | `DemoPass123!` | Created on boot only when `ENABLE_DEMO_SEED=true`; seeded with the demo business *Kofi & Sons Artisanal Roastery Ltd.* and sample records (Sep–Nov 2026). Also reachable via the landing page's **View Demo** button |
| Admin | `admin@creditready.io` (dev default) | `AdminPass123!` (dev default) | Created on first boot from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. In production a real `ADMIN_PASSWORD` is **required** — the server refuses to boot with the default |

New self-registered accounts start clean: GHS currency, cash balance and target
loan default to 0, and the dashboard shows a setup banner prompting the owner to
configure Settings before records are added.

### Key environment variables

Backend (`Backend/.env`, see `.env.example` for the full list): `PORT` (5000),
`NODE_ENV`, `MONGODB_URI`, `JWT_SECRET` (required in production), `JWT_EXPIRES_IN`
(`7d`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ENABLE_DEMO_SEED`, `DEMO_PASSWORD`,
`CORS_ORIGIN` (comma-separated allowed frontend origins; empty = allow all, dev only).

Frontend (`FrontEnd/.env`): `VITE_API_URL` — only needed when the frontend is
hosted separately from the backend; leave empty when the backend serves the
built frontend so API calls use relative `/api` paths.

## API overview

All endpoints are JSON under `/api`. SME/admin endpoints require an
`Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check → `{ "status": "ok", ... }` |
| POST | `/api/auth/register` · `/login` · `/logout` | Registration, sign-in, sign-out |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/account` · `/password` | Update name/email · change password |
| GET | `/api/dashboard` | Aggregated dashboard data (profile, records, analytics) |
| GET · PUT | `/api/profile` | Read / update business profile (registration number is locked to verification) |
| POST | `/api/verification/submit` | Submit business verification details |
| POST · DELETE | `/api/verification/documents[/:id]` | Upload (image/PDF, ≤5 MB) / remove a supporting document |
| GET · POST | `/api/records` | List / create financial records |
| GET · PUT · DELETE | `/api/records/:id` | Read / update / delete one record |
| GET | `/api/profile-report` | Data behind the printable lender profile |
| GET | `/api/admin/businesses` | Admin: all businesses with score stats |
| PUT | `/api/admin/businesses/:profileId/review` | Admin: approve/reject verification |
| DELETE | `/api/admin/businesses/:profileId` | Admin: delete a business account and all its data |
| GET | `/api/admin/businesses/:profileId/documents` | Admin: a business's uploaded documents |
| PUT | `/api/admin/documents/:docId/review` | Admin: verify/reject a single document |

## Production deployment (single service — recommended)

The backend serves the built frontend, so you can deploy **one service**
(Render, Railway, Fly.io, a VPS, …) with a MongoDB database (Atlas recommended).

1. **Database**: create a MongoDB Atlas cluster and copy its connection string.
2. **Environment variables** on the host:
   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `PORT` | provided by host (defaults to 5000) |
   | `MONGODB_URI` | your Atlas connection string |
   | `JWT_SECRET` | long random string (≥32 chars) — **required, server refuses to boot without it** |
   | `JWT_EXPIRES_IN` | `7d` |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | admin login, created on first boot — **password required in production** |
   | `ENABLE_DEMO_SEED` | `false` (default). Set `true` only for demos/presentations |
   | `CORS_ORIGIN` | not needed for single-service (same origin). Set only if frontend is hosted separately |
3. **Build & start** (example Render settings):
   - Root Directory: `Backend`
   - Build command: `cd ../FrontEnd && npm install && npm run build && cd ../Backend && npm install`
   - Start command: `npm start`

   Or manually:
   ```bash
   cd FrontEnd && npm install && npm run build
   cd ../Backend && npm install
   NODE_ENV=production npm start
   ```
   Health check: `GET /api/health` → `{ "status": "ok" }`.

### Separate frontend hosting (alternative)

Build the frontend with `VITE_API_URL=https://your-backend-domain` in `FrontEnd/.env`
(also supported via `FrontEnd/.env.production`), host `FrontEnd/dist` anywhere
static (Netlify/Vercel/…), and set `CORS_ORIGIN` on the backend to the frontend's URL.

## Security notes

- `.env` files and `node_modules/` are git-ignored — never commit secrets.
- Passwords are hashed with bcrypt; auth uses JWT bearer tokens.
- Production refuses to boot with the development JWT secret or a default admin password.
- `/api/auth/*` is rate-limited (100 requests / 15 min / IP).
- Security headers (nosniff, frame denial, HSTS in production) are set on all responses.
- **Demo account warning**: if `ENABLE_DEMO_SEED=true`, anyone can sign in as
  `demo@creditready.io` (default password `DemoPass123!`, overridable via
  `DEMO_PASSWORD`). Keep it off — or set a throwaway password — on public deployments.

## Scripts

| Folder | Command | Purpose |
|---|---|---|
| `FrontEnd` | `npm run dev` | Vite dev server |
| `FrontEnd` | `npm run build` | Production build to `FrontEnd/dist` |
| `FrontEnd` | `npm run preview` | Preview the production build locally |
| `FrontEnd` | `npm run lint` | ESLint |
| `Backend` | `npm start` | Start API server (`node index.js`) |
