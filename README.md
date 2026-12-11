# CreditReady — SME Financial Health & Credit Readiness

A full-stack web app (React + Node.js/Express + MongoDB) that helps African SMEs
organize financial records, verify their business, and generate a lender-ready
credit profile with a transparent 0–100 CreditReady Score.

## Project structure

```
CreditReady/
├── FrontEnd/   React + Vite single-page app
├── Backend/    Express API + MongoDB (Mongoose)
└── Backend/index.js  also serves the built frontend in production
```

## Local development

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

Open http://localhost:5173. The landing page's **View Demo** button signs you into
`demo@creditready.io` — set `ENABLE_DEMO_SEED=true` in `Backend/.env` (and
optionally `DEMO_PASSWORD`) to have that account created with sample data on boot.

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
3. **Build & start**:
   ```bash
   cd FrontEnd && npm install && npm run build
   cd ../Backend && npm install
   NODE_ENV=production npm start
   ```
   Health check: `GET /api/health` → `{ "status": "ok" }`.

### Separate frontend hosting (alternative)
Build the frontend with `VITE_API_URL=https://your-backend-domain` in `FrontEnd/.env`,
host `FrontEnd/dist` anywhere static (Netlify/Vercel/…), and set `CORS_ORIGIN` on the
backend to the frontend's URL.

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
| `FrontEnd` | `npm run lint` | ESLint |
| `Backend` | `npm start` | Start API server (`node index.js`) |
