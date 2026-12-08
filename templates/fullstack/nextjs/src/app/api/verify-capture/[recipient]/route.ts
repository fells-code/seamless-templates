import {
  captureEnabled,
  captureReadAuthorized,
  readCaptured,
} from "@/lib/capture";

/**
 * The latest code or magic link captured for a recipient, for `seamless verify`.
 * Answers 404 unless SEAMLESS_VERIFY_CAPTURE is "true" and the request carries
 * `Authorization: Bearer <SEAMLESS_VERIFY_CAPTURE_TOKEN>`; see src/lib/capture.ts. A
 * missing or wrong token gets the same 404, so the route does not reveal itself.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ recipient: string }> },
) {
  if (!captureEnabled() || !captureReadAuthorized(request)) {
    return new Response("Not found", {
      status: 404,
      headers: { "cache-control": "no-store" },
    });
  }

  const { recipient } = await params;

  return Response.json(readCaptured(decodeURIComponent(recipient)), {
    headers: { "cache-control": "no-store" },
  });
}
