import dns from "node:dns";
import pg from "pg";
import "dotenv/config";

// Prefer IPv4 addresses. Some home/office networks have no IPv6 route, and
// Node may otherwise pick the IPv6 address first and fail with ENETUNREACH.
dns.setDefaultResultOrder("ipv4first");

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
});

export const query = (text, params) => pool.query(text, params);
