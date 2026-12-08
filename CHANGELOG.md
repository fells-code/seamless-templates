# seamless-templates

## 0.23.1

### Patch Changes

- 4fc8afe: API templates: refuse the example database password (`mypassword`) unless the API runs in development (`NODE_ENV=development` in Express and Fastify, `APP_ENV=development` in Gin, Axum and FastAPI), whether it comes from `DB_PASSWORD` or `DATABASE_URL`. FastAPI refuses `UI_ORIGINS=*`, which Starlette would answer as credentialed CORS for any origin. Fastify's per-request logging and uvicorn's access log are off, because both wrote the full URL, including magic link tokens, and Gin's panic recovery logs the route pattern instead of the request. The nginx web starters log request lines by path only, without the query string or referrer.
- 7d0df56: The Expo starter is hardened. Its sign-in, sign-up, code, magic link and passkey screens show fixed messages when a request fails instead of the server's error text, which a development build logs with `console.warn`. The signed-in layout shows a spinner until the session is known, so no protected screen renders first. `app.json` and `tools/associations/generate.mjs` no longer claim a universal link or Android app link for a route the app does not have; the passkey associations are unchanged. `EXPO_PUBLIC_API_URL` must now use `https`, with `http` allowed only for `localhost`, loopback, `[::1]`, `10.0.2.2` and private LAN addresses, and any other value stops the app on a screen that says why.
- b73f0b7: The Next.js starter's conformance read-back route, `/api/verify-capture/<recipient>`, now answers only a request that sends `Authorization: Bearer <SEAMLESS_VERIFY_CAPTURE_TOKEN>`, a token of its own of at least 32 characters, compared in constant time. With `SEAMLESS_VERIFY_CAPTURE=true` it used to hand captured one-time codes and magic links to anyone who could reach it. A missing or wrong token, or a blank or short capture token, gets the same 404 as when the flag is off, so the route does not reveal itself. The README and `AGENTS.md` say so next to `SEAMLESS_VERIFY_CAPTURE`.
- a7f836c: The React OAuth starter now signs in with the SDK's own OAuth helpers, `startOAuthSignIn` and `completeOAuthCallback` from `@seamless-auth/client` 0.11.0, instead of its hand-written versions. The login screen refuses to navigate to an authorization URL that is not https (or http on localhost). The callback route removes the one-time `code` and `state` from the address bar before finishing the login, so they no longer stay in browser history, and it sends the user to the in-app `returnTo` the auth server returns instead of always to `/`. The passkey enrollment screen continues to that destination too. The starter now lists `@seamless-auth/client` as a direct dependency.

## 0.23.0

### Minor Changes

- 5ee80f6: The API starters move to the adapter releases that default the auth cookies to `SameSite=Lax` and refuse a state-changing request from an `Origin` that is not allowed: `@seamless-auth/express` 0.27.0, `@seamless-auth/fastify` 0.18.0, and `seamless-auth` 0.7.0 for Go, Rust and Python. Each starter still passes `UI_ORIGINS` to the adapter as its allowed origins, so a web app on another port or subdomain keeps working once it is listed there. A web app on another site from the API now needs the adapter's `SameSite=None` option (`cookieSameSite: "none"`, `CookieSameSite: http.SameSiteNoneMode`, `.same_site(SameSite::None)` or `same_site="None"`), which each API README now describes next to `UI_ORIGINS`.
- a118d0a: The Express, Fastify, FastAPI, Axum, Gin and Next.js Dockerfiles now end with the production `runtime` stage, so a plain `docker build .`, or a platform that builds the default stage, ships the production server instead of the dev server, which ran as root and logged one-time codes and magic links. The dev stage is chosen with `--target dev`, as each api template's `docker-compose.yml` already does. A compose file that builds one of these templates with no `target` now gets the production image, which does not run under a source bind mount: the CLI's generated compose file must set `target: dev` on the `api` service and on the Next.js `web` service before it moves to this release.

### Patch Changes

- 663c1b9: The Express and Fastify starters' `npm start` now runs the server with `NODE_ENV=production`, not only the migration step. A deployment that copied a `.env` holding `NODE_ENV=development` no longer switches on the development messaging handlers, which log one-time codes and magic links instead of sending them.
- 812f35c: The web, fullstack and mobile starters move to the Seamless Auth SDK releases that support magic links carrying a code in their fragment (`/verify-magiclink?token=...#code=...`): `@seamless-auth/react` 0.21.0, `@seamless-auth/angular` 0.6.0, `@seamless-auth/vue` 0.5.0, `@seamless-auth/svelte` 0.5.0, `@seamless-auth/nextjs` 0.11.0 and `@seamless-auth/react-native` 0.6.0. The bundled verify screens strip the link from the address bar, confirm on their own when the link is opened on the device that asked for it, and send the code when the reader approves another device.

  The Next.js starter's own verify page now uses `takeMagicLinkParams`, `verifyMagicLinkSignIn`, `finishMagicLinkSignIn` and `confirmMagicLinkSignIn` from `@seamless-auth/client`, a new direct dependency at 0.11.0. It reads the code from the fragment, which only the browser sees, so it no longer takes the token from the page's search parameters. It keeps working against auth APIs that do not send a code.

  No starter passes its own magic link `redirectUri`, so every link goes to the auth API's default, `<frontend URL>/verify-magiclink`, which each web starter serves.

- ef6ccd1: The API and Next.js starter READMEs no longer say the `.env.example` secrets are enough to boot. Every Seamless adapter refuses `COOKIE_SIGNING_KEY=dev-only-cookie-signing-key-replace-me` and `SEAMLESS_SERVICE_TOKEN=GRAB_FROM_SEAMLESS_AUTH_PORTAL_DEV` as published placeholders, so the READMEs and the `.env.example` comments now say to replace both before the first start, with `openssl rand -base64 48` for the cookie key. The SvelteKit README now explains that its module-level session is safe only because the app sets `ssr = false`, and that a server-rendered app must create the session per request instead.

  The startup checks in the Express, Fastify, Gin, Axum, FastAPI and Next.js starters now report either placeholder as a problem in every environment. They used to log that the placeholders were fine for local development, then the adapter refused them anyway.

- d89c7ad: The React, React OAuth, Angular, Vue and SvelteKit starters now send a Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on the SPA document and every other response. The container entrypoint writes the headers to an include that the server block and each nginx location pull in, because nginx dropped the server-level headers in locations that set their own, the `index.html` one included. The policy allows scripts from the app's origin only (the SvelteKit bootstrap script by its hash), and the origin of `API_URL` is added to `connect-src`. The Angular build no longer inlines critical CSS, which needed an inline script. The Next.js starter sends the same headers from `next.config.ts`, with inline scripts allowed because Next.js boots pages from them. The deprecated `X-XSS-Protection` header is gone.

## 0.22.2

### Patch Changes

- d7a88f4: Format the Gin template's adapter options with gofmt, so the template passes its own `gofmt -l` check.
- 8d4cb8a: Every API template (Express, Fastify, Gin, FastAPI, Axum) now passes `UI_ORIGINS` to the auth adapter's `allowedOrigins`, so a state-changing request from an origin CORS does not admit, a sibling subdomain included, is refused instead of passing the adapter's origin check. The Next.js starter gains an optional `UI_ORIGINS` for browser apps hosted apart from it and passes it the same way; its own pages need no entry. Templates keep working once the adapters refuse cross-origin requests that match no allow-list.

## 0.22.1

### Patch Changes

- a462e23: Security: the Next.js starter now resolves `next` 16.4.6 (was 16.3.8), which clears GHSA-2464-fhr4-w9xw, GHSA-673q-mjm6-r5xr and GHSA-p3m5-59mp-jv5r, and the Express starter now resolves `body-parser` 2.4.0 (was 2.3.0) through an `overrides` entry, which clears GHSA-27r3-jxmh-p828. The Next.js `package.json` range is now `^16.4.6`.
- cadb8bc: Template READMEs now say the permission guard needs Seamless Auth API v0.23.0 or later, instead of calling v0.23 unreleased. The React starters' sign-in screen drops the "Made with Seamless Idea" link, since that product is discontinued, and keeps "Secured by Seamless Auth".

## 0.22.0

### Minor Changes

- 566d7b2: Show permission guards in the starters. Every API starter, and the Next.js starter, serves `GET /reports` (`/api/reports` in Next.js) behind its adapter's permission guard for `reports:read`, beside the existing `betaUser` role route. The React starters show the reports on the Session page with `usePermissions().hasPermission`, and the Angular, Vue, SvelteKit and Expo starters gate their reports UI with `hasPermission`; the server guard is what enforces. Each README and AGENTS.md has the steps to add a dedicated `reportViewer` role, create the permission and grant it to that role.

  Permissions need Seamless Auth API v0.23 or later. On v0.22 access tokens carry no permissions, so the guarded route answers 403 to everyone and the UI stays hidden.

  The starters move to the adapters and SDKs that carry the guard: `@seamless-auth/express` 0.25, `@seamless-auth/fastify` 0.16, `@seamless-auth/nextjs` 0.9, `@seamless-auth/react` 0.20, `@seamless-auth/angular` 0.5, `@seamless-auth/vue` 0.4, `@seamless-auth/svelte` 0.4, `@seamless-auth/react-native` 0.5, and `seamless-auth` 0.6 for Go, Rust and Python. With the Python 0.6 adapter, FastAPI guard refusals answer `{"error": "<code>"}` instead of `{"detail": "<code>"}`.

## 0.21.2

### Patch Changes

- d7f1e8a: Move the API and full-stack starters to the v0.21 server adapters: `@seamless-auth/express` 0.23, `@seamless-auth/fastify` 0.14, `@seamless-auth/nextjs` 0.7 (with `@seamless-auth/react` 0.19.2), and `seamless-auth` 0.4 for Go, Rust and Python. Pair these starters with auth server v0.21.

