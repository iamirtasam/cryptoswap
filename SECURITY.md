# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest (`main`) | ✅ |
| Older branches | ❌ |

---

## ⚠️ Critical: Never Commit Secrets

This project handles **real cryptocurrency wallets and private keys**. A single leaked private key means **permanent, irreversible loss of funds**.

### What must NEVER be in version control

| Secret | Why it's dangerous |
|--------|--------------------|
| `OPERATOR_WALLET_PRIVATE_KEY` | Full control over the operator wallet — funds can be drained instantly |
| `JWT_SECRET` | Allows forging admin session tokens |
| `INTERNAL_API_SECRET` | Allows calling privileged internal API routes |
| `BSCSCAN_API_KEY` | Rate-limit abuse |
| `DATABASE_URL` with credentials | Full database access |

The `.gitignore` in this repo blocks `.env`, `.env.local`, `*.key`, `*secret*`, and `*private*` files. **Do not override or bypass these rules.**

---

## Using GitHub Secrets for Deployment

All production secrets must be stored as **GitHub Actions Secrets** or your hosting platform's equivalent — never as plain text in code or config files.

### Step 1 — Add secrets to GitHub

1. Go to your repository → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret** for each value:

```
DATABASE_URL
BSCSCAN_API_KEY
BSC_RPC_URL
OPERATOR_WALLET_PRIVATE_KEY
OPERATOR_WALLET_ADDRESS
JWT_SECRET
INTERNAL_API_SECRET
NEXT_PUBLIC_APP_URL
```

### Step 2 — Reference in workflows

```yaml
- name: Deploy
  env:
    OPERATOR_WALLET_PRIVATE_KEY: ${{ secrets.OPERATOR_WALLET_PRIVATE_KEY }}
    JWT_SECRET: ${{ secrets.JWT_SECRET }}
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

### Step 3 — Vercel / Railway / Render

Set environment variables in your hosting dashboard, **not** in `vercel.json`, `railway.toml`, or any committed config file.

---

## Production Security Recommendations

### Wallet safety
- Use a **dedicated operator wallet** — never your personal wallet
- Fund only the **minimum BNB** needed for gas (top up as needed)
- Monitor the wallet with BscScan alerts
- Consider a hardware wallet + MPC setup for high-volume deployments

### Secrets rotation
- Rotate `JWT_SECRET` and `INTERNAL_API_SECRET` periodically
- Immediately rotate the operator wallet private key if you suspect exposure

### Database
- Use a **non-root database user** with only the permissions Prisma needs
- Enable SSL on your PostgreSQL connection (`?sslmode=require` in `DATABASE_URL`)

### Rate limiting
- The built-in rate limiting on `/api/verify-transaction` blocks abuse — do not disable it
- Use Cloudflare or a WAF in front of the app for production deployments

---

## Reporting a Vulnerability

If you discover a security vulnerability in this project:

1. **Do not open a public GitHub Issue**
2. Email the maintainer directly (add your contact email here)
3. Include a description of the vulnerability and steps to reproduce
4. Allow reasonable time for a fix before public disclosure

---

## Checking for Leaked Secrets

Before making any commit or opening a pull request, run:

```bash
# Check if any .env files would be included
git status | grep "\.env"

# Scan for common secret patterns (requires truffleHog or gitleaks)
gitleaks detect --source . --verbose

# Or use GitHub's built-in secret scanning (enabled by default on public repos)
```
