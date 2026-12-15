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