## 0.21.1

### Patch Changes

- 9bc1692: Run the production images as non-root. The web templates (react-vite, react-oauth, vue, svelte, angular) now serve from `nginxinc/nginx-unprivileged` as the `nginx` user, and the Next.js `runtime` target runs as the `node` user. Every web container now listens on port 8080 instead of 80, so map `5173:8080` (and point healthchecks at 8080) in any compose file or deployment that ran these images.

## 0.21.0

### Minor Changes

- ac72248: Move every starter to the v0.20 SDKs: `@seamless-auth/express` 0.22, `@seamless-auth/fastify` 0.13, `@seamless-auth/nextjs` 0.6, `@seamless-auth/react` 0.19, `@seamless-auth/react-native` 0.4, `@seamless-auth/angular` 0.4, `@seamless-auth/svelte` and `@seamless-auth/vue` 0.3, and `seamless-auth` 0.3 for Go, Rust and Python.

  The server adapters now refuse a restricted recovery session by default (403 `enrollment_required`), so an account recovering through recovery codes or account recovery must enroll a passkey or an authenticator app before an API starter treats it as signed in. The web starters gain the authenticator app (TOTP) sign-in and enrollment screens. Pair these starters with auth server v0.20.

### Patch Changes

- 7988827: Bind the Postgres and API ports in every API starter's `docker-compose.yml` to 127.0.0.1, so a
  scaffolded project no longer exposes its database (with the example credentials) or its API to the
  local network. On Linux, Docker-published ports also bypass ufw. Nothing changes for host-side
  access: `localhost:5432` and `localhost:3000` still work.

## 0.20.3

### Patch Changes

- bc3b306: Starters refuse to run outside development with the secrets `.env.example` ships with (GHSA-m5x9-cjv4-6q3w).

  The example `COOKIE_SIGNING_KEY` is public and long enough to pass the adapter's length check, so an application started with `cp .env.example .env` and deployed signed its session cookies with a key anyone can read. The Express, Fastify, FastAPI, Gin, Axum and Next.js starters now treat the example `COOKIE_SIGNING_KEY` and `SEAMLESS_SERVICE_TOKEN` as a startup problem unless they run in development (`NODE_ENV=development`, or `APP_ENV=development` for FastAPI, Gin and Axum), and log a warning in development. Projects created by `seamless init` generate random secrets and are unaffected.

  If you started a project from `.env.example`, check that its deployed `COOKIE_SIGNING_KEY` is not `dev-only-cookie-signing-key-replace-me`. Replacing the key signs everyone out.

## 0.20.2

### Patch Changes

- 244753b: Every web and mobile starter now installs `@seamless-auth/client` 0.7.1, which sends the OAuth state binding that `seamless-auth-api` 0.19.2 requires on `/oauth/:providerId/callback`. The React Vite, React OAuth and Next.js starters move to `@seamless-auth/react` 0.18.1 and the Expo starter to `@seamless-auth/react-native` 0.3.3. With an older client, OAuth sign-in against API 0.19.2 fails with `Invalid OAuth state`.

## 0.20.1

### Patch Changes

- ddbeb83: The `SECURITY.md` shipped in every template now points vulnerability reports to `security@fellscode.com`.
- f34a1a0: The Express and FastAPI dev containers no longer write into the bind-mounted source. On a Linux host the generated stack runs them as root, so the Express logger's `logs/app.log` and FastAPI's `__pycache__` directories ended up owned by root and `rm -rf` of the project failed without sudo. The Express dev stage now sets `LOG_DIR=/tmp/logs` (the logger reads `LOG_DIR`, and still writes `./logs` when run on the host), and the FastAPI dev stage sets `PYTHONPYCACHEPREFIX=/tmp/pycache`.

## 0.20.0

### Minor Changes

- 4a364ef: Every template moves to the current Seamless SDKs: `@seamless-auth/react` 0.17 (React Vite, React OAuth and the Next.js starter), `@seamless-auth/react-native` 0.3 (Expo), `@seamless-auth/angular` 0.3, `@seamless-auth/vue` 0.2, `@seamless-auth/svelte` 0.2, `@seamless-auth/express` 0.21 and `@seamless-auth/fastify` 0.12. A new project picks up the magic link confirmation screen, the `authorizedFetch` origin and redirect checks, and same-origin `authorizedFetch` for the Next.js starter. No template code changed.
- a3e4751: The Next.js starter moves to `@seamless-auth/nextjs` 0.5, which forwards the browser's pre-auth token when a magic link is verified. seamless-auth-api 0.19.0 uses it to sign in a link opened in the browser that requested it.
- 1ea2c2b: The Next.js starter's magic link page handles the auth server's cross-device confirmation step. When a link is opened on a different device from the one that requested it, the page shows which kind of device asked and when, and offers "Yes, sign in that device" or "No, this wasn't me". Approving confirms the link and tells the reader to return to the other device; declining signs nothing in. The page uses the SDK's `confirmMagicLink` when the installed `@seamless-auth/react` provides it and otherwise posts to the same route through `/auth`.
- cd5d834: The Express, Fastify, Gin, Axum, FastAPI and Next.js starters read their service token from `SEAMLESS_SERVICE_TOKEN` instead of `API_SERVICE_TOKEN`, the name the managed portal already gives it. The `.env.example` files, startup env checks and hints, READMEs, AGENTS.md files and `template.json` env declarations use the new name. The local auth server still reads the same value as `API_SERVICE_TOKEN`; the `.env.example` comments say so.

  These starters now require `seamless-cli` 0.24.0 (`requires.cliMin`), the first CLI that writes `SEAMLESS_SERVICE_TOKEN` into the generated compose file and into `api/.env` when it connects a managed application. Projects scaffolded from earlier starters keep reading `API_SERVICE_TOKEN` and need no change.

### Patch Changes

- d43d376: Describe `JWKS_KID` correctly in the Express, Fastify, Gin, Axum, FastAPI and Next.js starters. It is the `kid` header on the HS256 service tokens the adapter signs with `API_SERVICE_TOKEN`, not the key id the auth server signs user tokens with. The startup hints, READMEs, the Next.js `.env.example`, and the placeholder table in the repo README now say so.

## 0.19.1

### Patch Changes

