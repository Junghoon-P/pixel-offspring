import { z } from "zod";
import { officeAnswers, officeProfile, scoreOfficeAnswers, type OfficeProfile } from "../src/domain/officeSurvey";
import { allowCreation, fail, json, limit, parseBody } from "./http";
import type { Env, Session } from "./types";

const readProfile = async (env: Env, session: Session): Promise<OfficeProfile | null> => {
  const row = await env.DB.prepare(
    `SELECT p.animal,p.answers FROM office.profiles p JOIN sessions s ON s.id=p.owner_id
    WHERE p.owner_id=$1 AND s.expires_at>$2`,
  ).bind(session.id, Date.now()).first();
  return officeProfile.nullable().parse(row);
};

const saveProfile = async (request: Request, env: Env, session: Session): Promise<Response> => {
  const { answers } = await parseBody(request, z.strictObject({ answers: officeAnswers }));
  const previous = await readProfile(env, session);
  if (previous && answers.every((value, index) => value === previous.answers[index])) return json(previous);
  allowCreation(env);
  await limit(env.WRITE_LIMIT, session.id);
  const row = await env.DB.prepare(
    `INSERT INTO office.profiles(owner_id,animal,answers)
    SELECT id,$2,$3::smallint[] FROM sessions WHERE id=$1 AND expires_at>$4
    ON CONFLICT(owner_id) DO UPDATE SET animal=EXCLUDED.animal,answers=EXCLUDED.answers
    RETURNING animal,answers`,
  ).bind(session.id, scoreOfficeAnswers(answers), answers, Date.now()).first();
  return row ? json(officeProfile.parse(row)) : fail(401, "SESSION", "이 브라우저의 관리 세션이 만료됐어요.");
};

export const officeProfileRoute = async (request: Request, env: Env, session: Session | null): Promise<Response> => {
  if (request.method === "GET") return json(session ? await readProfile(env, session) : null);
  if (!session) return fail(401, "SESSION", "이 브라우저의 관리 세션이 만료됐어요.");
  if (request.method === "POST") return saveProfile(request, env, session);
  if (request.method === "DELETE") {
    await limit(env.WRITE_LIMIT, session.id);
    await env.DB.prepare("DELETE FROM office.profiles WHERE owner_id=$1").bind(session.id).run();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }
  return fail(404, "NOT_FOUND", "요청한 경로를 찾을 수 없어요.");
};
