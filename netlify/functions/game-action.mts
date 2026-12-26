import crypto from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import {
  generateTransferCode,
  getCookieName,
  getSessionSecret,
  hashIp,
  jsonResponse,
  logAudit,
  setSessionCookie,
  sha256Hex,
  verifySameOriginAndCsrf,
  verifySession,
} from "./_shared/security.mts";
import {
  advanceServerSimulation,
  createInitialServerState,
  executeServerAction,
  type ServerGameState,
} from "./_shared/game-core.mts";

const db = getDatabase();
const TRANSFER_TTL_MIN = 10;

export default async (req: Request, context: Context): Promise<Response> => {
  const secret = getSessionSecret();
  if (!secret) {
    console.error("GAME_SESSION_SECRET is missing or shorter than 32 characters.");
    return jsonResponse({ ok: false, error: "server_not_configured" }, 503);
  }

  const csrfErr = verifySameOriginAndCsrf(req);
  if (csrfErr) return csrfErr;

  let body: { action?: unknown; payload?: unknown } = {};
  try {
    body = (await req.json()) as { action?: unknown; payload?: unknown };
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }

  const action = typeof body.action === "string" ? body.action.trim() : "sync";
  const payload =
    body.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : {};

  const reqUrl = new URL(req.url);
  const ipHash = hashIp(context.ip, secret);
  const rawCookie = context.cookies.get(getCookieName(reqUrl));
  const verified = verifySession(rawCookie, secret);

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    // Special action: claim a one-time transfer code to link this device to an existing server account
    if (action === "transfer_claim") {
      // Anti-brute-force lockout: max 5 failed transfer attempts per IP hash in 15 minutes
      if (ipHash) {
        const { rows: failRows } = await client.query(
          `SELECT COUNT(*)::INT AS cnt
           FROM tstd_security_audit
           WHERE ip_hash = $1
             AND event_type = 'invalid_transfer_code'
             AND created_at > NOW() - INTERVAL '15 minutes'`,
          [ipHash]
        );
        if (failRows.length > 0 && Number((failRows[0] as { cnt: number }).cnt) >= 5) {
          await client.query("ROLLBACK");
          return jsonResponse({ ok: false, msg: "Nhập sai mã quá nhiều lần. Vui lòng thử lại sau 15 phút." }, 429);
        }
      }

      const rawCode = String(payload.code ?? "").trim().toUpperCase();
      if (!/^TSTD-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rawCode)) {
        await client.query("ROLLBACK");
        return jsonResponse({ ok: false, msg: "Mã chuyển thiết bị không đúng định dạng TSTD-XXXX-XXXX-XXXX." }, 400);
      }
      const codeHash = sha256Hex(rawCode);
      await client.query("SELECT set_config('app.transfer_code_hash', $1, true)", [codeHash]);
      const { rows: codeRows } = await client.query(
        `SELECT player_id, expires_at, used_at, NOW() AS server_now
         FROM tstd_transfer_codes
         WHERE code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );
      if (codeRows.length !== 1) {
        await logAudit(client, null, "invalid_transfer_code", ipHash, {});
        await client.query("COMMIT");
        return jsonResponse({ ok: false, msg: "Mã chuyển thiết bị không tồn tại hoặc đã hết hạn." }, 404);
      }
      const row = codeRows[0] as { player_id: string; expires_at: Date; used_at: Date | null; server_now: Date };
      if (row.used_at || new Date(row.expires_at).getTime() < new Date(row.server_now).getTime()) {
        await client.query("ROLLBACK");
        return jsonResponse({ ok: false, msg: "Mã chuyển thiết bị đã được sử dụng hoặc hết hạn." }, 410);
      }
      await client.query("UPDATE tstd_transfer_codes SET used_at = NOW() WHERE code_hash = $1", [codeHash]);

      const targetPlayerId = row.player_id;
      await client.query("SELECT set_config('app.current_player_id', $1, true)", [targetPlayerId]);
      const { rows: pRows } = await client.query(
        `SELECT state_json, FLOOR(EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT AS server_now_ms
         FROM tstd_players WHERE player_id = $1 FOR UPDATE`,
        [targetPlayerId]
      );
      await logAudit(client, targetPlayerId, "transfer_claimed", ipHash, {});
      await client.query("COMMIT");

      const serverNowMs = Number((pRows[0] as { server_now_ms: string }).server_now_ms);
      setSessionCookie(context, reqUrl, targetPlayerId, Math.floor(serverNowMs / 1000), secret);
      return jsonResponse({
        ok: true,
        authoritative: true,
        serverNowMs,
        state: (pRows[0] as { state_json: ServerGameState }).state_json,
        msg: "Đã liên kết tài khoản tu hành thành công trên thiết bị này!",
      });
    }

    let playerId: string;
    let needSetCookie = false;
    if (verified.valid) {
      playerId = verified.playerId;
    } else {
      playerId = crypto.randomUUID();
      needSetCookie = true;
      if (verified.reason !== "missing") {
        await logAudit(client, null, "invalid_session_cookie", ipHash, { reason: verified.reason });
      }
    }

    await client.query("SELECT set_config('app.current_player_id', $1, true)", [playerId]);

    const initialJson = JSON.stringify(createInitialServerState());
    await client.query(
      `INSERT INTO tstd_players (player_id, state_json)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (player_id) DO NOTHING`,
      [playerId, initialJson]
    );

    const { rows } = await client.query(
      `SELECT
         state_json,
         state_version,
         FLOOR(EXTRACT(EPOCH FROM last_tick_at) * 1000)::BIGINT AS last_tick_ms,
         FLOOR(EXTRACT(EPOCH FROM last_seen_at) * 1000)::BIGINT AS last_seen_ms,
         FLOOR(EXTRACT(EPOCH FROM last_breath_at) * 1000)::BIGINT AS last_breath_ms,
         FLOOR(EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT AS server_now_ms
       FROM tstd_players
       WHERE player_id = $1
       FOR UPDATE`,
      [playerId]
    );

    if (rows.length !== 1) {
      await client.query("ROLLBACK");
      return jsonResponse({ ok: false, error: "state_unavailable" }, 500);
    }

    const row = rows[0] as {
      state_json: ServerGameState;
      state_version: string | number;
      last_tick_ms: string | number;
      last_seen_ms: string | number;
      last_breath_ms: string | number | null;
      server_now_ms: string | number;
    };

    const serverNowMs = Number(row.server_now_ms);
    const lastTickMs = Number(row.last_tick_ms);
    const lastSeenMs = Number(row.last_seen_ms);
    const lastBreathMs = row.last_breath_ms !== null ? Number(row.last_breath_ms) : null;
    const state = row.state_json;

    // 1. Always advance server simulation strictly by authoritative DB clock
    const rawDeltaSec = Math.max(0, (serverNowMs - lastTickMs) / 1000);
    const stepRes = advanceServerSimulation(state, rawDeltaSec, serverNowMs);

    // 2. Special action: generate one-time expiring transfer code (10 minutes)
    if (action === "transfer_create") {
      const code = generateTransferCode();
      const codeHash = sha256Hex(code);
      await client.query(
        `INSERT INTO tstd_transfer_codes (code_hash, player_id, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '${TRANSFER_TTL_MIN} minutes')`,
        [codeHash, playerId]
      );
      await logAudit(client, playerId, "transfer_created", ipHash, {});
      await client.query(
        `UPDATE tstd_players
         SET state_json = $2::jsonb,
             state_version = state_version + 1,
             realm_step = $3,
             highest_step = $4,
             dao_fruits = $5,
             last_tick_at = NOW(),
             last_seen_at = NOW(),
             updated_at = NOW()
         WHERE player_id = $1`,
        [playerId, JSON.stringify(state), state.s, Math.max(state.highestS, state.s), state.daoFruits]
      );
      await client.query("COMMIT");
      if (needSetCookie) setSessionCookie(context, reqUrl, playerId, Math.floor(serverNowMs / 1000), secret);
      return jsonResponse({
        ok: true,
        authoritative: true,
        serverNowMs,
        state,
        transferCode: code,
        expiresMinutes: TRANSFER_TTL_MIN,
      });
    }

    // 3. Execute whitelisted player action (ignoring any client-supplied numbers/resources)
    const actionRes = executeServerAction(state, action, payload, serverNowMs, lastBreathMs);
    if (!actionRes.ok) {
      await client.query("ROLLBACK");
      return jsonResponse({ ok: false, msg: actionRes.msg ?? "Không thể thực hiện hành động.", data: actionRes.data }, 400);
    }

    await client.query(
      `UPDATE tstd_players
       SET state_json = $2::jsonb,
           state_version = state_version + 1,
           realm_step = $3,
           highest_step = $4,
           dao_fruits = $5,
           last_tick_at = NOW(),
           last_seen_at = NOW(),
           last_breath_at = CASE WHEN $6 THEN NOW() ELSE last_breath_at END,
           updated_at = NOW()
       WHERE player_id = $1`,
      [
        playerId,
        JSON.stringify(state),
        state.s,
        Math.max(state.highestS, state.s),
        state.daoFruits,
        actionRes.updateBreathTs === true,
      ]
    );

    await client.query("COMMIT");

    if (needSetCookie) {
      setSessionCookie(context, reqUrl, playerId, Math.floor(serverNowMs / 1000), secret);
    }

    const rawAwaySec = Math.max(0, (serverNowMs - lastSeenMs) / 1000);
    const offlineSummary =
      action === "sync" && rawAwaySec >= 60 && stepRes.deltaYears > 0
        ? {
            realSeconds: stepRes.deltaSec,
            wasCapped: stepRes.wasCapped,
            years: stepRes.deltaYears,
            qiGain: stepRes.qiGain,
            essenceGain: Math.floor(stepRes.essenceGain),
          }
        : null;

    return jsonResponse({
      ok: true,
      authoritative: true,
      serverNowMs,
      state,
      actionResult: actionRes.data ?? null,
      offlineSummary,
      focusCompleted: stepRes.focusCompleted,
      lifespanEnded: stepRes.lifespanEnded,
    });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("game-action error:", err);
    return jsonResponse({ ok: false, error: "internal_error" }, 500);
  } finally {
    client.release();
  }
};

export const config: Config = {
  path: "/api/game",
  method: ["POST"],
  rateLimit: {
    action: "rate_limit",
    aggregateBy: ["ip", "domain"],
    windowSize: 60,
    windowLimit: 60,
  },
};
