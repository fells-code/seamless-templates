// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  captureEnabled,
  captureMessaging,
  captureReadAuthorized,
  readCaptured,
} from "./capture";

describe("captureEnabled", () => {
  it("is off unless SEAMLESS_VERIFY_CAPTURE is exactly true", () => {
    expect(captureEnabled({})).toBe(false);
    expect(captureEnabled({ SEAMLESS_VERIFY_CAPTURE: "1" })).toBe(false);
    expect(captureEnabled({ SEAMLESS_VERIFY_CAPTURE: "true" })).toBe(true);
  });
});

describe("captureReadAuthorized", () => {
  const withAuth = (authorization?: string) =>
    new Request("http://localhost/", {
      headers: authorization ? { authorization } : {},
    });
  const token = "capture-token-capture-token-0123";
  const env = { SEAMLESS_VERIFY_CAPTURE_TOKEN: ` ${token}\n` };

  it("accepts only the trimmed capture token as a bearer token", () => {
    expect(captureReadAuthorized(withAuth(`Bearer ${token}`), env)).toBe(true);
    expect(captureReadAuthorized(withAuth(`bearer ${token}`), env)).toBe(true);
    expect(captureReadAuthorized(withAuth(), env)).toBe(false);
    expect(captureReadAuthorized(withAuth("Bearer capture-token"), env)).toBe(
      false,
    );
    expect(captureReadAuthorized(withAuth(token), env)).toBe(false);
  });

  it("refuses every request when the capture token is blank or short", () => {
    expect(captureReadAuthorized(withAuth("Bearer x"), {})).toBe(false);
    expect(
      captureReadAuthorized(withAuth("Bearer  "), {
        SEAMLESS_VERIFY_CAPTURE_TOKEN: "  ",
      }),
    ).toBe(false);
    expect(
      captureReadAuthorized(withAuth("Bearer short"), {
        SEAMLESS_VERIFY_CAPTURE_TOKEN: "short",
      }),
    ).toBe(false);
  });

  it("does not accept the service token in its place", () => {
    expect(
      captureReadAuthorized(withAuth(`Bearer ${token}`), {
        SEAMLESS_SERVICE_TOKEN: token,
      }),
    ).toBe(false);
  });
});

describe("captureMessaging", () => {
  it("holds the latest code per recipient", async () => {
    await captureMessaging.handlers!.sendOtpEmail!({
      to: "a@example.com",
      token: "ABCDEF",
    });
    await captureMessaging.handlers!.sendOtpSms!({
      to: "+14155550100",
      token: 123456,
    });

    expect(readCaptured("a@example.com")).toEqual({ token: "ABCDEF" });
    expect(readCaptured("+14155550100")).toEqual({ token: "123456" });
    expect(readCaptured("nobody@example.com")).toBeNull();
  });

  it("reads a magic link's token from the link when it is not sent alone", async () => {
    const magicLinkUrl = "http://localhost:5173/verify-magiclink?token=t0k3n";
    const result = await captureMessaging.handlers!.sendMagicLinkEmail!({
      to: "b@example.com",
      magicLinkUrl,
    });

    expect(result.accepted).toBe(true);
    expect(readCaptured("b@example.com")).toEqual({
      token: "t0k3n",
      magicLinkUrl,
    });
  });
});
