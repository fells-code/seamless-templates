---
"seamless-templates": patch
---

The Expo starter is hardened. Its sign-in, sign-up, code, magic link and passkey screens show fixed messages when a request fails instead of the server's error text, which a development build logs with `console.warn`. The signed-in layout shows a spinner until the session is known, so no protected screen renders first. `app.json` and `tools/associations/generate.mjs` no longer claim a universal link or Android app link for a route the app does not have; the passkey associations are unchanged. `EXPO_PUBLIC_API_URL` must now use `https`, with `http` allowed only for `localhost`, loopback, `[::1]`, `10.0.2.2` and private LAN addresses, and any other value stops the app on a screen that says why.
