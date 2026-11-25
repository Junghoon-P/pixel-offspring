import { afterAll, beforeAll, expect, it } from "vitest";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { openLocalDatabase, type LocalDatabase } from "../scripts/localDatabase";
import app from "./index";
import { DAY, type Env } from "./types";

const origin = "http://127.0.0.1:5173";
const bookSchema = z.object({
  inviteId: z.uuid(),
  inviteExpiresAt: z.number(),
  featured: z.string(),
  branches: z.array(z.object({ choice: z.string(), own: z.number(), together: z.number() })),
});
const previewSchema = z
  .object({ arm: z.enum(["solo", "together"]), owner: z.boolean(), choice: z.string().nullable() })
  .strict()
  .extend({ expiresAt: z.number() });
let db: LocalDatabase;
let env: Env;
const send = (path: string, cookie = "", body?: unknown, active = true): Promise<Response> =>
  app.fetch(
    new Request(origin + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    { ...env, CREATION_ENABLED: String(active) },
  );
const parsed = async <T>(response: Response, schema: z.ZodType<T>): Promise<T> => {
  expect(response.ok).toBe(true);
  return z.object({ data: schema }).parse(await response.json()).data;
};
const session = async (): Promise<string> =>
  (await send("/api/session", "", {})).headers.get("set-cookie")!.split(";")[0];
const start = async (cookie: string, channel = "direct") =>
  parsed(await send("/api/evolution/start", cookie, { channel }), bookSchema);
const book = async (cookie: string) => parsed(await send("/api/evolution/book", cookie), bookSchema);
const route = (id: string): string => "/api/evolution/invites/" + id;
const choose = (id: string, cookie: string, choice = "ghost", active = true): Promise<Response> =>
  send(route(id) + "/choose", cookie, { choice }, active);
beforeAll(async () => {
  db = await openLocalDatabase();
  const limiter = { limit: async (): Promise<{ success: boolean }> => ({ success: true }) };
  env = {
    DB: db.db,
    APP_ORIGIN: origin,
    LOCAL_DEV: "true",
    CREATION_ENABLED: "true",
    READ_LIMIT: limiter,
    WRITE_LIMIT: limiter,
    SESSION_LIMIT: limiter,
  };
}, 30000);
afterAll(async () => {
  await db?.pg.close();
});

it("혼자 저장한 첫 진화는 하나이고 익명 미리보기는 방문자를 집계하지 않는다", async () => {
  const a = await session();
  expect(await parsed(await send("/api/evolution/book", a), z.null())).toBeNull();
  const [one, two] = await Promise.all([start(a), start(a)]);
  expect(one).toEqual(two);
  expect(one).toMatchObject({ featured: "root", branches: [] });
  expect(await parsed(await send(route(one.inviteId)), previewSchema)).toMatchObject({
    arm: "together",
    owner: false,
    choice: null,
  });
  expect((await db.pg.query("SELECT * FROM evolution_arrivals")).rows).toHaveLength(0);
  expect((await choose(one.inviteId, a)).status).toBe(409);
  expect((await send("/api/evolution/start", a, { channel: "other" })).status).toBe(400);
  expect((await send("/api/evolution/feature", a, { featured: "frog" })).status).toBe(409);
});

it("두 친구에게서 갈라진 결과와 독립 재초대를 저장하고, 다른 수신자의 선택은 공개하지 않는다", async () => {
  const [a, b, c] = await Promise.all([session(), session(), session()]);
  const root = await start(a);
  expect((await send(route(root.inviteId) + "/open", b, {})).ok).toBe(true);
  const [one, two] = await Promise.all([choose(root.inviteId, b), choose(root.inviteId, b)]);
  expect([one.ok, two.ok]).toEqual([true, true]);
  expect((await choose(root.inviteId, b, "frog")).status).toBe(409);
  expect((await choose(root.inviteId, c, "frog")).ok).toBe(true);
  expect((await book(a)).branches).toEqual([
    { choice: "frog", own: 0, together: 1 },
    { choice: "ghost", own: 0, together: 1 },
  ]);
  const childBook = await book(b);
  expect(childBook.inviteId).not.toBe(root.inviteId);
  expect(childBook.branches).toEqual([{ choice: "ghost", own: 0, together: 1 }]);
  expect((await choose(childBook.inviteId, c, "frog")).ok).toBe(true);
  expect(await parsed(await send("/api/evolution/feature", b, { featured: "ghost" }), bookSchema)).toMatchObject({
    featured: "ghost",
  });
  expect((await parsed(await send(route(root.inviteId)), previewSchema)).choice).toBeNull();
  expect((await parsed(await send(route(root.inviteId), b), previewSchema)).choice).toBe("ghost");
});

it("개인 실험군은 수신자의 도감에만 기록하고 생성 중지 시 멱등 응답은 유지한다", async () => {
  const [a, b, c] = await Promise.all([session(), session(), session()]);
  const root = await start(a, "kakao");
  await db.pg.query("UPDATE evolution_players SET arm='solo' WHERE invite_id=$1", [root.inviteId]);
  expect((await send("/api/evolution/start", c, { channel: "direct" }, false)).status).toBe(503);
  expect((await choose(root.inviteId, b, "frog", false)).status).toBe(503);
  expect((await choose(root.inviteId, b, "frog")).ok).toBe(true);
  expect((await choose(root.inviteId, b, "frog", false)).ok).toBe(true);
  expect((await book(a)).branches).toEqual([]);
  expect((await book(b)).branches).toEqual([{ choice: "frog", own: 1, together: 0 }]);
  expect((await send("/api/evolution/start", a, { channel: "direct" }, false)).ok).toBe(true);
});

it("만료 초대는 재사용할 수 없고 소유자가 갱신하면 기존 도감은 유지한다", async () => {
  const [a, b] = await Promise.all([session(), session()]);
  const root = await start(a);
  await db.pg.query("UPDATE evolution_players SET invite_expires_at=0 WHERE invite_id=$1", [root.inviteId]);
  expect((await send(route(root.inviteId))).status).toBe(410);
  expect((await choose(root.inviteId, b)).status).toBe(410);
  expect(await parsed(await send("/api/evolution/book", b), z.null())).toBeNull();
  const renewed = await parsed(await send("/api/evolution/renew", a, {}), bookSchema);
  expect(renewed.inviteId).not.toBe(root.inviteId);
  expect((await send(route(root.inviteId))).ok).toBe(false);
  expect((await choose(renewed.inviteId, b)).ok).toBe(true);
});

it.each(["solo", "together"])("상대 세션 정리 후에도 내 %s 발견과 대표 생물은 보존한다", async (arm) => {
  const [sender, guest] = await Promise.all([session(), session()]);
  const root = await start(sender, "kakao");
  await db.pg.query("UPDATE evolution_players SET arm=$2 WHERE invite_id=$1", [root.inviteId, arm]);
  await choose(root.inviteId, guest, "frog");
  await send("/api/evolution/feature", guest, { featured: "frog" });
  const before = await book(guest);
  await db.pg.query("DELETE FROM sessions WHERE id=(SELECT owner_id FROM evolution_players WHERE invite_id=$1)", [
    root.inviteId,
  ]);
  expect(await book(guest)).toEqual(before);
  expect((await send(route(root.inviteId))).status).toBe(404);
});

it("늦게 도착한 첫 노출은 내 도감의 실제 시각에 한 번만 반영한다", async () => {
  const cookie = await session();
  const root = await start(cookie);
  const viewed = Date.now() - 2 * DAY;
  await db.pg.query("UPDATE evolution_players SET created_at=$1 WHERE invite_id=$2", [viewed - 1000, root.inviteId]);
  const visit = (inviteId: string, at: number) =>
    send("/api/evolution/visit", cookie, { surface: "home", firstView: { inviteId, at } });
  const read = async () =>
    (await db.pg.query("SELECT first_seen_at,returned_at FROM evolution_players WHERE invite_id=$1", [root.inviteId]))
      .rows[0];
  expect((await visit(crypto.randomUUID(), viewed)).ok).toBe(true);
  expect(await read()).toEqual({ first_seen_at: null, returned_at: null });
  expect((await visit(root.inviteId, viewed)).ok).toBe(true);
  const seen = await read();
  expect(seen).toEqual({ first_seen_at: viewed, returned_at: expect.any(Number) });
  await visit(root.inviteId, viewed + 1000);
  expect(await read()).toEqual(seen);
});

it("첫 화면을 본 시점부터 다음 날 재방문을 한 번 기록한다", async () => {
  const cookie = await session();
  const root = await start(cookie);
  const visit = (surface: string) => send("/api/evolution/visit", cookie, { surface });
  expect((await send("/api/evolution/visit", "", { surface: "home" })).ok).toBe(true);
  expect((await visit("home")).ok).toBe(true);
  const times = async (): Promise<{ first_seen_at: number | null; returned_at: number | null }> =>
    (
      await db.pg.query<{ first_seen_at: number | null; returned_at: number | null }>(
        "SELECT first_seen_at,returned_at FROM evolution_players WHERE invite_id=$1",
        [root.inviteId],
      )
    ).rows[0];
  expect(await times()).toEqual({ first_seen_at: null, returned_at: null });
  expect((await visit("book")).ok).toBe(true);
  expect(await times()).toMatchObject({ first_seen_at: expect.any(Number), returned_at: null });
  await db.pg.query(
    "UPDATE evolution_players SET first_seen_at=first_seen_at-$1, created_at=created_at-$1 WHERE invite_id=$2",
    [2 * DAY, root.inviteId],
  );
  await visit("home");
  const returned = await times();
  expect(returned.returned_at).toEqual(expect.any(Number));
  await visit("book");
  expect(await times()).toEqual(returned);
});

it("동시에 다른 갈래를 눌러도 첫 선택 한 건만 저장한다", async () => {
  const [sender, receiver] = await Promise.all([session(), session()]);
  const root = await start(sender);
  expect((await choose(root.inviteId, "")).status).toBe(401);
  expect((await choose(root.inviteId, receiver, "unknown")).status).toBe(400);
  const attempts = await Promise.all([
    choose(root.inviteId, receiver, "ghost"),
    choose(root.inviteId, receiver, "frog"),
  ]);
  expect(attempts.map((value) => value.status).sort()).toEqual([200, 409]);
  expect((await book(receiver)).branches).toHaveLength(1);
});

it("결과가 없는 발신자와 0건도 포함해 성숙한 7일 코호트의 최초 초대와 2차 전파를 센다", async () => {
  const [a, b, c, d] = await Promise.all([session(), session(), session(), session()]);
  const first = await start(a, "instagram"),
    other = await start(d, "instagram");
  await db.pg.query("UPDATE evolution_players SET arm='together' WHERE invite_id IN ($1,$2)", [
    first.inviteId,
    other.inviteId,
  ]);
  await send("/api/evolution/visit", a, { surface: "book" });
  await send("/api/evolution/visit", d, { surface: "book" });
  const controls = await Promise.all([session(), session()]);
  const controlBooks = await Promise.all(controls.map((cookie) => start(cookie, "instagram")));
  await Promise.all(controls.map((cookie) => send("/api/evolution/visit", cookie, { surface: "book" })));
  const controlIds = controlBooks.map((value) => value.inviteId);
  await db.pg.query("UPDATE evolution_players SET arm='solo' WHERE invite_id=ANY($1::text[])", [controlIds]);
  const unseen = await start(await session(), "instagram");
  await db.pg.query("UPDATE evolution_players SET created_at=created_at-$1,arm='together' WHERE invite_id=$2", [
    8 * DAY,
    unseen.inviteId,
  ]);
  await send(route(first.inviteId) + "/open", b, {});
  await send(route(other.inviteId) + "/open", b, {});
  await choose(other.inviteId, b);
  const next = await book(b);
  await choose(next.inviteId, c);
  const ids = [first.inviteId, other.inviteId, next.inviteId, (await book(c)).inviteId, ...controlIds];
  await db.pg.query(
    "UPDATE evolution_players SET created_at=created_at-$1,first_seen_at=first_seen_at-$1 WHERE invite_id=ANY($2::text[])",
    [8 * DAY, ids],
  );
  await db.pg.query(
    "UPDATE evolution_choices SET created_at=created_at-$1 WHERE guest_id IN (SELECT owner_id FROM evolution_players WHERE invite_id=ANY($2::text[]))",
    [8 * DAY, ids],
  );
  await db.pg.query(
    "UPDATE evolution_arrivals SET opened_at=opened_at-$1 WHERE guest_id IN (SELECT owner_id FROM evolution_players WHERE invite_id=ANY($2::text[]))",
    [8 * DAY, ids],
  );
  const rows = (await db.pg.query<{channel:string;arm:string;lift_per_100:string|null;lift95_low:string|null;lift95_high:string|null}>(
    readFileSync("scripts/evolution-metrics.sql", "utf8"))).rows;
  const joint = rows.find((row) => row.channel === "instagram" && row.arm === "together");
  expect([joint?.lift_per_100, joint?.lift95_low, joint?.lift95_high].map(Number)).toEqual([50, -48, 148]);
  expect(rows).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        channel: "instagram",
        arm: "together",
        starters: 2,
        first_opens: 1,
        first_sender_replies: 0,
        first_sender_reply_rate: "0.000",
        new_friends: 1,
        second_generation: 1,
      }),
      expect.objectContaining({ channel: "instagram", arm: "solo", first_opens: 0, first_sender_replies: 0, first_sender_reply_rate: null }),
    ]),
  );
});