- 1f37aff: Security: the Express, Fastify, and Next.js starters move to `@seamless-auth/express` `^0.20.0`, `@seamless-auth/fastify` `^0.11.1`, and `@seamless-auth/nextjs` `^0.4.0`, all on `@seamless-auth/core` 0.20.0. Earlier core releases accepted any adapter-signed cookie in the cookie guard, so the pre-auth cookie `/login` issues for an existing account from an email address alone passed `requireAuth` and the Next.js session helpers as that account (fixed in fells-code/seamless-auth-server#211). The previous ranges (`^0.19.1`, `^0.10.1`, `^0.3.1`) cannot resolve to a fixed release. The Next.js auth route also exports `PUT`, which the provider retirement routes use.

## 0.19.0

### Minor Changes

- 1dcce87: Add Angular, Vue (Vite) and SvelteKit web starters on `@seamless-auth/angular`, `@seamless-auth/vue` and `@seamless-auth/svelte`, each usable with any api template (`seamless init --angular`, `--vue` or `--svelte`). Each has the binding's sign-in screens behind route guards, a top bar with the account menu, a page gated by the `betaUser` role that calls the API with `authorizedFetch`, a configuration page when the API origin is missing, and the React starter's design tokens and fonts. Their Dockerfiles serve the production build with nginx by default, with a `dev` target for the development server, and `seamless verify` drives them with the same browser specs as the React starter.

## 0.18.0

### Minor Changes

- a4e50c1: Every starter now ships an `AGENTS.md`, plus a `CLAUDE.md` that imports it, so a coding agent working in a scaffolded project knows how auth is wired there: which processes run and how they reach the auth server, the files, middleware and SDK calls that own auth, how to protect a new route and read the current user, the environment variables, and the real check commands. It tells the agent to keep using the Seamless SDK and server adapter instead of writing its own JWT, session cookie, password or login code. `npm run validate` now requires both files in every template.
- a1af261: Add Go (Gin), Rust (Axum) and Python (FastAPI) api templates, on the seamless-auth-go, seamless-auth (crates.io) and seamless-auth (PyPI) adapters. Each mirrors the Express starter: the auth routes at `/auth`, the admin console at `/console`, CORS, the session guard, a local users table, a role-gated example route, a boot-time environment check, migrations run on boot, and a reloading Docker dev target. They are `beta` and listed after Express and Fastify, so the default api pick is unchanged.

## 0.17.0

### Minor Changes

- 936fb87: The Express, Fastify, and Next.js starters can now sign in when run on the host against the `seamless init --local` Docker stack (fells-code/seamless-cli#224). The auth server there signs as `http://auth:5312` while a host-run app reaches it at `http://localhost:5312`, so every sign-in failed with `Invalid signed response from Auth Server`.

  - Each starter reads an optional `AUTH_SERVER_ISSUER` (blank is unset) and passes it to the adapter as `authServerIssuer`: the Express and Fastify auth routes, `requireAuth`, and `getSeamlessUser`, and the Next.js `createSeamlessAuthHandler`. The auth server signs its issuer into `aud` as well, so it is also passed as `audience`. Unset, both stay `AUTH_SERVER_URL` as before.
  - `template.json` sets `AUTH_SERVER_ISSUER` from the new `{{authServerIssuer}}` placeholder, so these starters now require seamless-cli 0.19.0 or newer.
  - The starters depend on `@seamless-auth/express` `^0.19.1`, `@seamless-auth/fastify` `^0.10.1`, and `@seamless-auth/nextjs` `^0.3.1`, which have `authServerIssuer` and also check a silently refreshed token against it.
  - `.env.example` and the READMEs explain when to set it.

- 6e210b6: The Next.js starter serves the Seamless admin dashboard at `/console`, the way the Express and Fastify starters do.

  - `src/app/console/[[...path]]/route.ts` mounts `createSeamlessConsoleProxy` from `@seamless-auth/nextjs` and exports its `GET` and `HEAD`. The dashboard loads from the same origin as `/auth`, so it calls the admin routes with the app's own session cookies.
  - `SERVE_ADMIN_CONSOLE` turns it on. Anything but `true` leaves `/console` answering 404 with no request upstream. `template.json` sets it from `{{serveAdminConsole}}`, which every supported CLI already resolves, so `requires.cliMin` is unchanged. A CLI that scaffolds this starter with no console writes `false`.
  - The starter depends on `@seamless-auth/nextjs` `^0.3.1`, the first release with the console proxy.
  - `.env.example` and the README document the switch and the two auth server settings it relies on (`SERVE_ADMIN_DASHBOARD=true`, and the app's origin in `ORIGINS`).

- c52a89e: The Next.js starter can be driven by `seamless verify`. With `SEAMLESS_VERIFY_CAPTURE=true`, which only the conformance stack sets, its messaging holds one-time codes and magic links instead of sending them and serves them from `/api/verify-capture/<recipient>`, the same seam the conformance suite's Express adapter offers. The flag is off by default and the route answers 404 without it. Its `template.json` names the `nextjs` conformance project (fells-code/seamless-cli#222).

### Patch Changes

- 3053fed: Support Node 22 and newer. The repo and the React, React OAuth, Expo, and Next.js starters now declare `engines.node` as `>=22` instead of an upper bound below Node 25, and the release validation checks every template on Node 22, 24, and the latest release (fells-code/seamless-auth-api#339).
- 93f8852: Use `@seamless-auth/react` 0.15.1 in the React, React OAuth, and Next.js starters. It fixes the bundled magic-link screen, which sent the single-use link twice (under React Strict Mode in development, and on a remount while the session loads in production) and showed "Failed to verify token" for a link that worked (fells-code/seamless-auth-react#161).
- 5741ab5: Use the latest Seamless Auth client SDKs in the starters: `@seamless-auth/react` 0.15.2 in the React (Vite), React OAuth, and Next.js starters, and `@seamless-auth/react-native` 0.2.2 in the Expo starter (was 0.1.0). Both bring `@seamless-auth/client` 0.3.2 and `@seamless-auth/types` 0.28.0, so every starter shares one types version with the server adapters. The SDK APIs are unchanged, so no starter code changes.

## 0.16.0

### Minor Changes

- b5a7a03: Add a Next.js App Router starter, `templates/fullstack/nextjs`, under a new registry kind, `fullstack`. It serves the Seamless Auth `/auth` routes itself through `@seamless-auth/nextjs`, resolves the session in the root layout so the first paint shows who is signed in, and protects pages in `proxy.ts`. Sign-in and account creation are built on the SDK's hooks: passkeys, one-time codes, and magic links. `seamless-cli` does not offer the `fullstack` kind yet, so older CLIs ignore it and `seamless verify` skips it.

  `shared/react-app/sync.json` targets can now take an `only` list, so a template can sync part of the shared source. The Next.js starter takes the design tokens and fonts, not the UI kit.

- 2e104ff: The OAuth starter follows `nextStep: 'enroll_passkey'` from the auth server into a new `/enroll-passkey` screen. The server sends it after a sign-in through a provider with `promptPasskeyEnrollment` set, a legacy identity provider the organization is moving off, when the user has no passkey yet. The screen registers one with `useAuthClient().registerPasskey`, or lets the user continue without one; the server asks again at the next sign-in.
- 03a34ef: Relicense from AGPL-3.0-only to the Apache License, Version 2.0 (fells-code/seamless-auth-api#335). The `LICENSE` file, the `license` field and the license header in source files now say Apache-2.0, and the AGPL summary in `LICENSE.md` is removed.

### Patch Changes

- e4ef11b: Give the Next.js starter's `Dockerfile` a `dev` target, last and therefore the default, matching the Express starter. `docker build .` and `docker compose up --build` now run `next dev` on port 80, so the starter's development messaging prints one-time codes and magic links to the container's logs, which is the only way to read them on the local stack. The standalone production server moves to `docker build --target runtime .`.
- dc84459: The Express API starter now locks `proxy-addr` 2.0.8, for GHSA-jqcg-44mw-7w3h (critical, client IP spoofing through an IPv4-mapped IPv6 address behind a trusted proxy). Both API starters also take the non-breaking fixes for the brace-expansion, qs and moment advisories.
- 1518a0b: Move the React starters onto `@seamless-auth/react` 0.14.0. `react-vite` imports `AuthRoutes` from `@seamless-auth/react/routes`, where 0.14.0 moved it. The OAuth starter explains the two new OAuth failure codes: `oauth_provider_retired`, for a user whose organization no longer signs in with that provider, and `oauth_invalid_id_token`.

## 0.15.0

### Minor Changes

- e82c3b0: Add the `mobile` template kind and an Expo (React Native) starter, and let the API starters accept bearer sessions.

  `templates/mobile/expo` is a complete Expo Router app on `@seamless-auth/react-native`: sign up and sign in with a one-time email code, a sign-in link (by polling, no deep link needed), or a passkey; passkey enrolment after sign up; route groups gated on the session; and a protected call to the companion API through `useAuthorizedFetch()`. The session lives in the platform keystore between launches. `tools/associations/generate.mjs` writes the `apple-app-site-association` and `assetlinks.json` native passkeys need from one set of inputs and prints the matching Android origin, so the hex fingerprint and its base64url form cannot drift apart; the README covers the prerequisites, which cannot be removed, and the traps. `build` is `expo export` for iOS and Android, which the templates CI matrix can run without a native toolchain.

  The validator accepts `kind: "mobile"`, the registry lists the starter as `expo` (alias `mobile`, beta), and the manifest places it at `mobile/` with `EXPO_PUBLIC_API_URL` from `{{apiUrl}}`. It needs `seamless-cli` 0.16.0, which learns the kind.

  The Express and Fastify starters pass `authServerUrl` and `audience` into `requireAuth`, so a scaffolded API accepts the auth API's access token from a native client alongside browser cookies, and move to `@seamless-auth/express` 0.16 and `@seamless-auth/fastify` 0.7.

### Patch Changes

- d251699: The API starters connect to a managed database again when `DB_SSL_REJECT_UNAUTHORIZED=false`.

  Both starters translate `sslmode=require` on `DATABASE_URL` into Sequelize's `dialectOptions.ssl`,
  with `DB_SSL_REJECT_UNAUTHORIZED` deciding whether the certificate is verified. Sequelize then
  read the same `sslmode` for itself and let pg-connection-string's reading of it replace those
  options, so the certificate was verified whatever the variable said. Against Amazon RDS, whose
  CA is not in Node's trust store, the app failed to start with `unable to get local issuer
certificate` while the migrations, which sequelize-cli connects on its own, ran fine a moment
  earlier.

  `withoutSslMode` takes `sslmode` out of the string Sequelize is constructed with, after
  `buildSslOptions` has read it. Nothing changes for a project on the discrete `DB_*` variables.

## 0.14.0

### Minor Changes

- 724a6cb: Move the API starters onto the adapters that forward the browser's user agent.

  `@seamless-auth/express` goes from 0.14.0 to 0.15.0 and `@seamless-auth/fastify` from 0.5.0 to
  0.6.0. Both now send the browser's `User-Agent` to the auth API as
  `x-seamless-client-user-agent` on every proxied call, beside the client address they already
  forward.

  The auth API records a device class on every audit row from that header and reports sign-in
  outcomes by it (`GET /internal/metrics/sign-ins`, `seamless-auth-api` 0.13.0). The adapter is the
  only client the API sees, so a project on the older adapters has every row recorded as the
  adapter's own user agent and the breakdown by device reads `unknown` for every sign-in. The
  adapters also pass the new metrics route through, which the admin console's Overview reads.

  The starters needed the version and nothing else. `createSeamlessAuthServer`, `requireAuth`,
  `requireRole` and `SeamlessAuthUser` are unchanged, and nothing here forwards anything a browser
  did not already send. The React starters stay on `@seamless-auth/react` 0.12.0; the token the
  API mints gained a claim the client never reads.

## 0.13.0

### Minor Changes

- 4fd56e9: Move the starters onto the auth packages that put passkey enrolment behind a
  session.

  `@seamless-auth/react` goes from 0.11.0 to 0.12.0 in both React starters,
  `@seamless-auth/express` from 0.13.0 to 0.14.0, and `@seamless-auth/fastify`
  from 0.4.0 to 0.5.0.

  These three are one release. `/webAuthn/register/start` and
  `/webAuthn/register/finish` used to accept the ephemeral token the auth API mints
  from an email address alone, so anyone who knew an address could enrol a
  credential against that account and sign in as its owner. Both routes now read
  the access session instead. The auth API stopped accepting the old token in
  0.11.0, and there is no safe order between the two sides: an older adapter sends
  what the API refuses, and these adapters send what an older API refuses, so
  enrolment answers 401 until both have landed. Point a scaffolded project at
  `seamless-auth-api` 0.12.0, the current release.

  No shipped flow loses a step. Registration proves an address with an email OTP
  and verifying it issues a session, so the client already holds one by the time
  the passkey screen appears. An application built on an older starter that offered
  enrolment before verifying an address has to move that call after it.

  The starters needed the version and nothing else. `createSeamlessAuthServer`,
  `requireAuth`, `requireRole` and `SeamlessAuthUser` are unchanged, and the
  adapters' other work in 0.14.0 and 0.5.0 is route plumbing behind them: a
  `DELETE /admin/organizations/:organizationId` proxy, and the query string
  restored on `GET /admin/users` and the login-stats endpoint.

  The React bump also adds capability the starters do not use yet. `registerPasskey`
  is now on `useAuth()`, so a settings screen can add a passkey to a signed-in
  account rather than only listing and deleting, and `isUnauthenticated(error)` is
  exported for callers rendering their own enrolment screens.

## 0.12.0

### Minor Changes

- 1238425: Move the starters onto the current Seamless Auth packages.

  `@seamless-auth/react` goes from 0.9.0 to 0.11.0 in both React starters,
  `@seamless-auth/express` from 0.12.0 to 0.13.0, and `@seamless-auth/fastify`
  from 0.3.1 to 0.4.0. These are all 0.x minors, so a caret range on the old
  version would never have resolved to them and a scaffolded project stayed on
  the versions pinned here however long ago.

  The adapter bumps are pass-through. Both now forward a `redirectUri` from the
  magic link request body to the auth API, and neither changes a type or a route
  the starters touch, so the templates only needed the version.

  The React bump drops `--seamless-disabled`, which 0.11.0 stopped reading when
  the disabled submit button became the enabled button at reduced opacity rather
  than a filled grey. The token is removed from `shared/react-app/index.css` and
  synced into both starters. Every other `--seamless-*` token behaves as before.

  Two behaviour changes arrive in the bundled screens that no starter code drives.
  The passkey enrolment view no longer asks for a device name before the browser
  prompt, and fills the credential's `friendlyName` with the enrolling device
  instead. The sign-in screen now says why a disabled submit is refusing, in a
  live region under the button.

  The React bump also adds capability the starters do not use yet:
  `AuthProvider` takes a `magicLinkRedirectUri`, `finishOAuthLogin` resolves with
  the `returnTo` the flow asked for, `registerPasskey` accepts an `attachment`,
  and `getPasskeyPolicyErrorCode()` reads a policy refusal off a failed
  registration. The OAuth starter's own callback page still lands on `/`, which is
  what it did before and what `returnTo` resolves to while its login sends none.

## 0.11.0

### Minor Changes

- 6c7ed49: A kit can put a screen's header beside its content, not only above it.

  Every banded screen in every kit ran the same way down the page: a strip of brand
  colour across the top, then the content under it. `Screen` now wraps its regions
  in a `screen-flow` element that resolves to `display: contents` by default, which
  takes it out of the layout entirely, so a screen renders exactly as it did
  before. A kit that resolves it to a grid instead gets the header in a column of
  its own with the content beside it, and the header stays put while the views
  scroll past. Below 64rem it is one column again whatever the kit asked for,
  because a title column beside a table is two unusable columns on a phone.

  `StatRow` measures the space it has rather than the size of the window. Its
  column counts were Tailwind's responsive ones, which read the viewport; in a
  header column about a sixth of the window wide, a desktop still said four across
  and three figures came out as three unreadable slivers. It fills by available
  width now, the same way the card grid already did.

- b91cf44: A band can carry a picture of its subject, or a pattern of it.

  Every band in every kit was a flat panel of brand colour or a window onto the
  backdrop. `Cover` sits behind one in three layers: the source, a tint of the
  brand pair over it, and a measured scrim. Three rather than one background,
  because the thing behind the type has to be allowed to be interesting and the
  type still has to be readable, and ink on a band is derived from the band's own
  fill, so a picture arriving between the two would otherwise decide the contrast
  by luck.

  The tint blends as `color`, taking the hue and leaving the light and shade, which
  is what stops a tinted photograph reading as a photograph with a coloured
  rectangle on it, and what makes any source belong to the application it is in
  rather than to whoever took it.

  The source is a token rather than a prop, so it can be a pattern built from the
  palette, an image the application ships, or nothing, and none of those is a
  decision a page should be making. `--app-cover` is `none` until something sets
  it and every layer is inert while it is, so a band with no cover renders exactly
  as it did before. `Screen`'s banded header and `AuthFrame`'s pitch half both
  carry one, which are the first two surfaces anybody sees.

- 189d77d: A screen with nothing in it yet shows what it is going to look like.

  An empty table under a hero is the first thing the owner of a new application
  sees, and it tells them nothing about what they have just had built. `lib/examples`
  holds rows keyed by the API path a collection loads from, empty in the starter
  and filled by whatever scaffolds the application. `useCollection` returns them
  when the collection comes back with nothing in it, under a new `examples` load
  state, and `RecordList` and `DataTable` say what they are.

  A module rather than a prop, so filling it reaches every screen at once and no
  page has to be written differently to benefit.

  They are never written to the database. A row that exists only on the screen
  cannot be mistaken for a record, cannot be edited into one, and needs no control
  to clear it away: it goes the moment the collection has something real in it,
  including the optimistic record a create puts there before the post lands.

- 3de93b1: The chrome comes in five arrangements, not one.

  A sidebar is a composition, and an application that always opens on one looks
  like every other application that always opens on one, whatever colour it is
  painted. `Navbar` now renders a sidebar, a top bar, a tab strip, a compact icon
  rail, or a cover with no persistent chrome and the links as pills over the first
  band. Which one is `data-shell` on the document element, read by the new
  `useShell` hook, the same way the look is `data-style`. Nothing set means the
  sidebar, so a starter nobody has told renders exactly as it did before.

  The stylesheet carries the shell's own tokens on the same attribute, so the
  markup and the layout cannot disagree about which shell is on: `shell-flow`,
  `shell-width` and a new `shell-offset` that starts a banded screen below a cover
  rather than behind it. The account control keeps its accessible names in every
  arrangement, which is the contract the conformance suite drives.

- 8a639ed: The landing screen has four compositions, not one.

  The `dashboard` archetype is the screen somebody sees first, and it had one
  shape in every application: a band of figures, then a grid of cards. The screen
  with the most work to do was doing the least of it.

  `Screen` now takes a `landing`, and arranges the same three slots four ways. The
  overview is what it has always been. A poster takes the whole window for one
  title, one figure and one action, with everything else below the fold. A notebook
  drops the band entirely and opens on what happened last, with the title inline at
  display size. A contents landing prints the same cards as oversize ruled rows,
  the way a magazine opens.

  A page passes the same props to all four, and a screen that asks for nothing is
  the overview, so nothing that already composes a dashboard changes. The
  composition applies only to `dashboard`: a ledger's header introduces a table,
  and a landing reaching it would spend the fold on a title.

  One thing came out of looking rather than from any check. A notebook has no
  band, and every generated Home passes its figures as `<StatRow onBand>`, which
  is right on the other three landings and paints band ink on the page surface on
  this one. On a light kit that is a headline figure at about two to one against
  its own background. The header with no band now resolves the band's ink to the
  page's, so the figures read wherever they land, rather than the page being asked
  to get the prop right.

- ab66c36: A nav link can carry an icon.

  Optional, because the starter's own screens do not need one and the rail shell
  does: a column four and a half rem wide has room for a mark and nothing else, and
  until now it showed the screen's initial. Whatever scaffolds an application
  supplies the icons, since which one fits a screen is a question about what the
  screen is rather than about how a nav is built.

  Where an icon is given it takes the marker's place at the same footprint, so a
  nav with icons and one without line their labels up in the same position. The
  icon is a component rather than a name, so only the icons an application actually
  uses reach its bundle.

  The icon shows in every arrangement that shows the label, not only in the
  sidebar. Running a generated application was what found that: the top bar, the
  tab strip and the cover's pills were rendering the words with the marks left
  behind, so an application on one of those four shells looked like it had no
  icons at all.

- ad61d4b: On a phone the create form is a button and a sheet, not a stack of inputs.

  At 375 a create panel above or below the thing it creates into is the loudest
  "this is a web form" signal an application gives off, and it pushes the records
  somebody came to read under the fold. `InlineCreateForm` now renders a button
  fixed to the corner and puts the form in a sheet one tap away, closing itself
  once the record is filed. Escape and the backdrop both close it. Nothing changes
  above 64rem, and a form the signed-in role may not use still offers nothing at
  all.

  One form, moved, rather than two in the document behind a media query: two copies
  of the same field names and labels is a worse form for anyone using a screen
  reader and a confusing one to test.

  The wrapper that held the form collapses to `display: contents` when the form
  became a sheet, because a fixed button occupies no space and the view around it
  would otherwise be several rem of blank page. `contents` rather than `none` on
  purpose: `display: none` on an ancestor hides a fixed descendant, so hiding the
  wrapper would have taken the button with it.

- 59e910e: The sign-in page says which application it is on a phone, not only on a desktop.

  `AuthFrame` hid its pitch half outright below 64rem, so somebody opening a shared
  link in a group chat got a sign-in form on a white page: the starter, with none
  of the application on it. That is the screen most people an application is shared
  with actually see first.

  The same band now runs above the form at the height a phone can spare, carrying
  the cover, the application's name in the kit's display face, and one line of the
  pitch. The points list stays behind: three bullets above a form is a page you
  have to scroll before you can sign in.

### Patch Changes

- cdec0bd: The starter's own tests survive being scaffolded into an application.

  This suite runs again inside every application built from the starter, which is
  what makes it a correctness oracle rather than a formality. Two of the tests
  added with the shells and the example rows asserted things that are true here and
  false the moment a scaffold personalises: that the nav carries a link called
  "About", which is a demo page a scaffold removes, and that the examples module is
  empty, which is the first thing a scaffold fills in.

  Both now test what the code does rather than what this template currently holds:
  the nav test asserts every link it finds has somewhere to go and that Home is
  among them, and the examples test supplies its own rows. A suite that fails in
  every generated application is not an oracle, it is a false alarm, and it would
  have sent every build through a repair pass it did not need.

## 0.10.0

### Minor Changes

- 43239a8: feat(templates): name auth cookies per application

  Both API starters (`express` and `fastify`) now read `AUTH_COOKIE_PREFIX` and
  derive `accessCookieName`, `refreshCookieName`, `registrationCookieName` and
  `preAuthCookieName` from it, passing all four to the auth server and the matching
  `cookieName` to `requireAuth`.

  Cookies are scoped by host and ignore the port, so two Seamless applications
  served from the same host share one cookie jar and overwrite each other's
  session. Signing into one signs you out of the other. That is invisible in
  production, where each application has its own domain, and unavoidable in
  development, where they are all on localhost.

  The guard has to be told the name as well as the server. Left on its default it
  looks for `seamless-access` while the server has issued something else, and every
  request 401s while holding a valid session.

  The default prefix is `seamless-`, which reproduces the names
  `@seamless-auth/express` already uses, so an existing project upgrades without
  logging anyone out. `.env.example` and the README table in both starters document
  the variable.

  Note for anyone scaffolding several applications on one host: the variable is
  read but not yet set by `template.json`, so a project created by the CLI still
  gets the default names and still shares a cookie jar with its neighbours. Set
  `AUTH_COOKIE_PREFIX` in the generated `.env` to separate them.

- 1dca3d9: feat(templates): give each style its own voice, and replace generated artwork

  The shared React kit gains a font token per role (`--app-font-display`,
  `--app-font-body`, `--app-font-label`), a `Vista` backdrop component, and
  full-viewport views with scroll-driven transitions. Nothing is downloaded: the
  tokens name system stacks only, so the lever is which of the faces an OS already
  ships each style reaches for.

  `Vista` is a fixed stack of four layers behind the page: two concentrated light
  sources, concentric rings, a slow conic sweep, and a ruled grid. Every layer is a
  gradient built from the application's own two colours, so one component still
  comes out looking like that application, and a style that wants no backdrop sets
  each layer to `none`. It also carries the page background, which is why the shell
  mounts it once and content above it needs `above-vista`.

  Each region a `Screen` renders is now a view. A style decides whether that means a
  block of an ordinary scrolling page or a full height of the window that the page
  settles on, so the same markup is a working tool or an experience without being
  written twice. The reveal animation is ranged over `cover` rather than `entry`,
  because a view as tall as the window never finishes entering and an entry range
  strands it part-way through with its content invisible. Both scroll-driven
  behaviours sit behind `@supports` and `prefers-reduced-motion`, and degrade to
  visible.

  This replaced the per-application SVG motif. A drawing had to be invented on every
  run, came out differently each time, and was reliably the least convincing thing
  on the screen. `Screen`, `AuthFrame` and `EmptyState` no longer accept a `motif`
  prop, and the prop is gone from `types.ts`.

  Also in this change: the `board` archetype now renders a banded header, like every
  archetype except `feed`.

  Breaking for anyone consuming the kit directly: passing `motif` to `Screen`,
  `AuthFrame` or `EmptyState` is now a type error, and the `--app-motif-*` tokens no
  longer exist. Generators that write a `Motif` component alongside a screen need
  updating in step, since the backdrop now belongs to the theme rather than to the
  subject.

- bb91642: feat(kit): give the kit rank, real type, and a vocabulary for meaning

  Three changes to the shared React kit, each of them structural rather than
  cosmetic. A screen built from this starter was reading as a populated wireframe
  rather than as a designed application, and no amount of retuning colour, radius
  or density was going to reach that.

  **Nothing on a screen outranked anything else.** Every screen was a header, then
  N equal figures, then equal cards, then a table. `StatRow` made it worse on
  purpose: past two items it shrank all of them to fit, so the number an
  application exists to show was the same size as the three supporting it. There
  was no hero-figure concept in the kit at all.

  The first stat now renders as a filled panel at half again the figure size, with
  the rest sharing the band beside it, through a new `lead-*` token family. A theme
  that wants no panel sets the fill transparent and gets the size jump alone, which
  is what the ruled and unframed themes do. A screen with genuinely equal figures
  passes `lead={false}`.

  **The kit could not say what things meant.** No badge, no chip, no status, so
  every distinction a reader most needs at a glance was prose inside a card, and
  the three things every application has to say (this went up, this failed, this is
  not settled yet) were said in literal `text-green-600` and `text-red-600`. A
  fixed Tailwind green is the one colour on a page that belongs to no palette, and
  it shows.

  `Badge` ships with five tones reading new `positive`, `negative`, `warn` and
  `accent-soft` roles. `DataTable` columns take `lead` and `quiet`, so the column
  carrying the answer outweighs the raw input beside it. `ActionCard` takes an
  icon.

  **The type was a system stack and nothing else.** The reasoning was that an
  application scaffolded from here may ship anywhere, with no font host to depend
  on, which is about third-party hosts rather than about bundling. Five variable
  families now ship in `public/fonts`, subset to Latin and Latin Extended, served
  from the application's own origin, each with its system stack still behind it. A
  browser downloads only the families it actually renders, so the cost is one or
  two files rather than five. Archivo carries a width axis and is reachable through
  the new `display-stretch` token, which is the whole distance between condensed
  capitals and expanded ones out of a single download.

  Also fixed, all of it visible on screen:

  - `numeric` forced `font-feature-settings: "zero" 1`, so every theme rendered a
    slashed zero whether or not it wanted one. It is a token now.
  - `PageHeader` laid its actions out as a flex row beside the title. At display
    size the headline wraps and the actions wrapped with it, landing under a
    headline mid-paragraph. A display header stacks and gives them their own row,
    aligned the way the theme already aligns its column.
  - A landing screen took the create rail, leaving a 20rem column empty down the
    length of the first screen anyone sees, and opened on a form rather than on the
    overview. It gets the full width now, and the form follows the content.
  - Card titles truncated at rail widths.
  - `sync-shared` compared and copied through a utf8 decode, which would have
    quietly corrupted every font binary the manifest now carries. It works in
    buffers.

  Two claims in the unreleased "give each style its own voice" entry are superseded
  by this one, and both ship in the same release. The type tokens no longer "name
  system stacks only", they name bundled faces with the system stacks behind them;
  and a region of a screen is no longer a full height of the window the page
  settles on. The view-height and snap tokens remain, and remain a theme's to set.
  Nothing sets them.

- a723535: feat(templates): give both React starters a design token layer, an app shell, and a shared UI kit

  Both React starters (`react-vite` and `react-oauth`) now take every colour, radius,
  shadow, duration and type size from custom properties declared in `src/index.css`.
  No component carries a literal colour, so the whole application rethemes from one
  block, and the tokens respond to the OS colour scheme without any `dark:` variants
  in markup.

  On top of that:

  - `layouts/Layout.tsx` and `components/Navbar.tsx` are a persistent sidebar shell
    with full-width content, replacing the centered navbar over a centered column.
    The sidebar reads its own `shell` token family, so a theme can put a deep
    sidebar against light content.
  - `src/components/kit` is a set of composable, token-styled pieces: `Screen`
    (which arranges a page by named archetype), `AuthFrame`, `StatRow`,
    `InlineCreateForm`, `RecordList`, `RecordCard`, `DataTable`, `RankedTable`,
    `ActionCard`, `EmptyState`, `Field`, `Toggle`, `PrimaryButton`, and a
    `useCollection` hook that loads a collection and creates optimistically.
    `kit/Example.tsx` is a worked screen built from them.
  - Each starter's own pages are composed from the kit and use the tokens
    throughout. The OAuth starter keeps its provider-driven sign-in, its callback
    route and its own nav entries.

  The tokens, the shell layout and the kit are identical in both starters and are
  kept that way mechanically: they are edited in `shared/react-app` and copied into
  each template by `npm run sync:shared`, and `npm run validate` fails when a copy
  has drifted. This repository is not published to npm and the CLI copies exactly one
  template directory into a new project, so each template has to carry its own copy
  rather than importing a package.

  Existing projects are unaffected until they scaffold again.

### Patch Changes

- 7512ee6: fix(templates): give both API starters a production image, and make sequelize-cli a runtime dependency

  The API starters shipped a Dockerfile that said `# NOT a production image` in its
  own second line. It ran `npm i` at build time and `tsx watch` as its command, so
  nothing scaffolded from these templates could be deployed without the adopter
  writing their own.

  Both starters now build from one multi-stage file with two targets. `dev` is what
  it always was, the whole toolchain under `tsx watch`, and `docker-compose.yml`
  asks for it by name. `runtime` compiles, installs production dependencies only,
  drops to the `node` user and runs `npm start`. One file rather than two because a
  second Dockerfile is a second thing to keep in step, and these two share every
  layer up to the dependency install.

  The second half is the reason the first half did not work on the first attempt.
  `npm start` runs `scripts/runMigrations.js` before the server listens, and that
  script shells out to `npx sequelize-cli db:migrate`. With `sequelize-cli` declared
  as a devDependency, an `npm ci --omit=dev` image does not contain it, and `npx`
  quietly downloads it from the registry at container start instead of failing:

  ```
  npm warn exec The following package was not found and will be installed: sequelize-cli@6.6.5
  ```

  That is worse than a crash, because it works in development and in any
  environment with open egress. Behind an egress allowlist, which is what a
  generated application is supposed to run behind, the same image dies at boot with
  `EAI_AGAIN registry.npmjs.org`. It also puts an unpinned registry fetch inside the
  startup path of every cold start.

  `sequelize-cli` is therefore a runtime dependency of these templates, because
  `npm start` invokes it, and it is declared as one. The fixed image resolves it
  locally and starts with no network at all.

  Verified on both starters: `dev` and `runtime` both build, the runtime image
  carries `dist/`, `sequelize-cli` and neither `tsc` nor `tsx`, and
  `npx sequelize-cli --version` answers `6.6.5` with `--network none`.

- 417d1c7: fix(kit): draw AuthFrame's band marks from the band's own pair, not the accent

  The bullet marks beside the pitch on the sign-in screen were `bg-accent`, on the
  band. The accent is picked to sit on a surface, so on the band it is whatever it
  happens to be, and a kit that chooses a deep accent loses the marks completely.

  This is not only true of a deep accent. Measured against the palette this repo
  ships, the marks are already at 2.69:1 in light and 1.97:1 in dark, because the
  default accent is a sky blue and the default band is a blue. They are
  `aria-hidden`, so no accessibility check ever failed on them; they were simply
  close to invisible, and in only one theme at a time, which is how it survived
  review.

  `bg-on-band` is the pair the kit keeps for exactly this. It is 5.75:1 and 4.21:1
  against the same two bands, and it follows the band wherever a kit takes it,
  including the styles where the band is a window onto the backdrop rather than a
  panel of colour. `PrimaryButton`'s `onBand` variant already reads from it and
  already explains why; the marks now do the same and carry the rule.

  The rest of the sweep came back clean. Only `Screen` and `AuthFrame` render
  inside `band-fill`, everything `Screen` puts there (`PageHeader`, `StatRow`)
  already takes `onBand` and reads from the band pair, and `StatRow`'s lead panel
  brings its own fill and ink together so it is self-consistent wherever it lands.

- 46bc615: fix(templates): keep `dev` the default Docker target

  The previous change gave both API starters a multi-stage Dockerfile with a `dev`
  target and a `runtime` target, and put `runtime` last. Docker's default target is
  the last stage, so `build: .` silently started producing a production image for
  every existing caller.

  That breaks anything that bind-mounts the source for reload, which is what the
  compose file `seamless-cli` generates does:

  ```yaml
  api:
    build: ./api
    volumes:
      - ./api:/app
      - /app/node_modules
  ```

  The mount lands on top of `/app` and masks the image's compiled `dist`, so the
  container runs `npm start`, finds no `dist/src/index.js`, and exits before it
  listens. The image is correct; the mount hides it. The failure reads as a broken
  build rather than a wrong target, which is what made it worth a comment in the
  file.

  `dev` is now the last stage and therefore the default, which is what every
  existing caller already assumed. Production is opt-in with
  `docker build --target runtime .`, chosen by the thing doing the deploying rather
  than inherited by anything that happens to run `docker build`.

  Nothing about the runtime image changed. It still compiles, installs production
  dependencies only, drops to the `node` user and runs `npm start`.

  One operational note for anyone who hit the broken version: the anonymous
  `/app/node_modules` volume will still hold the production-only modules from the
  failed image, and Docker reuses an existing anonymous volume rather than
  repopulating it, so `npm run dev` fails with `tsx: not found` even after a
  correct rebuild. `docker compose up --force-recreate --renew-anon-volumes api`
  clears it.

- 54affcd: feat(kit): add a seconds-based `clock` stat format

  The kit offered `currency`, `percent` and `duration`, and `duration` takes
  **minutes** and rounds to a whole one. So there was no way to render a figure
  measured in seconds, and no way to show seconds at all.

  Anything a person races, laps, lifts or cooks is measured in seconds and lives
  under an hour, and a generated application handed those numbers has only one
  duration format to reach for. A Hyrox trainer built from these templates rendered
  its predicted finish as **"44h"**: eight 1km runs at 330 seconds is 2640, and
  `formatDuration(2640)` is 44 hours 0 minutes. The same page rendered a 255 second
  SkiErg split as "4h 15m".

  That is not a mistake anyone can see in review. The value is a number, the format
  is named `duration`, and the output is a plausible-looking duration. Only the
  magnitude is wrong, and only if you know what the figure should be.

  `formatClock(seconds)` renders `4:15` and `1:17:15`, and `format: "clock"` selects
  it from `StatRow`, `DataTable` and anywhere else `formatStat` is used. Both
  functions now carry a comment naming their unit, and `StatFormat` documents the
  distinction inline, because that type is the prop surface a generator reads.

  `formatDuration` is unchanged. Minutes are still right for the things that are
  genuinely measured in minutes.

- 7b278e5: fix(templates): declare Sequelize model attributes instead of using public class fields

  The `User` model in both API starters (`express` and `fastify`) declared its
  attributes as `public id!: string`. Sequelize installs its attribute getters and
  setters on the prototype, and a public class field is emitted as an own property
  initialised to undefined, which shadows them: `user.id` reads undefined while
  `user.get("id")` returns the row's value. Sequelize warns about this at model
  init. `declare` emits no field at all, so the accessors survive.

  Whether the field is emitted depends on `useDefineForClassFields`, which follows
  `target`. Both starters compile at `target: ES2020`, where the field is erased
  and the shadowing does not occur, so this is a guard rather than a repair of
  behaviour anyone is seeing today. It matters because the guard is what keeps a
  later `target` bump from silently breaking every model: at ES2022 the same code
  returns undefined for every attribute, and the first symptom is a query built
  with an undefined parameter on a handler that filters by `req.appUser.id`.

- d6146d6: feat(kit): mark the generated sign-in screen with Seamless Auth and Seamless Idea

  Every generated application is shared with the handful of people it was made
  for, and every one of them signs in. That screen is the largest owned surface the
  company has, it grows with the fleet, it costs nothing, and it said nothing at
  all.

  `AuthFrame` now carries two lines under the form:

  - **Secured by Seamless Auth**, to `seamlessauth.com`. Most of the people
    reading it are about to use passwordless sign in for the first time, and
    naming it is the only distribution the auth product gets from the fleet.
  - **Made with Seamless Idea**, to `seamlessidea.com`.

  Restraint is the whole design. They sit under the sign-in screens rather than
  beside them, at footnote size in the muted ink role, centred, with no logo and no
  lockup. A generated application has to feel like its owner's, and a banner across
  the top would undo the thing that makes personal software worth having. Both
  links open in a new tab so that nobody mid-sign-in loses the page, and they carry
  `noopener` without `noreferrer`, because the referrer is the only way either
  product ever sees that a generated application sent someone.

  There is no switch to turn them off. The templates are copied into the owner's
  project, so the lines can always be deleted; whether a paid tier removes them is
  a decision for the CLI rather than a prop on the kit.

- 5a13319: feat(kit): add an opt-in live refresh to `useCollection`

  `useCollection` loaded once. Anything built from these templates where more than
  one person is looking at the same records went stale the moment somebody else
  posted, and the only way out was a reload button the reader had to know to press.

  The obvious fix is a socket server, and it is the wrong shape for what these
  templates generate: an Express API behind a load balancer, with the auth wiring
  off limits. A socket means a second server, a second protocol and an auth
  handshake to go with it. A poll plus a refresh on focus is the same seam at a
  fraction of the cost, and for a group of a dozen people it is not tellable from
  realtime.

  ```ts
  const { records, create } = useCollection<Message>("/messages", {
    live: 5000,
  });
  ```

  `live` is off by default, so every existing call site behaves exactly as before.
  When it is set, the collection refetches on that interval and also whenever the
  window is focused or the tab becomes visible again, which is what a phone taken
  out of a pocket needs: current on the first look, not one interval later.

  A refresh is deliberately quieter than a load:

  - it never sends the screen back to its loading skeleton, so records swap
    underneath the reader instead of flashing;
  - it never clears an error, because the reader may be part way through one, and a
    refresh that fails at all is silent and simply tried again on the next tick;
  - it keeps a record whose create is still in flight, so an optimistic row is not
    taken off the screen by a poll that answered before the post landed.

  `refresh()` joins `reload()` on the returned object for the cases a screen knows
  about a change itself. `reload()` is unchanged, loading state and all, which is
  what a retry button wants. `UseCollection<T>` only gained a member, so nothing
  that reads the hook needs touching.

- b7b9a89: feat(kit): tell somebody the API is waking up, instead of failing at them

  An application whose API scales to zero costs a fraction of one that does not,
  and the price is that the first request after an idle spell wakes the task and
  takes tens of seconds. Until now the front end had nothing to say about that. A
  sleeping API produced whatever a failed fetch produces, which to a visitor is
  indistinguishable from a broken link.

  The person who meets the cold path is never the owner. The owner's first view
  happens seconds after the build, while the task is still warm. The cold path
  belongs to somebody who was sent a link days later, has never seen the
  application before, and is deciding what they think of the whole thing in that
  one moment.

  **`apiFetch` now throws an `ApiError`** carrying the `status` and a `waking` flag.
  A 502, 503 or 504 is a load balancer with nothing healthy behind it yet. So is a
  fetch the browser rejected outright, because a load balancer's own 503 carries
  none of the API's CORS headers and therefore reaches the page as no answer at
  all rather than as a status. Being offline is ruled out, since the browser is
  sure about that one, and a missing `VITE_API_URL` is deliberately left as the
  plain configuration error it has always been: dressing that up as an API that is
  about to answer would leave the screen waiting patiently forever.

  **`useCollection` waits it out.** A first load that fails this way puts the
  collection into a new `waking` state and retries with backoff, capping at eight
  seconds and giving up after about a minute and a half, which is comfortably
  longer than a cold start. It recovers on its own with nobody pressing anything.
  Retries keep the waking state rather than flashing the skeleton, the pending
  retry is cancelled on unmount and when the path changes, and giving up resets
  the window so a retry button gets the whole wait again rather than an instant
  refusal.

  **`LoadState` gains `waking`, and `RecordList`, `DataTable` and a new
  `WakingState` render it**: a calm panel that says the application sleeps while
  nobody is using it, that this takes a few seconds, and that there is nothing to
  do. It is announced politely to assistive technology, it takes no props so that
  every generated application says it the same way, and it is neither a skeleton
  nor an error, because it is neither.

## 0.9.0

### Minor Changes

- 624e3a6: Move both API starters to PostgreSQL 18.

  `seamless-cli` now scaffolds and conformance-tests PostgreSQL 18, so a project created by
  `seamless init` was naming two different majors in the same directory: `postgres:18` in the
  CLI-generated compose file and `postgres:16-alpine` in the API starter copied in beside it. Both
  starters now pin `postgres:18-alpine`.

  The volume mount had to move with the tag. PostgreSQL 18+ images store data in a major-versioned
  subdirectory (`/var/lib/postgresql/18/docker`), so the mount is now `/var/lib/postgresql` rather than
  `/var/lib/postgresql/data`. Keeping the old path is not a cosmetic mismatch: the container treats the
  mount as unused and refuses to start with `Error: in 18+, these Docker images are configured to store
database data in a format which is compatible with "pg_ctlcluster"`. See docker-library/postgres#1259.

  This does not touch an existing project. Starter files are copied in at scaffold time, so a project
  keeps the compose file it was created with. Only newly scaffolded projects get 18, on a fresh volume.

- acedd3f: Move both React starters to `@seamless-auth/react` `^0.9.0`.

  0.9.0 makes the bundled auth screens themeable. Every colour in them now reads from a `--seamless-*`
  CSS custom property with the previous literal as its fallback, so a project can match the auth UI to
  its brand by setting those variables on `:root` or on any ancestor of `<AuthRoutes />`.

  The upgrade is additive. The public API is unchanged between 0.8.0 and 0.9.0, and a template that
  sets no variables renders exactly as it did before, so neither starter needed a source change. Both
  were installed, built, and linted against 0.9.0.

- b722574: Give every template a working test, lint, and format setup out of the box.

  All four starters (React Vite, React OAuth, Express, Fastify) now ship Vitest with tests that pass
  on a fresh `npm install`, Prettier alongside the existing ESLint config, and the same script names:
  `typecheck`, `lint`, `lint:fix`, `format`, `format:check`, `test`, `test:watch`, `test:coverage`,
  and a `check` that runs the whole gate in one command.

  The tests cover the configuration and startup logic that decides whether a scaffolded project runs
  at all, and need no database, auth server, or network:

  - API starters: connection-string resolution (including `sslmode` and credential escaping) and the
    boot-time environment check, including the placeholders `seamless init` writes into a managed
    `DATABASE_URL`.
  - Web starters: API origin resolution across the container-injected config and `VITE_API_URL`, URL
    joining and error handling in `apiFetch`, and a component test. The OAuth starter also covers its
    callback route with the SDK and router stubbed.

  Also in this change:

  - ESLint now covers the whole project in the API starters rather than `src` only, and uses Node
    globals instead of browser globals. That surfaced an unused catch binding in
    `scripts/runMigrations.js`, now fixed.
  - `eslint-config-prettier` is wired in so lint and format never disagree about the same line.
  - The API starters build with a `tsconfig.build.json` that keeps tests out of `dist/`, while
    `npm run typecheck` still checks them.
  - CI runs typecheck, lint, format check, tests, and build for every template on pull requests.

## 0.8.1

### Patch Changes

- 785eb7e: Fix registration failing in the Fastify API starter.

  Registering against the scaffolded API returned a 500 with
  `TypeError: option maxAge is invalid: 300`. The auth server sends the registration response's `ttl`
  as the string `"300"`, and the Fastify adapter passes it to a cookie library that requires an
  integer. The Express starter never showed this because its adapter multiplies the value into
  milliseconds, which coerces the string.

  `@seamless-auth/core` 0.12.1 parses the lifetime before it reaches an adapter, which fixes the
  starter without waiting on the auth server to send a number. It arrives here through
  `@seamless-auth/fastify` 0.3.1.

  The template's committed lockfile is what pinned the broken version, so the lockfile change is the
  functional part of this.

## 0.8.0

### Minor Changes

- 6abdb46: Move the templates onto the Seamless SDK releases that let a user finish registration without a
  passkey.

  Registration used to end on a screen with one control on it. A user who did not want a passkey, or
  whose device could not make one, had no way forward. `@seamless-auth/react` 0.8.0 offers a skip when
  the instance has a login method other than `passkey` enabled, and says plainly when it does not.

  The web and API templates have to move together for that to work. The skip is gated on reading
  `GET /system-config/public` from the auth server, and the adapters serve routes from an explicit
  list, so the React templates on 0.8.0 need an API template that proxies the new route. A web
  template upgraded on its own would read nothing, and fall back to showing no skip at all.

  - `@seamless-auth/react` 0.7.0 to 0.8.0 in both React templates
  - `@seamless-auth/express` 0.11.0 to 0.12.0
  - `@seamless-auth/fastify` 0.2.0 to 0.3.0

### Patch Changes

- 71fb00b: Fix two boot-time footguns in the Fastify API starter.

  `PORT` is read with `||` rather than `??`, so an empty `PORT=` in `.env` falls back to 3000. It
  previously reached `Number("")`, which is `0`, and Fastify binds port 0 to a random free port, so the
  API came up somewhere nobody was looking.

  `pino-pretty` moves from `devDependencies` to `dependencies`. The logger loads it for any `NODE_ENV`
  other than `production`, so an install that omitted dev dependencies, which is the usual shape of a
  staging deploy, failed to boot on a missing transport target.

## 0.7.0

### Minor Changes

- 7eb4777: Add a Fastify API starter, so the backend prompt in `seamless init` is a real choice.

  `templates/api/fastify` serves the same surface as the Express starter, on the same Postgres and
  Sequelize setup and the same environment contract: the Seamless Auth plugin at `/auth`, the admin
  console proxied at `/console` behind `SERVE_ADMIN_CONSOLE`, a local `User` resolved from the session
  and exposed as `request.appUser`, and `GET /beta_users` gated by role. It is registered as `beta` in
  the registry, which the CLI offers and labels as such.

  Where Express orders middleware, this orders Fastify scopes, and that is the whole access-control
  story. The console proxy sits on the root instance, outside the CORS scope and the session guards,
  because it serves same-origin static content that has to load for a signed-out admin. CORS, the auth
  plugin, and the guarded routes live in an encapsulated scope below it. The guarded scope registers
  `@fastify/cookie` for itself: the auth plugin registers it too, but that registration is
  encapsulated to the auth routes, so `requireAuth` and `getSeamlessUser` in a sibling scope would
  otherwise see no cookies and reject every request.

  Logging is Fastify's own pino instance rather than a second logger alongside it, so the adapter's
  diagnostics (it logs through `request.log`) land in the same stream as the application's.

  This starter's `.env.example` ships a `COOKIE_SIGNING_KEY` and `API_SERVICE_TOKEN` that are long
  enough to boot. The adapter refuses to start on a secret under 32 characters, so the documented
  `cp .env.example .env && npm run dev` path has to start from values that clear it.

  Requires `@seamless-auth/fastify` 0.2.0 or later, the first release with `seamlessConsoleProxy`.

### Patch Changes

- a5c644d: Ship secret placeholders of at least 32 characters in the Express template's
  `.env.example`.

  `@seamless-auth/express` runs `assertSecrets` from `@seamless-auth/core`, which
  throws when `cookieSecret` or `serviceSecret` is shorter than 32 characters. The
  committed defaults were `COOKIE_SIGNING_KEY=somethingSecret` (17) and
  `API_SERVICE_TOKEN=GRAB_FROM_SEAMLESS_AUTH_PORTAL` (30), so the local path the
  README documents (`cp .env.example .env && npm run dev`) died at startup with
  "cookieSecret must be at least 32 characters". A project scaffolded by
  `seamless init` was unaffected, because the CLI fills `COOKIE_SIGNING_KEY` from
  `{{secret:32}}` and only fills `API_SERVICE_TOKEN` when there is a portal token.

  Both placeholders are now long enough to boot, and the comments state the
  minimum, matching the Fastify template.

## 0.6.0

### Minor Changes

- fcee28e: Move the templates onto the current Seamless packages: `@seamless-auth/react` `^0.7.0` in both React
  templates, and `@seamless-auth/express` `^0.11.0` in the Express API template.

  React 0.7.0 sources its types from `@seamless-auth/types` rather than maintaining a parallel set, so
  the session page now shows the user's last login and each passkey's registration date, both of which
  the API already sent but the older types did not describe. Timestamps are ISO strings on the wire, so
  the page no longer has to accept a `Date` that never actually arrived, and `roles` is required rather
  than optional.

  The OAuth callback screen reads the auth server's failure code through the new `getOAuthErrorCode()`
  and gives each of `oauth_missing_email`, `oauth_email_not_verified`, and `oauth_missing_subject` its
  own message. All three are conditions at the provider that retrying cannot fix, so the previous
  "please try again" was advice that could not work. Any other failure keeps the generic message.

  Express 0.11.0 needs no template changes. Its breaking change splits `error` into `errorCode` and
  `errorBody` on the handler result types, which only affects code importing handlers from
  `@seamless-auth/core` directly; the template uses `createSeamlessAuthServer`, `requireAuth`, and
  `requireRole`, whose HTTP responses are unchanged.

  Fixes the auth route paths in the React starter README, which still listed the mixed-case spellings
  (`/passKeyLogin`, `/verifyPhoneOTP`, `/verifyEmailOTP`, `/registerPasskey`, `/magiclinks-sent`) that
  SDK 0.5.0 renamed and no longer serves.

- f53c54a: Add a session inspector page to both web templates, and fail fast on missing configuration.

  Both React templates gain a protected `/session` route that renders what the SDK actually knows
  about the current session: the issued claims, roles, organization context, step-up freshness with
  its expiry, and the registered passkeys, plus buttons to re-read the session and sign out
  everywhere. The raw `JSON.stringify(user)` dump moves off the home page into a collapsed block
  there, so the first authenticated screen reads as an app rather than a debug view.

  `RequireAuth` no longer swaps in the loading screen while an already-authenticated page re-reads
  its session, which previously unmounted the page and discarded its state.

  Missing configuration now stops the templates with a message that names the variable. The Express
  API asserts `AUTH_SERVER_URL`, `COOKIE_SIGNING_KEY`, `API_SERVICE_TOKEN`, `JWKS_KID`, and its
  database settings before the server is built, reporting every problem at once instead of failing as
  a 500 on the first authenticated request; it also catches a `DATABASE_URL` still carrying the
  placeholder credentials `seamless init` writes, and warns on an empty `UI_ORIGINS`. The web
  templates render a configuration page when `VITE_API_URL` is unset, rather than pointing every auth
  request at their own origin.

### Patch Changes

- 1e62a3d: Bump both React templates (react-vite and react-oauth) to `@seamless-auth/react`
  `^0.6.0`. The only public type change in `0.6.0` is the removal of the
  `bootstrapToken` field from `RegisterInput`, which neither template used, so no
  template source changes are required.

## 0.5.0

### Minor Changes

- b256dac: The express starter now accepts a `DATABASE_URL` connection string, and enables TLS when it carries
  `sslmode=require`. A managed Seamless database is handed out as a connection string and accepts
  external connections over TLS only, which the starter could not do: it read the discrete `DB_*`
  values and set no SSL option, so a managed database was unreachable from it.

  Resolution is shared by the runtime and the migrations, so `sequelize-cli` targets the same database
  the app does. `DATABASE_URL` wins when set; the local Docker stack keeps using the `DB_*` values.

  Certificate verification stays on. `DB_SSL_REJECT_UNAUTHORIZED=false` is available for a certificate
  that does not chain to a public CA.

  `template.json` declares a `{{databaseUrl}}` env placeholder so the CLI can populate it.

### Patch Changes

- 6277b98: Drop the dev `sendBootstrapInviteEmail` handler from the Express API template.

  The Seamless Auth API removed the admin bootstrap invite flow, so it no longer emits a
  `bootstrap_invite_email` delivery and the handler could never fire. The first admin is now granted
  through `OWNER_EMAIL` instead. Scaffolded projects keep the OTP and magic-link dev handlers, and the
  `NODE_ENV` notes in `.env.example` and the template README no longer mention bootstrap-invite links.

## 0.4.0

### Minor Changes

- 1a5bd00: Set `NODE_ENV=development` in the Express template's `.env.example`.

  The template's dev messaging handlers (which log OTP, magic-link, and
  bootstrap-invite links to the API console instead of sending real email/SMS) are
  gated on `NODE_ENV === "development"`. Without the variable set, `messaging` was
  `undefined`, so the adapter never requested external delivery and local auth
  links appeared nowhere — not in the API logs and not in the CLI. Shipping the
  flag in `.env.example` (loaded via `env_file` in Docker and by `dotenv` for
  local `npm run dev`) makes local delivery work out of the box.

## 0.3.0

### Minor Changes

- e367c56: Make the Express API template's admin-console proxy opt-in via `SERVE_ADMIN_CONSOLE`.

  The `createSeamlessConsoleProxy` mount at `/console` is now gated on
  `SERVE_ADMIN_CONSOLE=true` (the default in `.env.example`). Set it to `false`
  when the dashboard is hosted elsewhere — a standalone container or not at all —
  and the proxy is skipped. This lets a scaffold choose between serving the console
  from the API and running it as a separate service without editing source.

  `template.json` exposes the flag as `{{serveAdminConsole}}` so the CLI can
  pre-configure it, and now requires `cliMin` `0.10.0`.

- 62da514: Serve the Seamless admin dashboard from the Express API template. The template
  now mounts `createSeamlessConsoleProxy` at `/console`, so the dashboard loads
  from the API's own origin and shares the cookie scope of its `/auth` routes,
  with no separate dashboard deployment.

  The proxy is mounted ahead of the CORS allowlist and `requireAuth`. The console
  is same-origin static content rather than a cross-origin API call, so gating it
  on `UI_ORIGINS` would reject the SPA's own asset requests (its module script is
  `crossorigin`, so the browser sends an `Origin` header and the allowlist returns
  an error). It also has to load for a signed-out admin, who then signs in through
  `/auth`.

- 1ee9ce6: Log OTP and magic-link tokens to the console in the Express API template when
  running in development. The template now passes a `messaging` option to
  `createSeamlessAuthServer` with dev-only handlers, which routes delivery through
  the adapter so codes appear in the API logs without a mail or SMS provider. The
  handlers are gated on `NODE_ENV=development` and must be replaced with real
  transports before deploying.
- ee3aa99: Upgrade the Express API template to Express 5 and `@seamless-auth/express` 0.8, which requires
  `express >= 5.0.0` as a peer dependency. The template's `@types/express` was already on v5, so the
  runtime and its types are now aligned.
- 4ba52b8: Update the React OAuth template for the `@seamless-auth/react` 0.5 result-object
  API. Every SDK call now resolves to `{ data, error }` instead of returning the
  payload directly or throwing, so the login page reads providers from
  `data.providers`, the provider redirect reads `data.authorizationUrl`, and the
  OAuth callback checks `error` rather than a `.catch` that the SDK no longer
  triggers. The template now depends on `@seamless-auth/react` `^0.5.0`.
- e8a8eda: Pin the templates to the published Seamless Auth SDK releases: the Express API
  template now depends on `@seamless-auth/express` `^0.9.0`, and the basic React
  (Vite) template on `@seamless-auth/react` `^0.5.0`. The React OAuth template was
  already moved to `^0.5.0` alongside its result-object migration.

### Patch Changes

- 9d291f5: Document the admin console in the Express API template README: the `/console`
  route, why the proxy is mounted ahead of CORS and `requireAuth`, and the auth
  server requirement that comes with it. Passkey ceremonies started in the console
  carry this API's origin, and WebAuthn verification checks it, so that origin has
  to be listed in the auth server's `ORIGINS` or sign-in and step-up fail at the
  finish step while the challenge starts normally.
- 58aec6c: Fix the Express template rejecting its own same-origin requests. Now that the API
  serves the admin console at `/console`, the console calls the API from the API's
  own origin. Browsers omit `Origin` on a same-origin GET but send it on
  POST/PATCH/DELETE, so with only `UI_ORIGINS` allowed the console's reads
  succeeded while every write was refused. Requests whose `Origin` matches the
  server's own host are now treated as same-origin and allowed.

  Disallowed origins are also refused by withholding the CORS headers instead of
  passing an error to the `cors` callback, which previously answered them with a
  500 and made the cause hard to read. Cross-origin preflights from unknown origins
  still receive no `Access-Control-Allow-Origin`, so they remain blocked.

- e8a4cd4: Drop the dead `issuer` option from the Express API template. `@seamless-auth/express` removes `issuer` from `SeamlessAuthServerOptions` (it moved the silent-refresh service token to the fixed M2M contract constants, so the adopter-supplied value reached nothing), and passing it is now a type error. The template no longer sets `issuer`, and `APP_ORIGIN`, whose only consumer was that option, is removed from `.env.example` and the README.

## 0.2.4

### Patch Changes

- 5cd6c21: Make the templates run cleanly and document the managed connect path.

  Express: fix the production `npm run start` path, which was broken two ways. Compiled ESM used extensionless relative imports that Node could not resolve at runtime, and the migration runner pointed at `dist/config/config.js`, which `tsc` never emits. Relative imports now carry `.js` extensions and the runner always uses the source `config/config.js`. Add the `docker-compose.yml` the README and `docker:*` scripts referenced but that did not exist (local Postgres plus the API), switch those scripts to `docker compose` (v2), and rewrite the README to match the actual template while documenting both the local and managed (CLI-filled) paths.

  Web (react-vite and react-oauth): drop the unused `VITE_AUTH_SERVER_URL` from each `template.json` and from the runtime config type. Both apps reach the auth server through the API, so `VITE_API_URL` (`{{apiUrl}}`) is the only value the CLI fills. Both READMEs now document the local and managed paths.

## 0.2.3

### Patch Changes

- f84a69c: Bump the bundled Seamless Auth SDK versions in the templates. The React templates (react-vite and react-oauth) move to `@seamless-auth/react` `^0.4.0`, which adds TOTP (authenticator app) support, and the Express template moves to `@seamless-auth/express` `^0.7.0`, which pulls in `@seamless-auth/core` `0.7.0`. Both are additive upgrades that keep the existing public APIs, so no template source changes are required.

## 0.2.2

### Patch Changes

- 10b6c42: Rename the web templates' build file from `dockerfile` to `Dockerfile` so `docker compose build` finds it on case-sensitive filesystems (Linux/CI). Previously a scaffolded project's web build failed there while working on case-insensitive macOS. Also document the `alias`, `verify.flows`, and `setup.oauth` manifest fields, and expand the react-oauth OAuth provider setup guide (including manual Apple steps).

## 0.2.1

### Patch Changes

- 65d3b43: Publish a GitHub Release on each version. When the "version packages" PR merges, the release step now creates an official GitHub Release for the new v<version> tag, with notes drawn from the matching CHANGELOG.md section, in addition to pushing the tag. The step is idempotent: it skips tag creation and release creation when either already exists.
- a5085f5: The react-oauth template now declares `setup.oauth` in its manifest, so the Seamless CLI prompts for OIDC providers and their credentials when this template is scaffolded and wires them into the auth server.

## 0.2.0

### Minor Changes

- 2d4518e: Add a react-oauth use-case template: an OAuth-first React (Vite) starter that lists the auth server's configured OAuth providers and completes the login on a callback route. Registered with alias "oauth" (for `seamless init --oauth`) and a verify block scoping its conformance to the oauth flow. Also give react-vite the alias "basic".

## 0.1.1

### Patch Changes

- 0f1fa91: Run conformance from the repo root. Add a root conformance workflow that tests the templates against the ecosystem on PRs via the seamless-cli reusable workflow, and remove the inert per-template GitHub workflow that was carried over from the standalone starter (it did nothing here and leaked into scaffolded projects).

## 0.1.0

### Minor Changes

- Initial templates release: React (Vite) and Express starters, the registry and manifest tooling, and validation plus build-smoke CI.
