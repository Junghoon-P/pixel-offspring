import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { createDatabase } from "./database";
import { createRateLimit, createRequestLimits } from "./rateLimit";
const pg = new PGlite();
const db = createDatabase({
  query: async (sql, params) => (await pg.query(sql, [...params])).rows,
  batch: async (statements) =>
    pg.transaction(async (tx) => {
      for (const statement of statements)
        await tx.query(statement.sql, [...statement.params]);
    }),
});
beforeAll(async () => {
  await pg.exec(readFileSync("migrations/0001_postgres.sql", "utf8"));
});
afterAll(async () => {
  await pg.close();
});
it("PostgreSQL 배치는 실패 시 전체 롤백하고 정상 행을 읽는다", async () => {
  await expect(
    db.batch([
      db
        .prepare("INSERT INTO sessions VALUES($1,$2,0,1)")
        .bind("rollback", "hash"),
      db.prepare("INSERT INTO missing_table VALUES(1)"),
    ]),
  ).rejects.toThrow();
  expect(
    await db
      .prepare("SELECT * FROM sessions WHERE id=$1")
      .bind("rollback")
      .first(),
  ).toBeNull();
  await db
    .prepare("INSERT INTO sessions VALUES($1,$2,0,1)")
    .bind("kept", "hash")
    .run();
  expect((await db.prepare("SELECT id FROM sessions").all()).results).toEqual([
    { id: "kept" },
  ]);
});
it("동시 요청 제한은 DB에서 공유되고 다른 키는 독립적이다", async () => {
  const limit = createRateLimit(db, "read", 3);
  const responses = await Promise.all(
    Array.from({ length: 10 }, () => limit.limit({ key: "same" })),
  );
  expect(responses.filter((value) => value.success)).toHaveLength(3);
  expect((await limit.limit({ key: "other" })).success).toBe(true);
});

it("같은 키도 읽기 60회, 쓰기와 세션 발급 각 30회까지 독립적으로 허용한다", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
  const limits = createRequestLimits(db);
  try {
    for (const [limit, maximum] of [[limits.READ_LIMIT, 60], [limits.WRITE_LIMIT, 30], [limits.SESSION_LIMIT, 30]] as const) {
      const use = (): Promise<{ success: boolean }> => limit.limit({ key: "shared-client" });
      const allowed = await Promise.all(Array.from({ length: maximum }, use));
      expect(allowed.every(attempt => attempt.success)).toBe(true);
      expect(await use()).toEqual({ success: false });
    }
  } finally {
    clock.mockRestore();
  }
});

it("마이그레이션 재실행은 데이터를 보존하고 적용된 파일 변경은 거부한다", async () => {
  const { migrationStatements, loadMigrations } = await import("../scripts/migration");
  const migrationDb = new PGlite();
  const source = readFileSync("migrations/0001_postgres.sql", "utf8");
  const apply = async (statements: string[]): Promise<void> => {
    await migrationDb.transaction(async (tx): Promise<void> => {
      for (const statement of statements) await tx.query(statement);
    });
  };
  try {
    await apply(migrationStatements(source));
    await migrationDb.query(
      "INSERT INTO sessions VALUES('preserved','hash',0,1)",
    );
    const pilot = readFileSync("migrations/0002_evolution.sql", "utf8");
    await apply(migrationStatements(pilot, "0002_evolution"));
    await migrationDb.query("INSERT INTO evolution_players(owner_id,invite_id,invite_expires_at,arm,channel,entry,created_at) VALUES('preserved','kept-link',1,'together','direct','home',0)");
    const office = readFileSync("migrations/0003_office.sql", "utf8");
    await apply(migrationStatements(office, "0003_office"));
    await migrationDb.query("INSERT INTO office.evolution_players(owner_id,invite_id,invite_expires_at,arm,channel,entry,created_at) VALUES('preserved','office-link',1,'solo','kakao','home',0)");
    await migrationDb.exec(`
      INSERT INTO sessions VALUES('guest','guest-hash',0,1);
      INSERT INTO office.evolution_players(owner_id,invite_id,invite_expires_at,arm,channel,entry,created_at)
        VALUES('guest','guest-link',1,'together','direct','invite',0);
      INSERT INTO office.evolution_choices(sender_id,guest_id,choice,created_at) VALUES('preserved','guest','booth',0);
      INSERT INTO office.evolution_discoveries(owner_id,choice,own,together) VALUES('guest','booth',1,0);
      UPDATE office.evolution_players SET featured='booth' WHERE owner_id='guest';
    `);
    const recipes = readFileSync("migrations/0004_office_recipes.sql", "utf8");
    await apply(migrationStatements(recipes, "0004_office_recipes"));
    await migrationDb.query("UPDATE office.evolution_players SET featured='ratrace' WHERE owner_id='preserved'");
    await apply(migrationStatements(readFileSync("migrations/0005_office_profiles.sql", "utf8"), "0005_office_profiles"));
    await migrationDb.query("INSERT INTO office.profiles VALUES('preserved','turtle',ARRAY[0,1,2,1,0])");
    await apply(await loadMigrations());
    await apply(await loadMigrations());
    expect((await migrationDb.query("SELECT animal,answers FROM office.profiles")).rows).toEqual([
      { animal: "turtle", answers: [0,1,2,1,0] },
    ]);
    await expect(migrationDb.query("UPDATE office.profiles SET answers=ARRAY[0,1,2,2,5]")).rejects.toMatchObject({ code: "23514" });
    await expect(migrationDb.query("UPDATE office.profiles SET answers=ARRAY[0,1,2,2,NULL]")).rejects.toMatchObject({ code: "23514" });
    await expect(migrationDb.query("UPDATE office.profiles SET animal='other'")).rejects.toMatchObject({ code: "23514" });
    expect((await migrationDb.query("SELECT invite_id,featured FROM office.evolution_players ORDER BY owner_id")).rows).toEqual([
      { invite_id: "guest-link", featured: "booth" }, { invite_id: "office-link", featured: "ratrace" },
    ]);
    expect((await migrationDb.query("SELECT choice FROM office.evolution_choices")).rows).toEqual([{ choice: "booth" }]);
    expect((await migrationDb.query("SELECT choice,own,together FROM office.evolution_discoveries")).rows).toEqual([{ choice: "booth", own: 1, together: 0 }]);
    expect((await migrationDb.query("SELECT invite_id FROM evolution_players")).rows).toEqual([{ invite_id: "kept-link" }]);
    expect((await migrationDb.query("SELECT id FROM schema_migrations ORDER BY id")).rows).toEqual([
      { id: "0001_postgres" }, { id: "0002_evolution" }, { id: "0003_office" }, { id: "0004_office_recipes" }, { id: "0005_office_profiles" }, { id: "0006_office_roster" },
    ]);
    expect((await migrationDb.query("SELECT id FROM sessions ORDER BY id")).rows).toEqual([
      { id: "guest" }, { id: "preserved" },
    ]);
    await expect(migrationDb.query("UPDATE office.evolution_players SET featured='unknown'")).rejects.toMatchObject({ code: "23514" });
    await expect(migrationDb.query("UPDATE office.evolution_choices SET choice='root'")).rejects.toMatchObject({ code: "23514" });
    await expect(migrationDb.query("UPDATE office.evolution_discoveries SET choice='root'")).rejects.toMatchObject({ code: "23514" });
    await expect(apply(migrationStatements(source + "\n"))).rejects.toThrow("checksum mismatch");
    await expect(apply(migrationStatements(pilot + "\n", "0002_evolution"))).rejects.toThrow("checksum mismatch");
  } finally {
    await migrationDb.close();
  }
});
