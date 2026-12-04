---
"seamless-templates": minor
---

The API starters move to the adapter releases that default the auth cookies to `SameSite=Lax` and refuse a state-changing request from an `Origin` that is not allowed: `@seamless-auth/express` 0.27.0, `@seamless-auth/fastify` 0.18.0, and `seamless-auth` 0.7.0 for Go, Rust and Python. Each starter still passes `UI_ORIGINS` to the adapter as its allowed origins, so a web app on another port or subdomain keeps working once it is listed there. A web app on another site from the API now needs the adapter's `SameSite=None` option (`cookieSameSite: "none"`, `CookieSameSite: http.SameSiteNoneMode`, `.same_site(SameSite::None)` or `same_site="None"`), which each API README now describes next to `UI_ORIGINS`.
