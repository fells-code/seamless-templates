import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@seamless-auth/react";
import { completeOAuthCallback } from "@seamless-auth/client";

import { PrimaryButton } from "../components/kit";

// The provider redirects here with `code` and `state`. `completeOAuthCallback`
// hands them, with the provider Login started, to the auth server, maps any
// failure to a message, and keeps the destination it returns inside this app.
export default function OAuthCallback() {
  const { finishOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    // Copy the query before stripping it, so the one-time code and state do
    // not stay in the browser's history.
    const params = new URLSearchParams(searchParams);
    if (params.toString() !== "") {
      setSearchParams(new URLSearchParams(), { replace: true });
    }

    void completeOAuthCallback(
      { finishOAuthLogin },
      params,
      window.location.origin,
    ).then((outcome) => {
      if (outcome.kind === "error") {
        setError(outcome.message);
      } else if (outcome.kind === "enroll_passkey") {
        // The server asks for this after a sign-in through a provider the
        // organization is moving off, when the user has no passkey yet.
        navigate("/enroll-passkey", {
          replace: true,
          state: { returnTo: outcome.returnTo },
        });
      } else {
        navigate(outcome.destination, { replace: true });
      }
    });
  }, [finishOAuthLogin, navigate, searchParams, setSearchParams]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <h2 className="title text-ink">
        {error ? "Sign-in failed" : "Completing sign-in..."}
      </h2>
      {error && (
        <>
          <p className="mt-3 max-w-prose text-ink-muted">{error}</p>
          <div className="mt-6">
            <PrimaryButton onClick={() => navigate("/login")}>
              Back to login
            </PrimaryButton>
          </div>
        </>
      )}
    </div>
  );
}
