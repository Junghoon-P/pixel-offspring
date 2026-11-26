import { z } from "zod";
import {
  type EvolutionArm,
  type EvolutionChannel,
  type EvolutionChoice,
  type EvolutionPreview,
} from "../src/domain/evolution";
import type { OfficeChoice, OfficePreview } from "../src/domain/office";
import type { SeriesEnv } from "./evolutionSeries";
import { assignArm, inviteDeadline, recordVisit } from "./evolutionBook";
import { allowCreation, fail, json, limit, parseBody } from "./http";
import type { Statement } from "./database";
import type { Session } from "./types";

interface InviteRow {
  owner_id: string;
  arm: EvolutionArm;
  channel: EvolutionChannel;
  invite_expires_at: number;
  live_until: number;
  choice: EvolutionChoice | OfficeChoice | null;
}
const readInvite = async (env: SeriesEnv, id: string, viewer?: string): Promise<InviteRow> => {
  const row = await env.DB.prepare(
    `SELECT p.owner_id,p.arm,p.channel,p.invite_expires_at,s.expires_at AS live_until,c.choice
    FROM ${env.series.schema}.evolution_players p JOIN sessions s ON s.id=p.owner_id
    LEFT JOIN ${env.series.schema}.evolution_choices c ON c.sender_id=p.owner_id AND c.guest_id=$2 WHERE p.invite_id=$1`,
  )
    .bind(id, viewer ?? null)
    .first<InviteRow>();
  if (!row) return fail(404, "INVITE", "이 초대를 찾을 수 없어요.");
  if (Math.min(row.invite_expires_at, row.live_until) <= Date.now())
    return fail(410, "GONE", "이 초대의 보관 기간이 끝났어요.");
  return row;
};
const preview = (env: SeriesEnv, row: InviteRow, viewer?: string): EvolutionPreview | OfficePreview => env.series.preview.parse({
  arm: row.arm,
  owner: row.owner_id === viewer,
  choice: row.choice,
  expiresAt: row.invite_expires_at,
});
export const previewEvolution = async (env: SeriesEnv, id: string, viewer?: string): Promise<Response> =>
  json(preview(env, await readInvite(env, id, viewer), viewer));
const activeSender = (env: SeriesEnv): string => `FROM ${env.series.schema}.evolution_players p JOIN sessions s ON s.id=p.owner_id
  JOIN sessions g ON g.id=$2 WHERE p.invite_id=$1 AND p.owner_id<>g.id AND
  LEAST(s.expires_at,g.expires_at,p.invite_expires_at)>$3`;
// Keep only the discovery count in each owner's book when the other session expires.
const saveChoice = (env: SeriesEnv): string => `WITH added AS (
  INSERT INTO ${env.series.schema}.evolution_choices(sender_id,guest_id,choice,created_at)
  SELECT p.owner_id,g.id,$4,$3 ${activeSender(env)} AND p.owner_id=$5
  ON CONFLICT(sender_id,guest_id) DO NOTHING RETURNING sender_id,guest_id,choice
), entries AS (
  SELECT c.guest_id AS owner_id,c.choice,(p.arm='solo')::int AS own,(p.arm='together')::int AS together
  FROM added c JOIN ${env.series.schema}.evolution_players p ON p.owner_id=c.sender_id
  UNION ALL
  SELECT c.sender_id,c.choice,0,1 FROM added c JOIN ${env.series.schema}.evolution_players p ON p.owner_id=c.sender_id WHERE p.arm='together'
)
INSERT INTO ${env.series.schema}.evolution_discoveries(owner_id,choice,own,together)
SELECT owner_id,choice,own,together FROM entries ORDER BY owner_id,choice
ON CONFLICT(owner_id,choice) DO UPDATE SET own=evolution_discoveries.own+EXCLUDED.own,
  together=evolution_discoveries.together+EXCLUDED.together`;
const arrivalStatement = (env: SeriesEnv, id: string, guest: string, now: number): Statement =>
  env.DB.prepare(
    `INSERT INTO ${env.series.schema}.evolution_arrivals(guest_id,sender_id,opened_at)
    SELECT g.id,p.owner_id,$3 ${activeSender(env)} AND NOT EXISTS(SELECT 1 FROM ${env.series.schema}.evolution_players WHERE owner_id=$2)
    ON CONFLICT(guest_id) DO NOTHING`,
  ).bind(id, guest, now);
export const openEvolution = async (env: SeriesEnv, session: Session, id: string): Promise<Response> => {
  const row = await readInvite(env, id, session.id);
  if (row.owner_id !== session.id) {
    await limit(env.WRITE_LIMIT, `${env.game}-open:${session.id}`);
    await arrivalStatement(env, id, session.id, Date.now()).run();
  }
  await recordVisit(env, session);
  return json(preview(env, row, session.id));
};
const writeChoice = async (
  env: SeriesEnv,
  id: string,
  session: Session,
  row: InviteRow,
  choice: EvolutionChoice | OfficeChoice,
): Promise<void> => {
  const now = Date.now();
  // First exposure owns acquisition credit even when the guest finishes via a different invitation.
  const source = `COALESCE((SELECT fp.channel FROM ${env.series.schema}.evolution_arrivals v JOIN ${env.series.schema}.evolution_players fp ON fp.owner_id=v.sender_id
    WHERE v.guest_id=$2),p.channel)`;
  const randomized = assignArm("kakao");
  await env.DB.batch([
    arrivalStatement(env, id, session.id, now),
    env.DB.prepare(
      `INSERT INTO ${env.series.schema}.evolution_players(owner_id,invite_id,invite_expires_at,arm,channel,entry,created_at)
      SELECT g.id,$4,$5,CASE WHEN ${source}='direct' THEN 'together' ELSE $6 END,${source},'invite',$3
      ${activeSender(env)} ON CONFLICT(owner_id) DO NOTHING`,
    ).bind(id, session.id, now, crypto.randomUUID(), inviteDeadline(session, now), randomized),
    env.DB.prepare(saveChoice(env)).bind(id, session.id, now, choice, row.owner_id),
  ]);
};
export const chooseEvolution = async (req: Request, env: SeriesEnv, session: Session, id: string): Promise<Response> => {
  const { choice } = await parseBody(req, z.strictObject({ choice: env.series.choice }));
  const initial = await readInvite(env, id, session.id);
  if (initial.owner_id === session.id) return fail(409, "SELF", "이 링크를 친구에게 보내 주세요.");
  if (!initial.choice) {
    allowCreation(env);
    await limit(env.WRITE_LIMIT, session.id);
    await writeChoice(env, id, session, initial, choice);
  }
  const final = initial.choice ? initial : await readInvite(env, id, session.id);
  if (final.choice !== choice) return fail(409, "CHOSEN", "이미 고른 진화가 있어요. 다시 열어 확인해 주세요.");
  return json(preview(env, final, session.id));
};
