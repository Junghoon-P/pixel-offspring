import { z } from "zod";
import { evolutionChannel } from "../src/domain/evolution";
import type {
  EvolutionArm,
  EvolutionBook,
  EvolutionChannel,
  EvolutionFeature,
  EvolutionExposure,
} from "../src/domain/evolution";
import { officeChoice, type OfficeBook, type OfficeChoice, type OfficeFeature } from "../src/domain/office";
import type { Statement } from "./database";
import type { SeriesEnv } from "./evolutionSeries";
import { allowCreation, fail, json, limit, parseBody } from "./http";
import { DAY, type Session } from "./types";

interface BookRow {
  invite_id: string;
  invite_expires_at: number;
  featured: EvolutionFeature | OfficeFeature;
}
export const assignArm = (channel: EvolutionChannel): EvolutionArm =>
  channel === "direct" || crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0 ? "together" : "solo";
export const inviteDeadline = (session: Session, now: number): number => Math.min(session.expires_at, now + 30 * DAY);
export const readBook = async (env: SeriesEnv, owner: string): Promise<EvolutionBook | OfficeBook | null> => {
  const row = await env.DB.prepare(
    `SELECT invite_id,invite_expires_at,featured FROM ${env.series.schema}.evolution_players WHERE owner_id=$1`,
  )
    .bind(owner)
    .first<BookRow>();
  if (!row) return null;
  const found = await env.DB.prepare(
    `SELECT choice,own,together FROM ${env.series.schema}.evolution_discoveries WHERE owner_id=$1 ORDER BY choice`,
  )
    .bind(owner)
    .all<(EvolutionBook | OfficeBook)["branches"][number]>();
  const branches = found.results;
  const featured = branches.some((branch) => branch.choice === row.featured) ? row.featured : "root";
  return env.series.book.parse({ inviteId: row.invite_id, inviteExpiresAt: row.invite_expires_at, featured, branches });
};
const homeDiscovery = (env: SeriesEnv, session: Session, choice: OfficeChoice, now: number): Statement =>
  env.DB.prepare(
    `INSERT INTO office.evolution_discoveries AS d(owner_id,choice,own,together,from_home)
    SELECT p.owner_id,$2,1,0,true FROM office.evolution_players p JOIN sessions s ON s.id=p.owner_id
    WHERE p.owner_id=$1 AND s.expires_at>$3
    ON CONFLICT(owner_id,choice) DO UPDATE SET own=d.own+1,from_home=true WHERE NOT d.from_home`,
  ).bind(session.id, choice, now);
const previouslyDiscovered = async (env: SeriesEnv, owner: string, choice: OfficeChoice): Promise<boolean> =>
  Boolean(await env.DB.prepare(
    "SELECT 1 FROM office.evolution_discoveries WHERE owner_id=$1 AND choice=$2 AND from_home",
  ).bind(owner, choice).first());
export const startEvolution = async (req: Request, env: SeriesEnv, session: Session): Promise<Response> => {
  const input = z.strictObject({ channel: evolutionChannel });
  const { channel, choice } = env.game === "office"
    ? await parseBody(req, input.extend({ choice: officeChoice }))
    : { ...await parseBody(req, input), choice: undefined };
  if (!choice || await previouslyDiscovered(env, session.id, choice)) {
    const previous = await readBook(env, session.id);
    if (previous) return json(previous);
  }
  allowCreation(env);
  await limit(env.WRITE_LIMIT, session.id);
  const now = Date.now();
  const create = env.DB.prepare(
    `INSERT INTO ${env.series.schema}.evolution_players(owner_id,invite_id,invite_expires_at,arm,channel,entry,created_at)
    SELECT id,$2,$3,$4,$5,'home',$6 FROM sessions WHERE id=$1 AND expires_at>$6 ON CONFLICT(owner_id) DO NOTHING`,
  ).bind(session.id, crypto.randomUUID(), inviteDeadline(session, now), assignArm(channel), channel, now);
  if (choice) await env.DB.batch([create, homeDiscovery(env, session, choice, now)]);
  else await create.run();
  const stored = await readBook(env, session.id);
  return stored ? json(stored) : fail(410, "GONE", "보관 기간이 끝났어요.");
};
export const featureEvolution = async (req: Request, env: SeriesEnv, session: Session): Promise<Response> => {
  const { featured } = await parseBody(req, z.strictObject({ featured: env.series.feature }));
  const book = await readBook(env, session.id);
  if (!book) return fail(404, "BOOK", "먼저 두 생물을 조합해 주세요.");
  if (featured !== "root" && !book.branches.some((branch) => branch.choice === featured))
    return fail(409, "UNDISCOVERED", "도감에서 발견한 생물을 골라 주세요.");
  await limit(env.WRITE_LIMIT, session.id);
  await env.DB.prepare(`UPDATE ${env.series.schema}.evolution_players SET featured=$1 WHERE owner_id=$2`).bind(featured, session.id).run();
  return json({ ...book, featured });
};
export const renewEvolution = async (env: SeriesEnv, session: Session): Promise<Response> => {
  const current = await readBook(env, session.id);
  if (!current) return fail(404, "BOOK", "먼저 두 생물을 조합해 주세요.");
  const now = Date.now();
  if (current.inviteExpiresAt > now) return json(current);
  allowCreation(env);
  await limit(env.WRITE_LIMIT, session.id);
  await env.DB.prepare(
    `UPDATE ${env.series.schema}.evolution_players SET invite_id=$1,invite_expires_at=$2 WHERE owner_id=$3 AND invite_expires_at<=$4`,
  )
    .bind(crypto.randomUUID(), inviteDeadline(session, now), session.id, now)
    .run();
  return json(await readBook(env, session.id));
};
export const recordVisit = async (
  env: SeriesEnv,
  session: Session,
  bookVisible = false,
  exposure?: EvolutionExposure,
): Promise<void> => {
  const now = Date.now();
  const firstSeen = `CASE WHEN entry='home' AND $3 AND ($4::text IS NULL OR invite_id=$4)
    THEN LEAST(first_seen_at, GREATEST(created_at,LEAST($1::double precision,$5::double precision)))
    ELSE first_seen_at END`;
  const eligibleReturn = `returned_at IS NULL AND
    (CASE WHEN entry='home' THEN (${firstSeen}) ELSE created_at END) BETWEEN $6 AND $7`;
  await env.DB.prepare(
    `UPDATE ${env.series.schema}.evolution_players SET
    first_seen_at=(${firstSeen}),
    returned_at=CASE WHEN ${eligibleReturn} THEN $1 ELSE returned_at END
    WHERE owner_id=$2 AND (first_seen_at IS DISTINCT FROM (${firstSeen}) OR (${eligibleReturn}))`,
  )
    .bind(
      now,
      session.id,
      bookVisible || Boolean(exposure),
      exposure?.inviteId ?? null,
      exposure?.at ?? now,
      now - 7 * DAY,
      now - DAY,
    )
    .run();
};
