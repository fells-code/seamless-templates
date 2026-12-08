import { describe, expect, it } from "vitest";

import {
  isLocalDevelopmentHost,
  MISSING_API_URL_MESSAGE,
  resolveApiUrl,
} from "./config";

describe("resolveApiUrl", () => {
  it("reports a missing value", () => {
    expect(resolveApiUrl(undefined)).toEqual({
      ok: false,
      message: MISSING_API_URL_MESSAGE,
    });
    expect(resolveApiUrl("  ")).toEqual({
      ok: false,
      message: MISSING_API_URL_MESSAGE,
    });
  });

  it("accepts https on any host and strips trailing slashes", () => {
    expect(resolveApiUrl("https://api.example.com/")).toEqual({
      ok: true,
      url: "https://api.example.com",
    });
    expect(resolveApiUrl(" https://api.example.com:8443// ")).toEqual({
      ok: true,
      url: "https://api.example.com:8443",
    });
  });

  it("accepts http for local development hosts", () => {
    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://10.0.2.2:3000",
      "http://192.168.1.20:3000",
      "http://172.20.0.5:3000",
      "http://[::1]:3000",
    ]) {
      expect(resolveApiUrl(url)).toEqual({ ok: true, url });
    }
  });

  it("refuses http for any other host", () => {
    for (const url of [
      "http://api.example.com",
      "http://8.8.8.8:3000",
      "http://172.32.0.1",
      "http://localhost.example.com",
    ]) {
      const result = resolveApiUrl(url);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.message).toMatch(/must use https/);
    }
  });

  it("refuses other schemes and unparseable values", () => {
    const ftp = resolveApiUrl("ftp://api.example.com");
    expect(ftp.ok).toBe(false);
    expect(!ftp.ok && ftp.message).toMatch(/must be an https URL/);

    const bare = resolveApiUrl("localhost:3000");
    expect(bare.ok).toBe(false);

    const junk = resolveApiUrl("not a url");
    expect(junk.ok).toBe(false);
    expect(!junk.ok && junk.message).toMatch(/not a valid URL/);
  });
});

describe("isLocalDevelopmentHost", () => {
  it("covers loopback, the emulator alias and private ranges", () => {
    expect(isLocalDevelopmentHost("LOCALHOST")).toBe(true);
    expect(isLocalDevelopmentHost("127.0.0.1")).toBe(true);
    expect(isLocalDevelopmentHost("10.0.2.2")).toBe(true);
    expect(isLocalDevelopmentHost("172.16.0.1")).toBe(true);
    expect(isLocalDevelopmentHost("172.31.255.255")).toBe(true);
    expect(isLocalDevelopmentHost("192.168.0.1")).toBe(true);
  });

  it("rejects public addresses, names and malformed octets", () => {
    expect(isLocalDevelopmentHost("172.15.0.1")).toBe(false);
    expect(isLocalDevelopmentHost("192.169.0.1")).toBe(false);
    expect(isLocalDevelopmentHost("10.0.0.256")).toBe(false);
    expect(isLocalDevelopmentHost("10.0.0")).toBe(false);
    expect(isLocalDevelopmentHost("example.com")).toBe(false);
  });
});
