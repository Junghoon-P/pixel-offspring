import { z } from "zod";
import { idSchema } from "../src/shared/contracts";
import { evolutionExposure } from "../src/domain/evolution";
import { featureEvolution, readBook, recordVisit, renewEvolution, startEvolution } from "./evolutionBook";
import { chooseEvolution, openEvolution, previewEvolution } from "./evolutionInvites";
import { fail, json, limit, parseBody } from "./http";
import { SERIES, type Series } from "./evolutionSeries";
import type { Env, Session } from "./types";

export const evolutionRoute = async (
  req: Request,
  baseEnv: Env,
  pathname: string,
  session: Session | null,
  game: Series,
): Promise<Response> => {
  const path = pathname.slice(`/api/${game}`.length);
  const env = { ...baseEnv, series: SERIES[game], game };
  const invite = /^\/invites\/([^/]+)(?:\/(open|choose))?$/.exec(path);
  const id = invite ? idSchema.parse(invite[1]) : null;
  if (req.method === "GET" && path === "/book")
    return json(session ? await readBook(env, session.id) : null);
  if (req.method === "GET" && id && !invite?.[2]) return previewEvolution(env, id, session?.id);
  if (req.method !== "POST") return fail(404, "NOT_FOUND", "요청한 경로를 찾을 수 없어요.");
  if (path === "/visit") {
    const { surface, firstView } = await parseBody(
      req,
      z.strictObject({
        surface: z.enum(["home", "book", "invite"]),
        firstView: evolutionExposure.optional(),
      }),
    );
    if (session) {
      await limit(env.WRITE_LIMIT, `${game}-visit:${session.id}`);
      await recordVisit(env, session, surface === "book", firstView);
    }
    return json({ accepted: true });
  }
  if (!session) return fail(401, "SESSION", "이 브라우저의 관리 세션이 만료됐어요. 다시 시도해 주세요.");
  if (path === "/start") return startEvolution(req, env, session);
  if (path === "/feature") return featureEvolution(req, env, session);
  if (id && invite?.[2] === "choose") return chooseEvolution(req, env, session, id);
  await parseBody(req, z.strictObject({}));
  if (path === "/renew") return renewEvolution(env, session);
  if (id && invite?.[2] === "open") return openEvolution(env, session, id);
  return fail(404, "NOT_FOUND", "요청한 경로를 찾을 수 없어요.");
};
