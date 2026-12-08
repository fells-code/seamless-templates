---
"seamless-templates": patch
---

The React OAuth starter now signs in with the SDK's own OAuth helpers, `startOAuthSignIn` and `completeOAuthCallback` from `@seamless-auth/client` 0.11.0, instead of its hand-written versions. The login screen refuses to navigate to an authorization URL that is not https (or http on localhost). The callback route removes the one-time `code` and `state` from the address bar before finishing the login, so they no longer stay in browser history, and it sends the user to the in-app `returnTo` the auth server returns instead of always to `/`. The passkey enrollment screen continues to that destination too. The starter now lists `@seamless-auth/client` as a direct dependency.
