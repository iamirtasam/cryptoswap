<div align="center">

<!-- Logo / Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=22c55e&height=180&section=header&text=CryptoSwap&fontSize=56&fontColor=ffffff&fontAlignY=35&desc=Automated%20BSC%20Token%20Exchange%20Engine&descSize=18&descAlignY=58&animation=fadeIn" width="100%" />

<!-- Live badges -->
<p>
  <img src="https://img.shields.io/badge/build-passing-22c55e?style=for-the-badge&logo=github-actions&logoColor=white" alt="Build" />
  <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/license-MIT-f59e0b?style=for-the-badge" alt="License" />
</p>

<p>
  <strong>Send USDT · Receive tokens · Fully automated on Binance Smart Chain</strong>
</p>

<p>
  <a href="#-overview">Overview</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-tech-stack">Tech Stack</a> ·
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-environment-variables">Environment Variables</a> ·
  <a href="#-api-reference">API Reference</a> ·
  <a href="#-deployment">Deployment</a>
</p>

</div>

---

## Overview

CryptoSwap is a **production-grade, self-hosted token exchange engine** built on Binance Smart Chain. Users send USDT to a receiving address, and the system automatically verifies the on-chain transaction, executes a swap on PancakeSwap V3, and delivers the target token to the user's wallet — all without manual intervention.

```
User sends USDT  →  BscScan verification  →  PancakeSwap swap  →  Token delivery
```

The operator panel provides full visibility into every transaction with real-time status tracking, and a settings interface to update addresses without redeployment.

---

## Features

<table>
<tr>
<td width="50%">

**Exchange Engine**
- Live USDT → token rate from PancakeSwap V3 Quoter
- On-chain tx verification via BscScan API
- Automatic swap execution with slippage protection
- Token delivery to user wallet
- 5-stage real-time status pipeline

</td>
<td width="50%">

**Operator Panel**
- JWT-authenticated admin dashboard
- Full transaction history with filters & search
- Live settings management (no redeployment needed)
- Rate limiting & abuse prevention built-in

</td>
</tr>
<tr>
<td>

**Security**
- Private keys stored in env vars only
- httpOnly JWT session cookies
- Internal route protection via shared secret
- Edge Runtime middleware for auth
- No secrets in client-side bundle

</td>
<td>

**Developer Experience**
- Type-safe end-to-end with TypeScript 5
- Prisma ORM with full migration support
- GitHub Actions CI on every push
- Zero-config hot reload in development

</td>
</tr>
</table>

---

## Tech Stack

<div align="center">

### Core

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,ts,react,tailwind" height="48" alt="Core Stack" />
</p>

| | Technology | Purpose |
|---|---|---|
| <img src="https://skillicons.dev/icons?i=nextjs" height="20" /> | **Next.js 14** (App Router) | Full-stack framework — SSR pages + API routes |
| <img src="https://skillicons.dev/icons?i=ts" height="20" /> | **TypeScript 5** | End-to-end type safety |
| <img src="https://skillicons.dev/icons?i=react" height="20" /> | **React 18** | UI rendering |
| <img src="https://skillicons.dev/icons?i=tailwind" height="20" /> | **Tailwind CSS** | Utility-first styling |

### Backend & Data

<p>
  <img src="https://skillicons.dev/icons?i=prisma,postgres" height="48" alt="Backend Stack" />
</p>

| | Technology | Purpose |
|---|---|---|
| <img src="https://skillicons.dev/icons?i=prisma" height="20" /> | **Prisma ORM** | Database client + migrations |
| <img src="https://skillicons.dev/icons?i=postgres" height="20" /> | **PostgreSQL** | Transaction storage |
| 🔗 | **ethers.js v6** | BSC wallet & contract interaction |
| 🥞 | **PancakeSwap V3** | DEX swap execution |
| 🔍 | **BscScan API** | On-chain transaction verification |

### Infrastructure

<p>
  <img src="https://skillicons.dev/icons?i=github,vercel" height="48" alt="Infrastructure" />
</p>

| | Technology | Purpose |
|---|---|---|
| <img src="https://skillicons.dev/icons?i=github" height="20" /> | **GitHub Actions** | CI — type check, lint, build |
| <img src="https://skillicons.dev/icons?i=vercel" height="20" /> | **Vercel / Railway** | Recommended deployment |
| 🔐 | **jose** (JWT) | Admin session management |

</div>

---

## Project Structure

```
.
├── app/                          # Next.js 14 application
│   ├── app/
│   │   ├── page.tsx              # Exchange UI (4-step swap flow)
│   │   ├── admin/
│   │   │   ├── page.tsx          # Admin login
│   │   │   ├── layout.tsx        # Sidebar + auth guard
│   │   │   ├── dashboard/        # Transaction table
│   │   │   └── settings/         # Address configuration
│   │   └── api/
│   │       ├── verify-transaction/   # BscScan tx verification
│   │       ├── execute-swap/         # PancakeSwap swap trigger
│   │       ├── send-tokens/          # Token delivery
│   │       ├── transaction-status/   # Polling endpoint
│   │       ├── exchange-rate/        # Live rate (60s cache)
│   │       ├── public/settings/      # Public receiving address
│   │       └── admin/                # Admin CRUD + auth
│   ├── components/
│   │   ├── ui.tsx                # Shared atoms
│   │   └── StatusTracker.tsx     # Live 5-stage pipeline
│   └── lib/
│       ├── prisma.ts             # Prisma singleton
│       ├── bscscan.ts            # BscScan API client
│       ├── pancakeswap.ts        # PancakeSwap quoter + swap
│       └── frontend/utils.ts     # Clipboard, formatters, validators
├── prisma/
│   └── schema.prisma             # Database schema
├── .env.example                  # Environment variable template
├── .gitignore                    # Blocks .env, *.key, *secret*
├── SECURITY.md                   # Security policy & secrets guide
└── .github/workflows/ci.yml      # GitHub Actions CI
```

