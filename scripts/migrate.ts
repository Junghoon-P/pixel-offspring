import { neon } from "@neondatabase/serverless";
import { loadMigrations } from "./migration.ts";
const url = process.env.DATABASE_URL;
if (!url)
  throw new Error("DATABASE_URL is required; use a dedicated Neon database.");
const sql = neon(url);
const statements = await loadMigrations();
await sql.transaction(statements.map((statement) => sql.query(statement)));
process.stdout.write("PostgreSQL migration applied successfully.\n");
