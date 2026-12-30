import pg from "pg";
import { createHash, randomBytes } from "node:crypto";
export const db = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@127.0.0.1:55722/postgres",
});
export const one = async (sql, args) => (await db.query(sql, args)).rows[0];
export const hash = (s) => createHash("sha256").update(s).digest("hex");
export const secret = () => randomBytes(32).toString("base64url");