---

## Quick Start

### Prerequisites

- Node.js **20+**
- PostgreSQL database ([Supabase free tier](https://supabase.com) works great)
- BscScan API key (free at [bscscan.com/apis](https://bscscan.com/apis))
- A funded BSC wallet (for the operator)

### 1 — Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/cryptoswap.git
cd cryptoswap/app
npm install
```

### 2 — Configure environment

```bash
# Copy the template
cp ../.env.example .env

# Fill in your values — see the Environment Variables section below
nano .env
```

### 3 — Set up the database

```bash
# Run migrations
npx prisma migrate deploy

# Generate the Prisma client
npx prisma generate

# Seed the admin user
npm run db:seed
```

### 4 — Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — exchange UI.  
Open [http://localhost:3000/admin](http://localhost:3000/admin) — operator panel.

### 5 — Configure addresses via admin panel

1. Log in at `/admin` with your seeded credentials
2. Go to **Settings**
3. Set:
   - **USDT Receiving Address** — where users send USDT
   - **Target Token Contract** — the BEP-20 token to swap into
   - **Operator Wallet Address** — the wallet that executes swaps

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `BSCSCAN_API_KEY` | ✅ | BscScan API key for tx verification |
| `BSC_RPC_URL` | ✅ | BSC JSON-RPC endpoint |
| `OPERATOR_WALLET_PRIVATE_KEY` | ✅ | **⚠️ Keep secret** — operator wallet private key |
| `OPERATOR_WALLET_ADDRESS` | ✅ | Operator wallet public address |
| `JWT_SECRET` | ✅ | Admin session signing key (≥32 chars) |
| `INTERNAL_API_SECRET` | ✅ | Internal route-to-route auth secret |
| `NEXT_PUBLIC_APP_URL` | ✅ | Your deployed domain (used for CORS) |
| `COINGECKO_API_KEY` | ✗ | Optional — BNB price fallback |

Generate secure secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **See [`.env.example`](.env.example) for detailed descriptions of every variable.**

---

## API Reference

### Public Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/exchange-rate?usdt=100` | Live USDT → token rate estimate |
| `GET` | `/api/public/settings` | USDT receiving address |
| `POST` | `/api/verify-transaction` | Submit & verify a transaction |
| `GET` | `/api/transaction-status/:txHash` | Poll transaction status |

### Admin Endpoints (JWT required)

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/admin/login` | Authenticate and receive session cookie |
| `POST` | `/api/admin/logout` | Clear session |
| `GET` | `/api/admin/settings` | Read all settings |
| `PUT` | `/api/admin/settings` | Update one or more settings |
| `GET` | `/api/admin/transactions` | Paginated transaction list |

### Internal Endpoints (Internal Secret required)

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/execute-swap` | Trigger PancakeSwap swap |
| `POST` | `/api/send-tokens` | Send tokens to user wallet |

---

## Transaction Status Flow

```
PENDING → VERIFIED → SWAPPED → SENT
                  ↘          ↗
                   FAILED
```

| Status | Description |
|--------|-------------|
| `PENDING` | Transaction submitted, awaiting verification |
| `VERIFIED` | BscScan confirmed correct amount sent to correct address |
| `SWAPPED` | PancakeSwap swap executed successfully |
| `SENT` | Tokens delivered to user wallet |
| `FAILED` | Any step failed — see `failureReason` |

---

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

cd app
vercel deploy --prod
```

Set all environment variables in the Vercel dashboard under **Project → Settings → Environment Variables**. Never put secrets in `vercel.json`.

### Railway

1. Connect your GitHub repository
2. Set the root directory to `app/`
3. Add all environment variables in the Railway dashboard
4. Railway auto-detects Next.js and runs `npm run build` + `npm start`

### Self-hosted (VPS / Docker)

```bash
cd app
npm run build
npm start
```

Use **nginx** as a reverse proxy and **PM2** to keep the process alive:

```bash
npm install -g pm2
pm2 start "npm start" --name cryptoswap
pm2 save
```

### Security checklist before going live

- [ ] Operator wallet funded with BNB for gas (not too much — minimum needed)
- [ ] All environment variables set via secrets manager or platform dashboard
- [ ] `NEXT_PUBLIC_APP_URL` set to your production domain
- [ ] SSL/TLS enabled (automatic on Vercel/Railway)
- [ ] BscScan alerts configured for the operator wallet
- [ ] Admin password changed from seed value
- [ ] Rate limiting tested

---

## Database Schema

```prisma
model Transaction {
  id                 String   @id @default(uuid())
  txHash             String   @unique
  senderAddress      String
  usdtAmount         Float
  targetTokenAmount  String?
  userWalletAddress  String
  status             Status   @default(PENDING)
  failureReason      String?
  swapTxHash         String?
  sendTxHash         String?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}

model Settings {
  key       String   @id
  value     String
  updatedAt DateTime @updatedAt
}

model AdminUser {
  id           String @id @default(uuid())
  username     String @unique
  passwordHash String
}
```

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push and open a Pull Request

CI runs automatically on every PR. All checks must pass before merging.

---

## Security

Read [`SECURITY.md`](SECURITY.md) before deploying. Key points:

- **Never** commit `.env` or any file containing real private keys
- Use GitHub Secrets for CI/CD and your hosting platform's secret management for deployments
- The operator wallet private key gives full control over funds — treat it like a password to your bank account

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=22c55e&height=100&section=footer" width="100%" />

<p>
  <sub>Built with Next.js 14 · Runs on Binance Smart Chain</sub>
</p>

</div>
