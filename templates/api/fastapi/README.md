# Seamless Auth Python (FastAPI) Starter API

A Python + [FastAPI](https://fastapi.tiangolo.com) + Postgres API starter wired for
[Seamless Auth](https://seamlessauth.com) server-mode authentication, on the
[seamless-auth](https://pypi.org/project/seamless-auth/) adapter.

This starter is scaffolded by the Seamless CLI:

```bash
npx seamless-cli init my-app --api=fastapi
```

It gives you a Postgres-backed API that mounts the Seamless Auth adapter at `/auth`, resolves the
current user from the session, and protects an example route by role. It mirrors the Express
starter, so the web and mobile starters work with it unchanged.

## Features

- The Seamless Auth adapter at `/auth`: OAuth, magic link, OTP, WebAuthn, logout, session,
  organization and step-up routes, driven by the auth server's adapter manifest.
- The admin dashboard served from this API at `/console` when `SERVE_ADMIN_CONSOLE=true`.
- Automatic user resolution: every authenticated request finds or creates a local `users` row keyed
  by the Seamless Auth user id. A new row takes its email and phone from the auth server's profile.
- Role-based access: `GET /beta_users` requires the `betaUser` role.
- Permission-based access: `GET /reports` requires the `reports:read` permission, through the adapter's guard.
- The session guard accepts the session cookie, or the auth server's access token as a bearer
  credential (how the mobile starter signs its requests), and blocks cross-site state changes on a
  cookie session.
- A boot-time environment check that refuses to start on missing configuration and names every
  problem at once.
- Postgres through psycopg 3, with SQL migrations run on boot. The database is created on first
  boot if it does not exist.
- A Dockerfile with a reloading dev target (uvicorn --reload) and a production target, and Docker
  Compose for a local Postgres plus the API. Dependencies are managed with
  [uv](https://docs.astral.sh/uv/) and locked in `uv.lock`.

## Requirements

Python 3.11 or newer with [uv](https://docs.astral.sh/uv/), and Postgres 14 or newer (the compose file runs Postgres 18).

## Environment variables

The committed contract lives in [.env.example](.env.example). Copy it before running locally:

```bash
cp .env.example .env
```

The two secrets in `.env.example`, `COOKIE_SIGNING_KEY` and `SEAMLESS_SERVICE_TOKEN`, are published
placeholders. The Seamless adapter refuses to start on either one, and on any value shorter than 32
characters, so replace both before the first start:

- `COOKIE_SIGNING_KEY`: generate a fresh value with `openssl rand -base64 48` (64 characters).
- `SEAMLESS_SERVICE_TOKEN`: the service token from the portal, or, for a local auth server, the same
  value that server holds as `API_SERVICE_TOKEN`. When you run that server yourself, generate one
  with the same command and set it on both sides.

`seamless init` writes both values for you; this only applies when you copy `.env.example` by hand.

| Variable                                                  | Purpose                                                                                                                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ENV`                                                 | `development` logs OTP codes and magic links to this API's console instead of sending them; set to `production` before deploying                            |
| `LOG_LEVEL`                                               | `DEBUG`, `INFO`, `WARNING` or `ERROR`, `INFO` by default                                                                                                    |
| `PORT`                                                    | Port to listen on, 3000 by default                                                                                                                          |
| `AUTH_SERVER_URL`                                         | URL of your Seamless Auth server                                                                                                                            |
| `AUTH_SERVER_ISSUER`                                      | Optional. The issuer the auth server signs with, when it differs from `AUTH_SERVER_URL` (see Running locally)                                               |
| `SERVE_ADMIN_CONSOLE`                                     | `true` to serve the admin dashboard from this API at `/console`; `false` when it is hosted elsewhere                                                        |
| `UI_ORIGINS`                                              | Comma-separated web origins allowed by CORS, also passed to the adapter as `allowedOrigins` so other origins cannot sign in or change state. `*` is refused |
| `COOKIE_DOMAIN`                                           | Optional cookie domain for production, for example `.example.com`                                                                                           |
| `AUTH_COOKIE_PREFIX`                                      | Prefix for this application's auth cookie names, so several Seamless apps can run on one host without signing each other out. Defaults to `seamless-`       |
| `COOKIE_SIGNING_KEY`                                      | Secret used to sign API-generated cookies (32 characters or more)                                                                                           |
| `SEAMLESS_SERVICE_TOKEN`                                  | Service token shared with Seamless Auth (32 characters or more)                                                                                             |
| `JWKS_KID`                                                | `kid` header on the service tokens the adapter signs with `SEAMLESS_SERVICE_TOKEN`; not the auth server's signing key id                                    |
| `DATABASE_URL`                                            | Full Postgres connection string. Wins over the `DB_*` values when set                                                                                       |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Postgres connection, used when `DATABASE_URL` is empty                                                                                                      |
| `DB_SSL_REJECT_UNAUTHORIZED`                              | Set to `false` only for a certificate that does not chain to a public CA                                                                                    |

The adapter's auth cookies default to `SameSite=Lax`, which is enough for a web app on another port
or subdomain of the same site as this API once its origin is in `UI_ORIGINS`. A web app on another
site (a different registrable domain, for example `app.example.com` calling `api.example.net`) also
needs `same_site="None"` on the `Adapter` in [app/main.py](app/main.py), with secure cookies left
on, or the browser leaves the session cookie off its requests.

A `DATABASE_URL` with `sslmode=require` (what a managed Seamless database asks for) connects over
TLS with the certificate verified (`verify-full`). `DB_SSL_REJECT_UNAUTHORIZED=false` keeps TLS but
drops the verification.

### Managed path (CLI-filled)

When you scaffold with `seamless init` against a managed instance, the CLI fills `AUTH_SERVER_URL`,
`AUTH_SERVER_ISSUER`, `SEAMLESS_SERVICE_TOKEN`, `JWKS_KID` and a fresh `COOKIE_SIGNING_KEY` into `.env`,
and writes a `DATABASE_URL` whose `USER` and `PASSWORD` placeholders you copy from the dashboard.

## Running locally

With Docker:

```bash
cp .env.example .env
# Replace COOKIE_SIGNING_KEY and SEAMLESS_SERVICE_TOKEN first (see Environment variables)
docker compose up --build
```

Postgres (`DB_PORT`, default 5432) and the API (3000) are published on 127.0.0.1 only, so they
are not reachable from other machines on your network.

On the host, against the `seamless init` Docker stack:

```bash
cp .env.example .env
# Replace COOKIE_SIGNING_KEY and SEAMLESS_SERVICE_TOKEN first (see Environment variables)
# The stack's auth server is reached at localhost:5312 but signs as http://auth:5312
echo "AUTH_SERVER_ISSUER=http://auth:5312" >> .env
uv run uvicorn app.main:build --factory --reload --port 3000
```

The app reads `.env` itself.

### Serving the admin console

With `SERVE_ADMIN_CONSOLE=true`, the dashboard loads from this API at `/console`. Add this API's
origin (for example `http://localhost:3000`) to the auth server's `ORIGINS` so passkey ceremonies
started in the console verify.

## Routes

| Method | Path          | Description                                                                          |
| ------ | ------------- | ------------------------------------------------------------------------------------ |
| GET    | `/`           | Health check                                                                         |
| *      | `/auth/*`     | The Seamless Auth adapter                                                            |
| GET    | `/console/*`  | The admin dashboard, when `SERVE_ADMIN_CONSOLE=true`                                 |
| GET    | `/beta_users` | Example route, restricted to the `betaUser` role                                     |
| GET    | `/reports`    | Example route, restricted to the `reports:read` permission (auth API v0.23 or later) |

## Permissions

`GET /reports` is guarded by `RequireUser(auth, permissions=["reports:read"])` from `seamless-auth`
(a route dependency in [app/main.py](app/main.py)). The guard reads the permissions on the verified
access token, matches them exactly (`reports:write` does not grant `reports:read`), and answers `403
{"error":"insufficient_permission"}` to a session without the permission. `reports:read` is the
example permission in every Seamless starter, so one grant opens the matching route and UI whichever
starters you combine. Adapter refusals, this one included, answer `{"error": "<code>"}`
(seamless-auth 0.6.0 and later), not FastAPI's `{"detail": ...}`.

**This needs Seamless Auth API v0.23.0 or later.** An older API issues
access tokens with no `permissions` claim, so on API v0.22 the guard denies every request and
`/reports` answers 403 to everyone. That is the guard failing closed, not a fault in this starter.

To open `/reports` once your auth server runs v0.23:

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

## Checks

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy
uv run pytest
```

The tests need no database, auth server or network.

## Layout

- `app/main.py`: the app factory, the adapter, CORS, the session guard, user resolution and roles.
- `app/config.py`: the environment and its boot-time check, and the database URL.
- `app/db.py`: the connection, migrations, and the `users` table.
- `migrations/`: SQL migrations, run in filename order on boot.
- `tests/`: unit tests.

## License

Apache-2.0
