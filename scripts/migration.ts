import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
const MIGRATION_IDS = ["0001_postgres", "0002_evolution", "0003_office", "0004_office_recipes", "0005_office_profiles", "0006_office_roster"] as const;
type MigrationId = (typeof MIGRATION_IDS)[number];
export const migrationStatements = (source: string, id: MigrationId = "0001_postgres"): string[] => {
  const digest = createHash("sha256").update(source).digest("hex");
  return [
    "SELECT pg_advisory_xact_lock(76203118)",
    "CREATE TABLE IF NOT EXISTS schema_migrations(id TEXT PRIMARY KEY, checksum TEXT NOT NULL)",
    `DO $migration$ BEGIN
      IF EXISTS(SELECT 1 FROM schema_migrations WHERE id='${id}' AND checksum<>'${digest}') THEN
        RAISE EXCEPTION 'Applied migration checksum mismatch';
      END IF;
      IF NOT EXISTS(SELECT 1 FROM schema_migrations WHERE id='${id}') THEN
        ${source}
        INSERT INTO schema_migrations VALUES('${id}','${digest}');
      END IF;
    END $migration$;`,
  ];
};
export const loadMigrations = async (): Promise<string[]> => {
  const files = await Promise.all(MIGRATION_IDS.map((id) => readFile(`migrations/${id}.sql`, "utf8")));
  return MIGRATION_IDS.flatMap((id, index) => migrationStatements(files[index], id));
};
