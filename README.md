# Restaurant Buzzer

- `public/index.html` – customer page (enter order number, get buzzed when ready)
- `public/staff.html` – staff page (add orders, mark Ready / Picked up)
- `api/orders.js` – backend (Vercel serverless function) + Neon Postgres (free)

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. Vercel → Add New → Project → import the repo → Deploy.
3. In the project: Storage → Create/Connect **Neon (Postgres)** (free plan). This adds `DATABASE_URL` automatically.
4. Redeploy. The `orders` table is created automatically on first request.

Local test: `npm i -g vercel && vercel link && vercel env pull && vercel dev`
