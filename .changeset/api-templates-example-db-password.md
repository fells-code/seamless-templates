---
"seamless-templates": patch
---

API templates: refuse the example database password (`mypassword`) unless the API runs in development (`NODE_ENV=development` in Express and Fastify, `APP_ENV=development` in Gin, Axum and FastAPI), whether it comes from `DB_PASSWORD` or `DATABASE_URL`. FastAPI refuses `UI_ORIGINS=*`, which Starlette would answer as credentialed CORS for any origin. Fastify's per-request logging and uvicorn's access log are off, because both wrote the full URL, including magic link tokens, and Gin's panic recovery logs the route pattern instead of the request. The nginx web starters log request lines by path only, without the query string or referrer.
