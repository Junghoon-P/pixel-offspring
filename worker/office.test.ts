import { afterAll, beforeAll, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { openLocalDatabase, type LocalDatabase } from "../scripts/localDatabase";
import { evolutionBook } from "../src/domain/evolution";
import { officeBook, officePreview, type OfficeBook } from "../src/domain/office";
import app from "./index";
import type { Env } from "./types";
import { DAY } from "./types";

const origin = "http://127.0.0.1:5173";
let db: LocalDatabase;
let env: Env;
beforeAll(async () => {
  db = await openLocalDatabase();
  const limiter = { limit: async (): Promise<{ success: boolean }> => ({ success: true }) };
  env = { DB: db.db, LOCAL_DEV: "true", APP_ORIGIN: origin, CREATION_ENABLED: "true",
    SESSION_LIMIT: limiter, READ_LIMIT: limiter, WRITE_LIMIT: limiter };
}, 30000);
afterAll(async () => { await db?.pg.close(); });

const send = (route: string, cookie: string, body?: unknown, active = true): Promise<Response> =>
  app.fetch(new Request(origin + "/api/" + route, {
    method: body === undefined ? "GET" : "POST",
    headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }), { ...env, CREATION_ENABLED: String(active) });
const parsed = async <T>(response: Response, schema: z.ZodType<T>): Promise<T> => {
  expect(response.status).toBe(200);
  return z.strictObject({ data: schema }).parse(await response.json()).data;
};
const session = async (): Promise<string> => (await send("session", "", {})).headers.get("set-cookie")!.split(";")[0];
const startOffice = async (cookie: string): Promise<OfficeBook> => parsed(await send("office/start", cookie, { channel: "direct", choice: "commute" }), officeBook);
const book = async (cookie: string): Promise<OfficeBook> => parsed(await send("office/book", cookie), officeBook);
const invite = (id: string): string => "office/invites/" + id;
const choose = (id: string, guest: string, choice: string): Promise<Response> => send(invite(id) + "/choose", guest, { choice });

it("같은 세션의 기존 도감·대표·초대·발견을 보존하고 사원 조합을 독립 집계한다", async () => {
  const [host, guest, other] = await Promise.all([session(), session(), session()]);
  const legacy = await parsed(await send("evolution/start", host, { channel: "direct" }), evolutionBook);
  expect((await send("evolution/invites/" + legacy.inviteId + "/choose", guest, { choice: "frog" })).ok).toBe(true);
  const oldBook = await parsed(await send("evolution/feature", host, { featured: "frog" }), evolutionBook);
  expect(await parsed(await send("office/book", host), z.null())).toBeNull();
  const fresh = await startOffice(host);
  expect(await startOffice(host)).toEqual(fresh);
  expect(fresh).toMatchObject({ featured: "root", branches: [{ choice: "commute", own: 1, together: 0 }] });
  expect((await send(invite(legacy.inviteId), host)).status).toBe(404);
  expect((await send("evolution/invites/" + fresh.inviteId, host)).status).toBe(404);
  expect((await choose(fresh.inviteId, host, "commute")).status).toBe(409);
  expect((await choose(fresh.inviteId, guest, "ghost")).status).toBe(400);
  expect((await send("office/feature", host, { featured: "lookout" })).status).toBe(409);
  expect(await parsed(await send(invite(fresh.inviteId) + "/open", guest, {}), officePreview)).toEqual({
    owner: false, arm: "together", choice: null, expiresAt: fresh.inviteExpiresAt,
  });
  const duplicate = await Promise.all([choose(fresh.inviteId, guest, "commute"), choose(fresh.inviteId, guest, "commute")]);
  expect(duplicate.map((response) => response.status)).toEqual([200, 200]);
  expect((await choose(fresh.inviteId, guest, "booth")).status).toBe(409);
  expect((await parsed(await send(invite(fresh.inviteId), guest), officePreview)).choice).toBe("commute");
  expect((await parsed(await send(invite(fresh.inviteId), ""), officePreview)).choice).toBeNull();
  expect((await choose(fresh.inviteId, other, "booth")).ok).toBe(true);
  expect((await book(host)).branches).toEqual([
    { choice: "booth", own: 0, together: 1 }, { choice: "commute", own: 1, together: 1 },
  ]);
  const child = await book(guest);
  expect((await choose(child.inviteId, other, "lookout")).ok).toBe(true);
  expect((await parsed(await send("office/feature", guest, { featured: "lookout" }), officeBook)).featured).toBe("lookout");
  expect(await parsed(await send("evolution/book", host), evolutionBook)).toEqual(oldBook);
});

it("사원 솔로·방문 통계를 분리하고 만료 초대를 갱신한다", async () => {
  const [host, guest] = await Promise.all([session(), session()]);
  const fresh = await startOffice(host);
  const legacy = await parsed(await send("evolution/start", host, { channel: "direct" }), evolutionBook);
  await db.pg.query("UPDATE office.evolution_players SET arm='solo' WHERE invite_id=$1", [fresh.inviteId]);
  expect((await choose(fresh.inviteId, guest, "booth")).ok).toBe(true);
  expect((await book(guest)).branches).toEqual([{ choice: "booth", together: 0, own: 1 }]);
  expect((await book(host)).branches).toEqual(fresh.branches);
  expect((await send("office/visit", host, { surface: "book" })).ok).toBe(true);
  await db.pg.query("UPDATE office.evolution_players SET invite_expires_at=0, first_seen_at=first_seen_at-$2, created_at=created_at-$2 WHERE invite_id=$1",
    [fresh.inviteId, 8 * DAY]);
  expect((await send(invite(fresh.inviteId), host)).status).toBe(410);
  const renewed = await parsed(await send("office/renew", host, {}), officeBook);
  expect(renewed.inviteId).not.toBe(fresh.inviteId);
  expect((await send(invite(fresh.inviteId), host)).status).toBe(404);
  expect((await send(invite(renewed.inviteId), host)).ok).toBe(true);
  expect((await send("evolution/invites/" + legacy.inviteId, guest)).ok).toBe(true);
  expect((await choose(renewed.inviteId, guest, "booth")).ok).toBe(true);
  const lateGuest = await session();
  expect((await choose(renewed.inviteId, lateGuest, "lookout")).ok).toBe(true);
  const metrics = readFileSync("scripts/evolution-metrics.sql", "utf8");
  expect((await db.pg.query(metrics)).rows).toEqual([]);
  await db.pg.transaction(async (tx) => {
    await tx.query("SET LOCAL search_path TO office, public");
    const hostId = (await tx.query<{ owner_id: string }>("SELECT owner_id FROM evolution_players WHERE invite_id=$1", [renewed.inviteId])).rows[0].owner_id;
    await tx.query(`UPDATE evolution_arrivals a SET opened_at=p.first_seen_at FROM evolution_players p
      WHERE a.sender_id=p.owner_id AND p.owner_id=$1`, [hostId]);
    await tx.query(`UPDATE evolution_choices c SET created_at=p.first_seen_at+$2 FROM evolution_players p
      WHERE c.sender_id=p.owner_id AND p.owner_id=$1 AND c.choice='booth'`, [hostId, 7 * DAY]);
    expect((await tx.query(metrics)).rows).toMatchObject([{
      arm: "solo", starters: 1, first_opens: 2, first_sender_replies: 1, first_sender_reply_rate: "0.500",
    }]);
    await tx.query(`UPDATE evolution_choices c SET created_at=a.opened_at FROM evolution_arrivals a
      WHERE c.sender_id=a.sender_id AND c.guest_id=a.guest_id AND c.sender_id=$1 AND c.choice='booth'`, [hostId]);
    expect((await tx.query(metrics)).rows).toMatchObject([{ first_sender_replies: 1 }]);
    await tx.query("UPDATE evolution_choices SET created_at=created_at-1 WHERE sender_id=$1 AND choice='booth'", [hostId]);
    expect((await tx.query(metrics)).rows).toMatchObject([{ first_opens: 2, first_sender_replies: 0, first_sender_reply_rate: "0.000" }]);
  });
});

it("홈 조합을 동시·반복 저장해도 한 번만 더하며 친구 솔로 발견 횟수를 보존한다", async () => {
  const [host, guest, firstTime] = await Promise.all([session(), session(), session()]);
  const root = await startOffice(host);
  await db.pg.query("UPDATE office.evolution_players SET arm='solo' WHERE invite_id=$1", [root.inviteId]);
  expect((await choose(root.inviteId, guest, "commute")).ok).toBe(true);
  const discover = (cookie: string, choice: string): Promise<Response> =>
    send("office/start", cookie, { channel: "direct", choice });
  const repeated = await Promise.all([discover(guest, "commute"), discover(guest, "commute")]);
  expect(repeated.map((response) => response.status)).toEqual([200, 200]);
  expect((await parsed(await discover(guest, "commute"), officeBook)).branches).toEqual([
    { choice: "commute", own: 2, together: 0 },
  ]);
  expect((await parsed(await discover(guest, "lookout"), officeBook)).branches).toHaveLength(2);
  const first = await parsed(await discover(firstTime, "booth"), officeBook);
  expect(first).toMatchObject({ featured: "root", branches: [{ choice: "booth", own: 1, together: 0 }] });
  expect((await discover(firstTime, "ghost")).status).toBe(400);
  expect((await send("evolution/start", firstTime, { channel: "direct", choice: "ghost" })).status).toBe(400);
});

it("조합 없는 회사원 시작은 참여·초대를 생성하지 않고 생성 중지 시 기존 조합만 다시 연다", async () => {
  const host = await session();
  const input = { channel: "direct" };
  expect((await send("office/start", host, input)).status).toBe(400);
  expect(await parsed(await send("office/book", host), z.null())).toBeNull();
  expect((await send("office/start", host, { ...input, choice: "booth" }, false)).status).toBe(503);
  expect(await parsed(await send("office/book", host), z.null())).toBeNull();
  const original = await startOffice(host);
  expect((await send("office/start", host, input)).status).toBe(400);
  expect((await send("office/start", host, { ...input, choice: "booth" }, false)).status).toBe(503);
  expect(await parsed(await send("office/start", host, { ...input, choice: "commute" }, false), officeBook)).toEqual(original);
  expect(await book(host)).toEqual(original);
});

it("열 가지 조합을 홈·친구 초대에서 발견하고 각각 대표로 저장한다", async () => {
  const choices = ["commute", "booth", "lookout", "deskpool", "switchboard", "mutecrew", "treadmill", "clockwatch", "lunchbreak", "ratrace"];
  const host = await session();
  const first = await startOffice(host);
  for (const choice of choices) {
    await parsed(await send("office/start", host, { channel: "direct", choice }), officeBook);
    const guest = await session();
    expect((await parsed(await choose(first.inviteId, guest, choice), officePreview)).choice).toBe(choice);
    expect((await parsed(await send("office/feature", host, { featured: choice }), officeBook)).featured).toBe(choice);
    expect((await book(host)).featured).toBe(choice);
  }
  expect((await book(host)).branches).toEqual([...choices].sort().map((choice) => ({ choice, own: 1, together: 1 })));
});
