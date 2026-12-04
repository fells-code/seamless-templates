# Seamless Auth SvelteKit Starter

A SvelteKit single-page app (Svelte 5, `adapter-static` with an `index.html` fallback, Tailwind) with Seamless Auth wired in through `@seamless-auth/svelte`. The
Seamless CLI copies it into `web/` when you run `seamless init --svelte`, beside the api template you
choose, and any api template works with it.

## What This Starter Shows

- The binding's bundled sign-in screens (passkeys, email codes, magic links, OAuth when configured)
- Route guards that keep signed-out visitors on the sign-in screens
- A top bar with the account menu and logout
- A page gated by the `betaUser` role that calls a protected API route with `authorizedFetch`
- The same design tokens and fonts as the React starter (`src/index.css`, synced from
  `shared/react-app` in seamless-templates)

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

The app runs on http://localhost:5173 and expects the companion API on http://localhost:3000.

## Configuration

The app reads one value, the API origin, from `VITE_API_URL`. The api templates mount the Seamless
Auth adapter at `/auth`, so every auth request goes to `VITE_API_URL` plus `/auth/...`. There is no
separate auth server URL here: all traffic goes through the API.

`VITE_API_URL` in `.env` (see `.env.example`): the companion API origin, read at build or dev time. In the container image, `API_URL` is written into `config.js` as `window.__SEAMLESS_CONFIG__` at startup by `entrypoint.sh`, and wins over `VITE_API_URL`.

With no API origin the app renders a configuration page naming the variable, instead of sending every
auth request to its own origin.

When you scaffold with `seamless init` against a managed instance, the CLI fills `VITE_API_URL` with
your project's API URL (`{{apiUrl}}` in [template.json](template.json)).

## Where the session lives

[src/lib/auth.ts](src/lib/auth.ts) creates one session at module level with `createSeamlessAuth`,
and every page reads it through `getSeamlessAuth()`. That is safe only because this app never
renders on a server: [src/routes/+layout.ts](src/routes/+layout.ts) sets `ssr = false`, so the
module runs in each visitor's browser and holds that visitor's session alone.

Do not keep a module-level session if you turn `ssr` on. On a server a module is shared by every
request it handles, so one visitor's session state could render into another visitor's page.
Under server rendering, create the session per request instead (in the root `+layout.svelte`,
handed down with `setSeamlessAuth`, never in a module shared between requests) and pass
`initialSession` from your server adapter, as the "Server rendering" section of the
[`@seamless-auth/svelte` README](https://github.com/fells-code/seamless-auth-js/tree/main/packages/svelte#server-rendering)
describes. Never forward the browser's cookies to the adapter's `/auth/users/me` from the server.

## Permissions

The beta page calls `GET /reports` and lists the reports (`src/routes/(app)/beta/+page.svelte`, with
`hasPermission` from `@seamless-auth/svelte`) only when the signed-in user holds the `reports:read`
permission. That check only decides what to show: the API's permission guard on `GET /reports` is
what enforces, and it refuses a session without the permission whatever the UI renders. The
permissions come from the last session read, so a new grant shows up after the next sign-in.
`reports:read` is the example permission in every Seamless starter, and the API starters serve `GET
/reports` behind it.

**This needs Seamless Auth API v0.23.0 or later.** An older API issues
access tokens with no `permissions` claim, so the user carries no permissions on API v0.22: the UI
stays hidden and the API answers 403 to everyone.

To grant it once your auth server runs v0.23:

1. Sign in to the admin console as an admin with `admin:write` (the `OWNER_EMAIL` account
   `seamless init` sets up has it), with a passkey or authenticator app enrolled: permission
   changes need a fresh step-up.
2. Add a `reportViewer` role to the instance's `available_roles`, on the console's system config page
   or with `seamless config set available_roles`. That replaces the whole list, so include the
   roles you already have (`seamless config get available_roles` shows them).
3. Create the permission `reports:read`, and grant it to the `reportViewer` instance role.
4. Give your user the `reportViewer` role.
5. Sign in again. An access token carries the permissions it was issued with, so a grant reaches
   a session at its next token.

The console's Roles page manages permissions and the roles that grant them. It needs console v0.13.0 or later.
The page makes these calls on the auth server, which you can also script from a stepped-up admin session:

```text
POST /admin/permissions                              {"name": "reports:read"}
PUT  /admin/roles/instance/reportViewer/permissions  {"permissions": ["reports:read"]}
```

The `PUT` replaces everything the role grants, so list any permissions it already has.

## Scripts

| Script           | What it does                                 |
| ---------------- | -------------------------------------------- |
| `npm run dev`    | Development server on port 5173              |
| `npm run build`  | Production build                             |
| `npm run check`  | Typecheck, lint, format check and unit tests |
| `npm run test`   | Unit tests, with no API or auth server       |
| `npm run format` | Format with Prettier                         |

## Docker

The `Dockerfile`'s default target serves the production build with unprivileged nginx on port 8080, writing
`API_URL` into `config.js` at startup, so one image runs against any API:

```bash
docker build -t my-web .
docker run -p 5173:8080 -e API_URL=http://localhost:3000 my-web
```

Its `dev` target runs the development server instead.

nginx sends a Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff` and a Referrer-Policy on every
response, written by `entrypoint.sh` at start. It adds the origin of `API_URL` to the policy's
`connect-src`, so the app can reach only its own origin and that API. A page that loads from another
origin (an analytics script, a CDN font) needs that origin added to the policy in `entrypoint.sh`.

## Learn More

- [SvelteKit bindings](https://github.com/fells-code/seamless-auth-js/tree/main/packages/svelte)
- [Seamless Auth documentation](https://docs.seamlessauth.com)

## License

Apache-2.0. See [LICENSE](LICENSE).
