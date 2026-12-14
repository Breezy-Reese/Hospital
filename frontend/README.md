# Hospital Management Dashboard — Frontend

React + Vite + Tailwind + Recharts. Talks to the Express/Mongo backend.

```bash
npm install
npm run dev      # http://localhost:5173  (proxies /api -> http://localhost:5000)
```
Start the backend first (`npm run seed && npm run dev` in /backend), then sign in with
`admin@hospital.com` / `admin123`.

Production: set `VITE_API_URL` (see `.env.example`) and run `npm run build`.
