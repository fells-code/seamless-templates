import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  OAUTH_PROVIDER_STORAGE_KEY,
  SeamlessAuthError,
} from "@seamless-auth/client";

import OAuthCallback from "./OAuthCallback";

// The auth server call and the router's navigation are stubbed. The SDK's
// `completeOAuthCallback` runs for real, so these cases cover what this page
// shows and where it sends the user for each answer the server can give.
const finishOAuthLogin = vi.fn();
const navigate = vi.fn();

vi.mock("@seamless-auth/react", () => ({
  useAuth: () => ({ finishOAuthLogin }),
}));

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigate,
}));

let currentSearch = "";

function SearchProbe() {
  currentSearch = useLocation().search;
  return null;
}

function renderCallback(search: string) {
  return render(
    <MemoryRouter initialEntries={[`/oauth/callback${search}`]}>
      <OAuthCallback />
      <SearchProbe />
    </MemoryRouter>,
  );
}

function oauthError(code: string) {
  return new SeamlessAuthError("OAuth login failed", 400, { code });
}

beforeEach(() => {
  finishOAuthLogin.mockReset();
  navigate.mockReset();
  currentSearch = "";
  sessionStorage.setItem(OAUTH_PROVIDER_STORAGE_KEY, "github");
});

afterEach(() => {
  sessionStorage.clear();
});

describe("OAuthCallback", () => {
  it("finishes the login and sends the user into the app", async () => {
    finishOAuthLogin.mockResolvedValue({ data: { message: "Success" } });

    renderCallback("?code=abc&state=xyz");

    expect(finishOAuthLogin).toHaveBeenCalledWith({
      providerId: "github",
      code: "abc",
      state: "xyz",
    });
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/", { replace: true }),
    );
    expect(sessionStorage.getItem(OAUTH_PROVIDER_STORAGE_KEY)).toBeNull();
  });

  it("removes the code and state from the address", async () => {
    finishOAuthLogin.mockResolvedValue({ data: { message: "Success" } });

    renderCallback("?code=abc&state=xyz");

    await vi.waitFor(() => expect(currentSearch).toBe(""));
  });

  it("follows the in-app destination the server returns", async () => {
    finishOAuthLogin.mockResolvedValue({
      data: { message: "Success", returnTo: "/session?tab=devices" },
    });

    renderCallback("?code=abc&state=xyz");

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/session?tab=devices", {
        replace: true,
      }),
    );
  });

  it("ignores a destination on another origin", async () => {
    finishOAuthLogin.mockResolvedValue({
      data: { message: "Success", returnTo: "https://evil.example/steal" },
    });

    renderCallback("?code=abc&state=xyz");

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/", { replace: true }),
    );
  });

  it("sends the user to add a passkey when the server asks for it", async () => {
    finishOAuthLogin.mockResolvedValue({
      data: {
        message: "Success",
        nextStep: "enroll_passkey",
        returnTo: "/session",
      },
    });

    renderCallback("?code=abc&state=xyz");

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/enroll-passkey", {
        replace: true,
        state: { returnTo: "/session" },
      }),
    );
  });

  it("explains a provider that shared no email address", async () => {
    finishOAuthLogin.mockResolvedValue({
      error: oauthError("oauth_missing_email"),
    });

    renderCallback("?code=abc&state=xyz");

    expect(
      await screen.findByText(/did not share an email address/),
    ).toBeInTheDocument();
    expect(screen.getByText("Sign-in failed")).toBeInTheDocument();
    expect(screen.getByText("Back to login")).toBeInTheDocument();
  });

  it("tells a member of an organization that retired the provider to sign in another way", async () => {
    finishOAuthLogin.mockResolvedValue({
      error: oauthError("oauth_provider_retired"),
    });

    renderCallback("?code=abc&state=xyz");

    expect(
      await screen.findByText(/no longer signs in with this provider/),
    ).toBeInTheDocument();
  });

  it("keeps the generic message for an error code it does not recognize", async () => {
    finishOAuthLogin.mockResolvedValue({
      error: oauthError("oauth_from_a_newer_api"),
    });

    renderCallback("?code=abc&state=xyz");

    expect(
      await screen.findByText(/could not complete sign-in/),
    ).toBeInTheDocument();
  });

  it("does not call the auth server when the callback is missing its parameters", async () => {
    renderCallback("?code=abc");

    expect(
      await screen.findByText(/missing required information/),
    ).toBeInTheDocument();
    expect(finishOAuthLogin).not.toHaveBeenCalled();
  });
});
