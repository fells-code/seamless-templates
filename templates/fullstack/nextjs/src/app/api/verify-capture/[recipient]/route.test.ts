// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { captureMessaging } from "@/lib/capture";

import { GET } from "./route";

const CAPTURE_TOKEN = "test-capture-token-for-the-capture-route";

const read = (recipient: string, authorization?: string) =>
  GET(
    new Request("http://localhost/", {
      headers: authorization ? { authorization } : {},
    }),
    { params: Promise.resolve({ recipient: encodeURIComponent(recipient) }) },
  );

describe("GET /api/verify-capture/[recipient]", () => {
  beforeEach(async () => {
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE_TOKEN", CAPTURE_TOKEN);
    await captureMessaging.handlers!.sendOtpEmail!({
      to: "d+tag@example.com",
      token: "ZXCVBN",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not exist unless SEAMLESS_VERIFY_CAPTURE is true", async () => {
    const response = await read("d+tag@example.com", `Bearer ${CAPTURE_TOKEN}`);

    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 404 without an Authorization header", async () => {
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE", "true");

    const response = await read("d+tag@example.com");

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
  });

  it("answers 404 to a wrong token", async () => {
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE", "true");

    expect((await read("d+tag@example.com", "Bearer wrong")).status).toBe(404);
    expect(
      (await read("d+tag@example.com", `Basic ${CAPTURE_TOKEN}`)).status,
    ).toBe(404);
  });

  it("answers 404 when the capture token is blank", async () => {
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE", "true");
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE_TOKEN", "  ");

    expect((await read("d+tag@example.com", "Bearer   ")).status).toBe(404);
    expect((await read("d+tag@example.com", "Bearer")).status).toBe(404);
  });

  it("returns the captured code to the capture token", async () => {
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE", "true");
    vi.stubEnv("SEAMLESS_VERIFY_CAPTURE_TOKEN", ` ${CAPTURE_TOKEN}\n`);

    const response = await read("d+tag@example.com", `Bearer ${CAPTURE_TOKEN}`);

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ token: "ZXCVBN" });
  });
});
