import { createHash, timingSafeEqual } from "node:crypto";

import type { SeamlessAuthMessagingOptions } from "@seamless-auth/nextjs";

/*
 * A messaging transport for `seamless verify`, the conformance suite that drives
 * this starter in a browser. Instead of sending a code or a magic link, it holds
 * the latest one per recipient so the suite can read it back from
 * /api/verify-capture/<recipient>.
 *
 * It is on only when SEAMLESS_VERIFY_CAPTURE is "true", which nothing but the
 * conformance stack sets, and the route answers only a request that carries
 * `Authorization: Bearer <SEAMLESS_VERIFY_CAPTURE_TOKEN>`. That is a token of its
 * own rather than SEAMLESS_SERVICE_TOKEN, so the adapter's signing secret never
 * travels in a request header. Whoever holds it can read sign-in codes, so never
 * set the flag on a deployment.
 */

type Env = Record<string, string | undefined>;

export function captureEnabled(env: Env = process.env): boolean {
  return env.SEAMLESS_VERIFY_CAPTURE === "true";
}

// Short enough to guess is the same as no token at all.
const MIN_CAPTURE_TOKEN_LENGTH = 32;

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

// Compared as SHA-256 digests so both buffers have the same length, which
// timingSafeEqual requires, and the comparison time says nothing about the token.
export function captureReadAuthorized(
  request: Request,
  env: Env = process.env,
): boolean {
  const captureToken = env.SEAMLESS_VERIFY_CAPTURE_TOKEN?.trim() ?? "";
  if (captureToken.length < MIN_CAPTURE_TOKEN_LENGTH) return false;

  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;

  return timingSafeEqual(digest(match[1].trim()), digest(captureToken));
}

export interface CapturedMessage {
  token: string;
  magicLinkUrl?: string;
}

// On globalThis because each route is its own bundle: the /auth handler that
// captures a code and the route that reads it back would otherwise get separate
// copies of a module-scoped map.
const STORE = Symbol.for("seamless.verify.capture");

function store(): Map<string, CapturedMessage> {
  const holder = globalThis as { [STORE]?: Map<string, CapturedMessage> };
  holder[STORE] ??= new Map();
  return holder[STORE];
}

export function readCaptured(recipient: string): CapturedMessage | null {
  return store().get(recipient) ?? null;
}

export const captureMessaging: SeamlessAuthMessagingOptions = {
  handlers: {
    sendOtpEmail: async ({ to, token }) => {
      store().set(to, { token: String(token) });
      return { accepted: true, provider: "capture", channel: "email" };
    },
    sendOtpSms: async ({ to, token }) => {
      store().set(to, { token: String(token) });
      return { accepted: true, provider: "capture", channel: "sms" };
    },
    sendMagicLinkEmail: async ({ to, token, magicLinkUrl }) => {
      // The token is optional on the wire; the link always carries it.
      const linkToken =
        token ?? new URL(magicLinkUrl).searchParams.get("token") ?? "";
      store().set(to, { token: linkToken, magicLinkUrl });
      return { accepted: true, provider: "capture", channel: "email" };
    },
  },
};
