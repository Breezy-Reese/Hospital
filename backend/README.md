# Hospital Management API

## Setup
```bash
cp .env.example .env     # then edit values
npm install
npm run seed             # demo data + admin@hospital.com / admin123
npm run dev
```

## Endpoints (all under /api, JWT required except auth)
- POST /auth/login, POST /auth/register, GET /auth/me
- GET  /dashboard            -> every stat/chart on the dashboard in one call
- CRUD /patients /doctors /departments /appointments /beds /medicines
  (list supports ?search=&page=&limit= and field filters like ?status=scheduled)
