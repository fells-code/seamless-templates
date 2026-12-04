---
"seamless-templates": patch
---

The API and Next.js starter READMEs no longer say the `.env.example` secrets are enough to boot. Every Seamless adapter refuses `COOKIE_SIGNING_KEY=dev-only-cookie-signing-key-replace-me` and `SEAMLESS_SERVICE_TOKEN=GRAB_FROM_SEAMLESS_AUTH_PORTAL_DEV` as published placeholders, so the READMEs and the `.env.example` comments now say to replace both before the first start, with `openssl rand -base64 48` for the cookie key. The SvelteKit README now explains that its module-level session is safe only because the app sets `ssr = false`, and that a server-rendered app must create the session per request instead.

The startup checks in the Express, Fastify, Gin, Axum, FastAPI and Next.js starters now report either placeholder as a problem in every environment. They used to log that the placeholders were fine for local development, then the adapter refused them anyway.
