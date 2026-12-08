export type ApiUrlResult =
  { ok: true; url: string } | { ok: false; message: string };

export const MISSING_API_URL_MESSAGE =
  "EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env and point it at the companion API.";

/**
 * Hosts a development build may reach over plain http: the simulator's
 * loopback, the Android emulator's alias for the host machine (10.0.2.2, which
 * the 10/8 range covers), and private LAN addresses for a physical device on
 * the same network. Anything else carries bearer tokens, so it must be https.
 */
export function isLocalDevelopmentHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "[::1]") return true;

  const octets = host.split(".");
  if (octets.length !== 4 || !octets.every((o) => /^\d{1,3}$/.test(o))) {
    return false;
  }
  const numbers = octets.map(Number);
  if (numbers.some((o) => o > 255)) return false;
  const [a, b] = numbers;

  return (
    a === 127 ||
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/**
 * Validates the companion API origin. Pure, so the rules are tested without
 * Expo; the root layout shows `message` instead of the app when it fails.
 */
export function resolveApiUrl(raw: string | undefined): ApiUrlResult {
  const value = raw?.trim().replace(/\/+$/, "") ?? "";
  if (!value) return { ok: false, message: MISSING_API_URL_MESSAGE };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return {
      ok: false,
      message: `EXPO_PUBLIC_API_URL is not a valid URL: "${value}". Set it to the companion API origin, for example https://api.example.com.`,
    };
  }

  if (parsed.protocol === "https:") return { ok: true, url: value };

  if (parsed.protocol === "http:") {
    if (isLocalDevelopmentHost(parsed.hostname)) {
      return { ok: true, url: value };
    }
    return {
      ok: false,
      message: `EXPO_PUBLIC_API_URL must use https. Plain http is only allowed for local development hosts (localhost, 127.0.0.1, 10.0.2.2 or a private LAN address), not "${parsed.hostname}".`,
    };
  }

  return {
    ok: false,
    message: `EXPO_PUBLIC_API_URL must be an https URL, not "${parsed.protocol}".`,
  };
}

// Expo inlines EXPO_PUBLIC_* only where `process.env.NAME` is written out in
// full, so it is read here rather than passed in from elsewhere.
const apiUrl = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL);

/** The companion API origin, or "" when the configuration is unusable. */
export const API_URL = apiUrl.ok ? apiUrl.url : "";

/** Why `API_URL` is empty, for the root layout to show. */
export const API_URL_ERROR = apiUrl.ok ? "" : apiUrl.message;
