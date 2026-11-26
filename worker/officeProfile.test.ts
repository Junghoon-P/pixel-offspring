import { beforeAll, afterAll, expect, it } from "vitest";
import { openLocalDatabase, type LocalDatabase } from "../scripts/localDatabase";
import { hash } from "../src/domain/engine";
import { officeProfile, scoreOfficeAnswers } from "../src/domain/officeSurvey";
import app from "./index";
import type { Env } from "./types";

const origin = "http://127.0.0.1:5173";
const path = "/api/office/profile";
const body = { answers: [0, 1, 2, 0, 1] };
let db: LocalDatabase;
let env: Env;
beforeAll(async () => {
  db = await openLocalDatabase();
  const limiter = { limit: async (): Promise<{ success: boolean }> => ({ success: true }) };
  env = { DB: db.db, LOCAL_DEV: "true", APP_ORIGIN: origin, CREATION_ENABLED: "true",
    SESSION_LIMIT: limiter, READ_LIMIT: limiter, WRITE_LIMIT: limiter };
}, 30000);
afterAll(async () => { await db?.pg.close(); });
const send = (method: string, cookie = "", data?: unknown, route = path, settings = env): Promise<Response> =>
  app.fetch(new Request(origin + route, { method, headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data) }), settings);
const session = async (): Promise<string> => (await send("POST", "", {}, "/api/session")).headers.get("set-cookie")!.split(";")[0];
const read = async (cookie = ""): Promise<unknown> => {
  const response = await send("GET", cookie);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  return (await response.json()).data;
};

it("익명이나 다른 세션은 원답을 볼 수 없고 삭제와 저장은 현재 세션에만 적용한다", async () => {
  const [owner, other] = await Promise.all([session(), session()]);
  expect(await read()).toBeNull();
  expect((await send("POST", "", body)).status).toBe(401);
  expect((await send("DELETE")).status).toBe(401);
  const saved = await send("POST", owner, body);
  expect(saved.status).toBe(200);
  const profile = officeProfile.parse((await saved.json()).data);
  expect(profile.answers).toEqual(body.answers);
  expect(profile.animal).toBe(scoreOfficeAnswers(profile.answers));
  expect(await read(owner)).toEqual(profile);
  expect(await read(other)).toBeNull();
  expect((await send("DELETE", other)).status).toBe(204);
  expect(await read(owner)).toEqual(profile);
  const officeBook = await send("POST", owner, { choice: "commute", channel: "direct" }, "/api/office/start");
  const previous = (await officeBook.json()).data;
  expect((await send("DELETE", owner)).status).toBe(204);
  expect((await send("DELETE", owner)).status).toBe(204);
  expect(await read(owner)).toBeNull();
  expect((await (await send("GET", owner, undefined, "/api/office/book")).json()).data).toEqual(previous);
});

it("동시 저장은 완전한 응답 한 건씩을 반환하고 순차 재응답은 최근 답만 남긴다", async () => {
  const owner = await session();
  const newer = { answers: [1, 2, 0, 1, 2] };
  const pending = await Promise.all([send("POST", owner, body), send("POST", owner, newer)]);
  for (const [index, response] of pending.entries()) {
    expect(response.status).toBe(200);
    expect(officeProfile.parse((await response.json()).data).answers).toEqual([body, newer][index].answers);
  }
  expect((await send("POST", owner, newer)).status).toBe(200);
  expect((await send("POST", owner, newer)).status).toBe(200);
  expect(await read(owner)).toMatchObject(newer);
  expect((await send("GET", owner, undefined, "/api/office/book")).status).toBe(200);
  expect((await (await send("GET", owner, undefined, "/api/office/book")).json()).data).toBeNull();
  const rows = await db.pg.query("SELECT answers FROM office.profiles WHERE owner_id=(SELECT id FROM sessions WHERE token_hash=$1)", [await hash(owner.split("=")[1])]);
  expect(rows.rows).toEqual([newer]);
});

it("입력·쓰기 한도·생성 중지·세션 만료를 처리하고 세션 삭제 시 원답을 정리한다", async () => {
  const owner = await session();
  const paused = { ...env, CREATION_ENABLED: "false" };
  const limited = { ...env, WRITE_LIMIT: { limit: async (): Promise<{ success: boolean }> => ({ success: false }) } };
  expect((await send("POST", owner, { ...body, animal: "turtle" })).status).toBe(400);
  expect((await send("POST", owner, { answers: [0, 1, 2, 0, 5] })).status).toBe(400);
  expect((await send("POST", owner, body, path, paused)).status).toBe(503);
  expect((await send("POST", owner, body, path, limited)).status).toBe(429);
  expect((await send("POST", owner, body)).status).toBe(200);
  expect((await send("POST", owner, body, path, paused)).status).toBe(200);
  expect((await send("POST", owner, { answers: [2, 2, 2, 2, 2] }, path, paused)).status).toBe(503);
  expect((await send("DELETE", owner, undefined, path, limited)).status).toBe(429);
  const token = await hash(owner.split("=")[1]);
  await db.pg.query("UPDATE sessions SET expires_at=0 WHERE token_hash=$1", [token]);
  expect(await read(owner)).toBeNull();
  expect((await send("POST", owner, body)).status).toBe(401);
  expect((await send("DELETE", owner)).status).toBe(401);
  const ownerId = (await db.pg.query<{ id: string }>("DELETE FROM sessions WHERE token_hash=$1 RETURNING id", [token])).rows[0].id;
  expect((await db.pg.query("SELECT * FROM office.profiles WHERE owner_id=$1", [ownerId])).rows).toEqual([]);
});
