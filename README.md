# iJobConnect

Mobile-first daily-wage job matching platform connecting skilled and semi-skilled tradespeople with nearby employers across Nigeria.

## Project Structure

```text
iJobConnect/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/images/   # Trade & site photography
│   │   ├── components/      # UI screens & modular components
│   │   ├── data/            # Nigeria states, cities, districts & trade taxonomy
│   │   ├── i18n/            # English & Nigerian Pidgin translations
│   │   ├── services/        # API client & weighted matching engine
│   │   ├── types/           # Shared TypeScript interfaces
│   │   └── utils/           # Image compression & upload helpers
│   ├── package.json
│   └── vite.config.ts
│
├── server/                  # Node.js + Express + MongoDB + Cloudinary API
│   ├── auth.ts
│   ├── cloudinary.ts
│   ├── db.ts
│   ├── index.ts
│   ├── mailer.ts
│   ├── matching.ts
│   ├── models.ts
│   ├── routes.ts
│   ├── syncAssets.ts
│   ├── package.json
│   └── tsconfig.json
│
├── .env.example
├── .gitignore
├── package.json             # Unified workspace runner (port 3000)
├── server.ts                # Unified full-stack entry point
├── tsconfig.json
└── vite.config.ts
```

## Running Separately (Local Development)

- **Backend (`server/`)**: `cd server && npm install && npm run dev` (listens on port `5000`)
- **Frontend (`client/`)**: `cd client && npm install && npm run dev` (listens on port `3000`, proxies `/api/*` to `http://127.0.0.1:5000`)

## Running Unified (AI Studio / Production)

- `npm run dev` — starts `server.ts` serving both Express `/api/*` and Vite middleware on port `3000`
- `npm run build` — builds `client/` into `dist/`
- `npm start` — serves the built app and `/api/*` via `node server.ts`

## Deploying on Render (Free Tier)

1. Push this repository to GitHub (`.gitignore` excludes `.env*` and `node_modules/`).
2. In [Render](https://render.com), either:
   - **Blueprint (Recommended)**: Click **New + -> Blueprint**, select your repo (reads `render.yaml`), or
   - **Web Service**: Click **New + -> Web Service**, choose **Node** runtime, **Free** plan, Build Command `npm install --include=dev && npm run build`, Start Command `npm start`, Health Check Path `/api/health`.
3. Add required Environment Variables in Render:
   - `NODE_ENV=production`
   - `JWT_SECRET` (auto-generated via `render.yaml`, or any 32+ char random string)
   - `MONGODB_URI` (MongoDB Atlas M0 free-tier connection string; allow `0.0.0.0/0` in Atlas Network Access for Render)
   - `ADMIN_EMAIL` (admin account email)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER=ijobconnect` (required for persistent profile photos & ID documents since Render free disk is ephemeral)
   - **Email delivery (HTTPS API required on Render Free Tier)**: Render Free Tier blocks outbound SMTP ports `25`, `465`, and `587`. Set `BREVO_API_KEY` (free 300 emails/day, works with any verified Gmail sender) or `RESEND_API_KEY` / `SENDGRID_API_KEY`, plus `SMTP_FROM` set to your verified sender email. (Standard `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` works for local dev or paid Render tiers.)
4. Render injects `RENDER_EXTERNAL_URL` automatically for CORS and email activation links (you may also set `APP_URL` / `CLIENT_URL` if using a custom domain).

