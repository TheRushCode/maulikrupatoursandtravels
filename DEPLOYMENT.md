# Deployment Guide — Mauli Krupa - Tours & Travels

This project is a **frontend-only Vite + React SPA** (no backend server or database required). Booking inquiries, vehicle availability, and admin edits are persisted in browser `localStorage`, and WhatsApp booking links open directly via `https://wa.me/...`.

---

## 1. Push to GitHub

Run these commands from the project root to initialize Git (if not already initialized) and push cleanly to GitHub. Your `.gitignore` automatically excludes `node_modules/`, `dist/`, `.vite/`, and `.env*` files.

```bash
git init
git add .
git status   # Verify node_modules/ and .env* are NOT listed
git commit -m "chore: prepare Mauli Krupa - Tours & Travels for production"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

---

## 2. Deploy on Vercel

`vercel.json` is already configured with the build command, output directory, and SPA fallback rewrite.

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Verify the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` (leave as default)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. **Environment Variables:** None required. (Leave empty unless you later add `VITE_API_URL`.)
4. Click **Deploy**.

Every push to `main` will automatically trigger a new production deployment. Direct page reloads on any route will rewrite cleanly to `/index.html` via `vercel.json`.

---

## 3. Deploy on Render (Static Site)

`render.yaml` is already configured as a Render Blueprint for a Static Site with SPA routing.

### Option A: One-Click Blueprint (Recommended)
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Connect your GitHub repository. Render will automatically detect `render.yaml` and configure everything.
3. Click **Apply** to deploy.

### Option B: Manual Static Site Setup
If you prefer creating the Static Site manually in the Render dashboard:
1. Go to **New +** → **Static Site** and select your GitHub repository.
2. Enter these exact settings:
   - **Name:** `mauli-krupa-tours-travels`
   - **Branch:** `main`
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
3. **Environment Variables:** None required.
4. Under **Redirects/Rewrites**, add an SPA fallback rule:
   - **Source:** `/*`
   - **Destination:** `/index.html`
   - **Action:** `Rewrite`
5. Click **Create Static Site**.

---

## 4. Post-Deployment Checklist & Manual Steps

- **Customize Business Details (Optional):** Before pushing, update phone numbers, WhatsApp number, email, office address, and the default Owner Admin PIN (`adminPassword`, currently `'8788'`) in `src/config/businessConfig.ts`.
- **Verify Live Site:**
  - Confirm all 6 fleet/package images load (`/src/assets/images/*.jpg`).
  - Test the Fare Calculator, WhatsApp booking redirect, and Owner Admin Console (`Lock` icon in the footer).
  - Test refreshing the page in the browser to confirm zero 404s.
