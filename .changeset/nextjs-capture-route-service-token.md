---
"seamless-templates": patch
---

The Next.js starter's conformance read-back route, `/api/verify-capture/<recipient>`, now answers only a request that sends `Authorization: Bearer <SEAMLESS_VERIFY_CAPTURE_TOKEN>`, a token of its own of at least 32 characters, compared in constant time. With `SEAMLESS_VERIFY_CAPTURE=true` it used to hand captured one-time codes and magic links to anyone who could reach it. A missing or wrong token, or a blank or short capture token, gets the same 404 as when the flag is off, so the route does not reveal itself. The README and `AGENTS.md` say so next to `SEAMLESS_VERIFY_CAPTURE`.
