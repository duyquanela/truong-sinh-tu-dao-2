import crypto from "node:crypto";
import type { Context } from "@netlify/functions";

export const SESSION_MAX_AGE_SEC = 365 * 24 * 3600;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const API_SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...API_SECURITY_HEADERS, ...(extraHeaders ?? {}) },
  });
}

export function getSessionSecret(): string | null {
  const secret = Netlify.env.get("GAME_SESSION_SECRET");
  if (!secret || secret.length < 32) return null;
  return secret;
}

export function hashIp(ip: string | undefined, secret: string): string | null {
  if (!ip) return null;
  return crypto.createHmac("sha256", secret).update(`tstd:ip:${ip}`).digest("hex");
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function cryptoRandomFloat(): number {
  const buf = crypto.randomBytes(4);
  return buf.readUInt32BE(0) / 4294967296;
}

export function generateTransferCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(12);
  let out = "TSTD-";
  for (let i = 0; i < 12; i++) {
    if (i === 4 || i === 8) out += "-";
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function signSession(playerId: string, issuedAtSec: number, secret: string): string {
  const payload = `v2.${playerId}.${issuedAtSec}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(
  token: string | undefined,
  secret: string
): { valid: true; playerId: string } | { valid: false; reason: string } {
  if (!token) return { valid: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v2") return { valid: false, reason: "malformed" };

  const [, playerId, issuedAtRaw, sig] = parts;
  if (!UUID_RE.test(playerId)) return { valid: false, reason: "invalid_uuid" };
  const issuedAt = Number(issuedAtRaw);
  if (!Number.isInteger(issuedAt) || issuedAt <= 0) return { valid: false, reason: "invalid_ts" };

  const payload = `v2.${playerId}.${issuedAtRaw}`;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "bad_signature" };
  }

  return { valid: true, playerId: playerId.toLowerCase() };
}

export function verifySameOriginAndCsrf(req: Request): Response | null {
  const reqUrl = new URL(req.url);
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return jsonResponse({ ok: false, error: "forbidden_origin" }, 403);
  }
  const origin = req.headers.get("origin");
  if (origin && origin !== reqUrl.origin) {
    return jsonResponse({ ok: false, error: "forbidden_origin" }, 403);
  }
  if (req.headers.get("x-requested-with") !== "TSTD-Client") {
    return jsonResponse({ ok: false, error: "missing_client_header" }, 403);
  }
  return null;
}

export function setSessionCookie(context: Context, reqUrl: URL, playerId: string, nowSec: number, secret: string): void {
  const isHttps = reqUrl.protocol === "https:";
  const cookieName = isHttps ? "__Host-tstd_sid" : "tstd_sid";
  const token = signSession(playerId, nowSec, secret);
  context.cookies.set({
    name: cookieName,
    value: token,
    httpOnly: true,
    secure: isHttps,
    sameSite: "Strict",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export function getCookieName(reqUrl: URL): string {
  return reqUrl.protocol === "https:" ? "__Host-tstd_sid" : "tstd_sid";
}

export async function logAudit(
  client: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
  playerId: string | null,
  eventType: string,
  ipHash: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  try {
    await client.query(
      `INSERT INTO tstd_security_audit (player_id, event_type, ip_hash, details)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [playerId, eventType, ipHash, JSON.stringify(details)]
    );
  } catch {
    // Never crash game response due to audit write failure
  }
}
