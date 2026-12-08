import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createBrowserOAuthRedirect,
  OAUTH_PROVIDER_STORAGE_KEY,
} from "@seamless-auth/client";

import Login from "./Login";

// The auth server calls are stubbed. The redirect port is the SDK's browser
// port with navigation captured, since jsdom cannot leave the page, so the
// URL check it applies before navigating is the real one.
const listOAuthProviders = vi.fn();
const startOAuthLogin = vi.fn();
const finishOAuthLogin = vi.fn();
const navigateTo = vi.fn();

vi.mock("@seamless-auth/react", () => ({
  useAuth: () => ({
    isAuthenticated: false,
    loading: false,
    listOAuthProviders,
    startOAuthLogin,
    finishOAuthLogin,
    ports: { oauthRedirect: createBrowserOAuthRedirect(navigateTo) },
  }),
}));

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  listOAuthProviders.mockReset();
  startOAuthLogin.mockReset();
  finishOAuthLogin.mockReset();
  navigateTo.mockReset();
  listOAuthProviders.mockResolvedValue({
    data: { providers: [{ id: "github", name: "GitHub" }] },
  });
});

afterEach(() => {
  sessionStorage.clear();
});

describe("Login", () => {
  it("remembers the provider and goes to its authorization URL", async () => {
    startOAuthLogin.mockResolvedValue({
      data: {
        authorizationUrl: "https://github.com/login/oauth/authorize?x=1",
        state: "xyz",
      },
    });

    renderLogin();
    fireEvent.click(await screen.findByText("Continue with GitHub"));

    await vi.waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith(
        "https://github.com/login/oauth/authorize?x=1",
      ),
    );
    expect(startOAuthLogin).toHaveBeenCalledWith({
      providerId: "github",
      redirectUri: `${window.location.origin}/oauth/callback`,
    });
    expect(sessionStorage.getItem(OAUTH_PROVIDER_STORAGE_KEY)).toBe("github");
  });

  it("refuses to navigate to an authorization URL that is not https", async () => {
    startOAuthLogin.mockResolvedValue({
      data: { authorizationUrl: "javascript:alert(1)", state: "xyz" },
    });

    renderLogin();
    fireEvent.click(await screen.findByText("Continue with GitHub"));

    expect(
      await screen.findByText("Could not start sign-in with this provider."),
    ).toBeInTheDocument();
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it("explains a provider the auth server would not start", async () => {
    startOAuthLogin.mockResolvedValue({ error: new Error("nope") });

    renderLogin();
    fireEvent.click(await screen.findByText("Continue with GitHub"));

    expect(
      await screen.findByText("Could not start sign-in with this provider."),
    ).toBeInTheDocument();
  });
});
