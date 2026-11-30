// Backend: Vercel serverless function + Neon Postgres (free tier)
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

async function init() {
  await sql`CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    number INT NOT NULL,
    name TEXT,
    status TEXT NOT NULL DEFAULT 'waiting',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    await init();
    const { id, number } = req.query;

    if (req.method === "GET") {
      if (id) {
        const rows = await sql`SELECT id, number, name, status FROM orders WHERE id = ${Number(id)}`;
        return res.status(200).json(rows[0] || null);
      }
      if (number) {
        const rows = await sql`SELECT id, number, name, status FROM orders
          WHERE number = ${Number(number)} AND created_at > now() - interval '12 hours'
          ORDER BY created_at DESC LIMIT 1`;
        return res.status(200).json(rows[0] || null);
      }
      const rows = await sql`SELECT id, number, name, status, created_at FROM orders
        WHERE status IN ('waiting','ready') AND created_at > now() - interval '12 hours'
        ORDER BY number`;
      return res.status(200).json(rows);
    }

    if (req.method === "POST") {
      const name = String(req.body?.name || "").slice(0, 40);
      await sql`DELETE FROM orders WHERE created_at < now() - interval '1 day'`;
      const rows = await sql`INSERT INTO orders (number, name)
        VALUES ((SELECT COALESCE(MAX(number), 0) + 1 FROM orders WHERE created_at > now() - interval '12 hours'), ${name})
        RETURNING id, number, name, status`;
      return res.status(201).json(rows[0]);
    }

    if (req.method === "PATCH") {
      const status = req.body?.status;
      if (!["waiting", "ready", "picked_up"].includes(status))
        return res.status(400).json({ error: "bad status" });
      const rows = await sql`UPDATE orders SET status = ${status} WHERE id = ${Number(id)} RETURNING id, number, status`;
      return res.status(200).json(rows[0] || null);
    }

    if (req.method === "DELETE") {
      await sql`DELETE FROM orders WHERE id = ${Number(id)}`;
      return res.status(204).end();
    }

    res.status(405).json({ error: "method not allowed" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
