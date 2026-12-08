import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  assertEnvironment,
  authServerAudience,
  authServerIssuer,
} from "./env.js";

// The real logger writes a file transport outside production, which a unit test
// has no reason to create.
vi.mock("./logger.js", () => ({
  default: () => ({ warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}));

const MANAGED_VARS = [
  "AUTH_SERVER_URL",
  "COOKIE_SIGNING_KEY",
  "SEAMLESS_SERVICE_TOKEN",
  "JWKS_KID",
  "UI_ORIGINS",
  "DATABASE_URL",
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
  "NODE_ENV",
];

function setValidEnvironment() {
  process.env.AUTH_SERVER_URL = "http://localhost:5312";
  process.env.COOKIE_SIGNING_KEY = "cookie-signing-key";
  process.env.SEAMLESS_SERVICE_TOKEN = "service-token";
  process.env.JWKS_KID = "dev-main";
  process.env.UI_ORIGINS = "http://localhost:5173";
  process.env.DATABASE_URL = "postgres://app:secret@localhost:5432/app";
}

let saved: Record<string, string | undefined>;

beforeEach(() => {
  saved = Object.fromEntries(
    MANAGED_VARS.map((name) => [name, process.env[name]]),
  );
  for (const name of MANAGED_VARS) {
    delete process.env[name];
  }
});

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
});

describe("assertEnvironment", () => {
  it("passes on a fully configured environment", () => {
    setValidEnvironment();

    expect(() => assertEnvironment()).not.toThrow();
  });

  it("accepts the discrete DB_* values in place of DATABASE_URL", () => {
    setValidEnvironment();
    delete process.env.DATABASE_URL;
    process.env.DB_HOST = "localhost";
    process.env.DB_PORT = "5432";
    process.env.DB_NAME = "app";
    process.env.DB_USER = "postgres";

    expect(() => assertEnvironment()).not.toThrow();
  });

  it("refuses the example database password outside development", () => {
    setValidEnvironment();
    delete process.env.DATABASE_URL;
    process.env.DB_HOST = "localhost";
    process.env.DB_PORT = "5432";
    process.env.DB_NAME = "app";
    process.env.DB_USER = "myuser";
    process.env.DB_PASSWORD = "mypassword";

    process.env.NODE_ENV = "production";
    expect(() => assertEnvironment()).toThrow(/database password/);

    process.env.NODE_ENV = "development";
    expect(() => assertEnvironment()).not.toThrow();
  });

  it("refuses the example database password inside DATABASE_URL outside development", () => {
    setValidEnvironment();
    process.env.DATABASE_URL = "postgres://myuser:mypassword@db:5432/app";

    process.env.NODE_ENV = "production";
    expect(() => assertEnvironment()).toThrow(/database password/);

    process.env.NODE_ENV = "development";
    expect(() => assertEnvironment()).not.toThrow();
  });

  it("reports every missing value in one message", () => {
    expect(() => assertEnvironment()).toThrow(/5 environment problems/);

    try {
      assertEnvironment();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain("AUTH_SERVER_URL is not set");
      expect(message).toContain("COOKIE_SIGNING_KEY is not set");
      expect(message).toContain("SEAMLESS_SERVICE_TOKEN is not set");
      expect(message).toContain("JWKS_KID is not set");
      expect(message).toContain("Set DATABASE_URL");
    }
  });

  it("names the missing half of a partial DB_* set", () => {
    setValidEnvironment();
    delete process.env.DATABASE_URL;
    process.env.DB_HOST = "localhost";
    process.env.DB_PORT = "5432";

    expect(() => assertEnvironment()).toThrow(/missing DB_NAME, DB_USER/);
  });

  it("rejects a DATABASE_URL that still carries the scaffolded placeholders", () => {
    setValidEnvironment();
    process.env.DATABASE_URL =
      "postgres://USER:PASSWORD@db.example.com:5432/app?sslmode=require";

    expect(() => assertEnvironment()).toThrow(/placeholders/);
  });

  it("rejects a DATABASE_URL that is not a connection string", () => {
    setValidEnvironment();
    process.env.DATABASE_URL = "the database on my laptop";

    expect(() => assertEnvironment()).toThrow(/not a valid connection string/);
  });

  it("refuses the example secrets from .env.example", () => {
    setValidEnvironment();
    process.env.NODE_ENV = "production";
    process.env.COOKIE_SIGNING_KEY = "dev-only-cookie-signing-key-replace-me";
    process.env.SEAMLESS_SERVICE_TOKEN = "GRAB_FROM_SEAMLESS_AUTH_PORTAL_DEV";

    expect(() => assertEnvironment()).toThrow(
      /2 environment problems[\s\S]*COOKIE_SIGNING_KEY is still the example value[\s\S]*SEAMLESS_SERVICE_TOKEN is still the example value/,
    );
  });

  it("refuses the example secrets in development too, as the adapter does", () => {
    setValidEnvironment();
    process.env.NODE_ENV = "development";
    process.env.COOKIE_SIGNING_KEY = "dev-only-cookie-signing-key-replace-me";

    expect(() => assertEnvironment()).toThrow(
      /COOKIE_SIGNING_KEY is still the example value/,
    );
  });

  it("treats whitespace as unset", () => {
    setValidEnvironment();
    process.env.JWKS_KID = "   ";

    expect(() => assertEnvironment()).toThrow(/JWKS_KID is not set/);
  });
});

describe("authServerIssuer", () => {
  it("is unset when AUTH_SERVER_ISSUER is absent, so the adapter uses the URL", () => {
    expect(authServerIssuer({})).toBeUndefined();
  });

  it("treats an empty or blank value as unset", () => {
    expect(authServerIssuer({ AUTH_SERVER_ISSUER: "" })).toBeUndefined();
    expect(authServerIssuer({ AUTH_SERVER_ISSUER: "   " })).toBeUndefined();
  });

  it("returns the configured issuer, trimmed", () => {
    expect(authServerIssuer({ AUTH_SERVER_ISSUER: " http://auth:5312 " })).toBe(
      "http://auth:5312",
    );
  });
});

describe("authServerAudience", () => {
  const url = "http://localhost:5312";

  it("is AUTH_SERVER_URL when no distinct issuer is set", () => {
    expect(authServerAudience({ AUTH_SERVER_URL: url })).toBe(url);
    expect(
      authServerAudience({ AUTH_SERVER_URL: url, AUTH_SERVER_ISSUER: " " }),
    ).toBe(url);
  });

  it("is the issuer when AUTH_SERVER_ISSUER is set", () => {
    expect(
      authServerAudience({
        AUTH_SERVER_URL: url,
        AUTH_SERVER_ISSUER: "http://auth:5312",
      }),
    ).toBe("http://auth:5312");
  });
});
