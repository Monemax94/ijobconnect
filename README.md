# iJobConnect — Separate Client & Server Setup

**iJobConnect** ("Nigeria Daily Hustle Job Board") is organized into two independent folders (`client/` and `server/`) so you can start the frontend and backend servers separately on your local machine.

## Project Structure

- **`client/`** — Standalone React + Vite + Tailwind frontend (`package.json`, `vite.config.ts`, `index.html`, `public/`, `src/`)
- **`server/`** — Standalone Node.js + Express + MongoDB + Cloudinary backend (`package.json`, `index.ts`, `routes.ts`, `models.ts`, `auth.ts`, `db.ts`, `mailer.ts`, `cloudinary.ts`, `matching.ts`, `syncAssets.ts`)

---

## Prerequisites

1. **Node.js 20.19+ or 22+** (`node -v`)
2. **MongoDB Community Server** (running locally on `mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string
3. **Cloudinary account** *(optional, free tier)* for CDN-hosted static assets and uploaded profile pictures

---

## Running Frontend and Backend Separately (Recommended Local Workflow)

### Terminal 1 — Start the Backend Server (`server/`)

1. Start MongoDB locally (`brew services start mongodb-community`, `sudo systemctl start mongod`, or the Windows MongoDB service).
2. Navigate to the `server` folder, install backend dependencies, and configure `.env`:
   ```bash
   cd server
   npm install
   cp .env.example .env
   ```
   *(On Windows PowerShell use `Copy-Item .env.example .env`)*
3. Start the backend API server (runs on **`http://localhost:5000`** by default):
   ```bash
   npm run dev
   ```
   - Optional: Sync static images to Cloudinary manually: `npm run cloudinary:sync -- --overwrite`
   - For production: `npm start`

### Terminal 2 — Start the Frontend Server (`client/`)

1. Open a new terminal, navigate to the `client` folder, and install frontend dependencies:
   ```bash
   cd client
   npm install
   ```
2. Start the frontend Vite dev server (runs on **`http://localhost:3000`** and automatically proxies `/api/*` requests to `http://127.0.0.1:5000`):
   ```bash
   npm run dev
   ```
3. Open **`http://localhost:3000`** in your browser.
   - To build the frontend for production: `npm run build` (outputs to `client/dist`)

---

## Email Activation & Password Reset Locally

- **Without SMTP configured** (default local setup):
  - Activation and password reset links are printed directly in your backend server terminal (`server/`).
  - Registration and password reset also surface a clickable activation/reset button in the UI so you can test the full onboarding and matching flow right away.
- **With SMTP configured**:
  - Fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `server/.env` to send real verification and password reset emails via `nodemailer`.
