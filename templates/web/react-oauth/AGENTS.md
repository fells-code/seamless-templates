# Agent guide: React (Vite) OAuth web app with Seamless Auth

This is a React 19 single-page app (Vite, React Router, Tailwind) whose sign-in, sessions and roles
come from [Seamless Auth](https://docs.seamlessauth.com), open source passwordless auth. This
variant signs in through OAuth / OIDC providers (Google, GitHub, Microsoft, GitLab) configured on
the auth server, and can enroll a passkey afterwards. Auth is already wired through
`@seamless-auth/react`. Your job when extending this app is to keep using it, not to rebuild it.

## Topology

- In a project from `seamless init`, this directory is `web/`, served on http://localhost:5173.
  Beside it, `api/` is the companion API on port 3000 and the root `docker-compose.yml` also runs
  the Seamless Auth server (5312) and Postgres (5432).
- This app never talks to the auth server or the OAuth provider's token endpoint directly.
  `AuthProvider` calls the companion API's `/auth/*` routes, where the Seamless server adapter
  forwards to the auth server and sets httpOnly session cookies on the API's origin. The browser
  sends them on every request; no token is ever visible to this code.
- The API must list this app's origin in its `UI_ORIGINS`, for CORS and for the auth adapter's origin check.

## Where auth lives

- `src/App.tsx`: `<AuthProvider apiHost={API_URL}>` wraps the router. `RequireAuth` (defined there)
  redirects signed-out users to `/login`. Routes: `/login`, `/oauth/callback`, `/enroll-passkey`.
- `src/pages/Login.tsx`: lists providers with `listOAuthProviders()` and starts the redirect with
  `startOAuthSignIn(...)` from `@seamless-auth/client`, given `useAuth()`'s `startOAuthLogin`,
  `finishOAuthLogin` and `ports.oauthRedirect`. It remembers the provider for the callback and
  refuses to navigate to an authorization URL that is not https (or http on localhost).
- `src/pages/OAuthCallback.tsx`: strips `code` and `state` from the address bar, then finishes the
  login with `completeOAuthCallback(...)` from `@seamless-auth/client`, which maps errors to
  messages and keeps the server's `returnTo` inside this origin. It follows the `enroll_passkey`
  outcome to `/enroll-passkey`, carrying `returnTo` in the route state.
- `src/pages/EnrollPasskey.tsx`: adds a passkey with `useAuthClient().registerPasskey(...)` and
  `usePasskeySupport()`, then continues to `safeReturnPath(returnTo)`.
- `useAuth()` from `@seamless-auth/react` is the only source of auth state. The pages use `user`,
  `isAuthenticated`, `loading`, `logout`, `refreshSession` and `logoutAllSessions` (see
  `src/pages/Session.tsx` and `src/components/Navbar.tsx`).
- `src/lib/api.ts`: `apiFetch` for calls to the companion API, with `credentials: "include"` so the
  session cookie goes along. `src/lib/runtimeConfig.ts` resolves the API origin.

## Rules

- Do not implement OAuth yourself: no client secrets, token exchange, PKCE or ID token checks in
  this app. Providers are configured on the auth server (`seamless config oauth-providers add`)
  and the SDK methods above drive the flow.
- Do not build your own login or passkey forms against raw endpoints, and do not call the auth
  server from this app.
- Do not store tokens in `localStorage`, `sessionStorage` or non-httpOnly cookies, and do not read
  or decode JWTs here. The session lives in httpOnly cookies set by the API.
- Do not add password fields or password storage. Seamless Auth is passwordless.
- Client-side checks (`RequireAuth`, `hasScopedRole`) are for display only. Every protected API
  route must also be guarded on the server by the adapter's middleware in `api/`.
- Roles are managed in the Seamless admin console.

## Protecting a page

Wrap the route element in `RequireAuth`, as `src/App.tsx` does:

```tsx
<Route
  path="session"
  element={
    <RequireAuth>
      <Session />
    </RequireAuth>
  }
/>
```

Get the current user with `const { user, isAuthenticated } = useAuth();` and check a role with
`hasScopedRole("betaUser")`. Fetch protected data with `apiFetch<T>("/your_route")`.

To show UI by permission, use `usePermissions().hasPermission` from `@seamless-auth/react`, as `src/components/ReportsPanel.tsx` does for
`reports:read`. It is for display only: the API's permission guard enforces. Permissions need auth
API v0.23 or later (unreleased). Granting one takes the admin console's Roles page, or
`POST /admin/permissions` then `PUT /admin/roles/instance/reportViewer/permissions` from a stepped-up
`admin:write` session; the README has the steps.

## Configuration

- `VITE_API_URL` in `.env` (see `.env.example`): the companion API origin, read at build or dev
  time.
- In the container image, `API_URL` is written into `public/config.js` as
  `window.__SEAMLESS_CONFIG__` at startup by `entrypoint.sh`, and wins over `VITE_API_URL`.
- OAuth provider ids and secrets belong to the auth server, never to this app.

## Run, test, verify

- `npm run dev`: Vite dev server on http://localhost:5173. Keep that port: it is the origin the
  local auth stack allows for passkeys, and the OAuth redirect URI is
  http://localhost:5173/oauth/callback.
- `npm run build`, `npm run preview`.
- `npm run check`: typecheck, lint, format check and Vitest. Tests run in jsdom with no API or auth
  server; keep it that way.
- `seamless check`, from the project root: validates the project setup, Docker and the running
  services.

## Docs

- OAuth login: https://docs.seamlessauth.com/build/oauth-login/
- React SDK: https://docs.seamlessauth.com/build/react-sdk/
- Cookies, sessions and tokens: https://docs.seamlessauth.com/reference/cookies-sessions-tokens/
- Everything, for agents: https://docs.seamlessauth.com/llms.txt
