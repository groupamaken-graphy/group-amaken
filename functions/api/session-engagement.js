import sessionKeys from "../session-keys.json" with { type: "json" };

const SESSION_KEYS = new Set(sessionKeys);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SESSION_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESPONSE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

function respond(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: RESPONSE_HEADERS });
}

function validOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try {
    const fetchSite = request.headers.get("Sec-Fetch-Site");
    return new URL(origin).origin === new URL(request.url).origin && (!fetchSite || fetchSite === "same-origin");
  } catch {
    return false;
  }
}

function validVisitorId(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

async function getSummary(db, visitorId) {
  const { results = [] } = await db.prepare(`
    SELECT registry.session_key AS sessionKey,
      COALESCE(SUM(reactions.liked), 0) AS likes,
      COALESCE(SUM(reactions.shared), 0) AS shares,
      COALESCE(MAX(CASE WHEN reactions.visitor_id = ? THEN reactions.liked ELSE 0 END), 0) AS viewerLiked,
      COALESCE(MAX(CASE WHEN reactions.visitor_id = ? THEN reactions.shared ELSE 0 END), 0) AS viewerShared
    FROM public_session_registry AS registry
    LEFT JOIN public_session_reactions AS reactions
      ON reactions.session_key = registry.session_key
    WHERE registry.active = 1
    GROUP BY registry.session_key
    ORDER BY registry.session_key
  `).bind(visitorId, visitorId).all();

  return results.map((row) => ({
    key: row.sessionKey,
    likes: Number(row.likes) || 0,
    shares: Number(row.shares) || 0,
    liked: Number(row.viewerLiked) === 1,
    shared: Number(row.viewerShared) === 1
  }));
}

async function getOne(db, sessionKey, visitorId) {
  const row = await db.prepare(`
    SELECT session_key AS sessionKey,
      COALESCE(SUM(liked), 0) AS likes,
      COALESCE(SUM(shared), 0) AS shares,
      COALESCE(MAX(CASE WHEN visitor_id = ? THEN liked ELSE 0 END), 0) AS viewerLiked,
      COALESCE(MAX(CASE WHEN visitor_id = ? THEN shared ELSE 0 END), 0) AS viewerShared
    FROM public_session_reactions
    WHERE session_key = ?
    GROUP BY session_key
  `).bind(visitorId, visitorId, sessionKey).first();

  return {
    key: sessionKey,
    likes: Number(row?.likes) || 0,
    shares: Number(row?.shares) || 0,
    liked: Number(row?.viewerLiked) === 1,
    shared: Number(row?.viewerShared) === 1
  };
}

export async function onRequestPost({ request, env }) {
  if (!validOrigin(request)) return respond({ error: "origin_not_allowed" }, 403);
  if (Number(request.headers.get("Content-Length") || 0) > 2048) return respond({ error: "request_too_large" }, 413);
  if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) {
    return respond({ error: "json_required" }, 415);
  }
  if (!env?.DB) return respond({ error: "engagement_unavailable" }, 503);

  let input;
  try {
    const body = await request.text();
    if (body.length > 2048) return respond({ error: "request_too_large" }, 413);
    input = JSON.parse(body);
  } catch {
    return respond({ error: "invalid_json" }, 400);
  }

  const visitorId = input?.visitorId;
  const action = input?.action;
  if (!validVisitorId(visitorId)) return respond({ error: "invalid_visitor_id" }, 400);

  try {
    if (action === "summary") {
      return respond({ sessions: await getSummary(env.DB, visitorId) });
    }

    const sessionKey = input?.key;
    if (typeof sessionKey !== "string" || sessionKey.length > 100 || !SESSION_KEY_PATTERN.test(sessionKey)) {
      return respond({ error: "invalid_session" }, 400);
    }
    if (!SESSION_KEYS.has(sessionKey)) return respond({ error: "session_not_found" }, 404);
    const allowed = await env.DB.prepare(
      "SELECT 1 AS allowed FROM public_session_registry WHERE session_key = ? AND active = 1 LIMIT 1"
    ).bind(sessionKey).first();
    if (!allowed) return respond({ error: "session_not_found" }, 404);

    if (action === "like") {
      if (typeof input.liked !== "boolean") return respond({ error: "liked_must_be_boolean" }, 400);
      await env.DB.prepare(`
        INSERT INTO public_session_reactions
          (session_key, visitor_id, liked, shared, created_at, updated_at)
        VALUES (?, ?, ?, 0, unixepoch(), unixepoch())
        ON CONFLICT(session_key, visitor_id) DO UPDATE SET
          liked = excluded.liked,
          updated_at = excluded.updated_at
      `).bind(sessionKey, visitorId, input.liked ? 1 : 0).run();
    } else if (action === "share") {
      await env.DB.prepare(`
        INSERT INTO public_session_reactions
          (session_key, visitor_id, liked, shared, created_at, updated_at)
        VALUES (?, ?, 0, 1, unixepoch(), unixepoch())
        ON CONFLICT(session_key, visitor_id) DO UPDATE SET
          shared = 1,
          updated_at = excluded.updated_at
      `).bind(sessionKey, visitorId).run();
    } else {
      return respond({ error: "unsupported_action" }, 400);
    }

    return respond({ session: await getOne(env.DB, sessionKey, visitorId) });
  } catch {
    return respond({ error: "engagement_unavailable" }, 503);
  }
}
