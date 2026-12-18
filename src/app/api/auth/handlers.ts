// SPDX-License-Identifier: Apache-2.0
import { authenticate } from "@/server/auth";
import { endSession, getCurrentUser } from "@/lib/auth";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
function failure(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}
function unavailable() {
  console.error("Forkful authentication request failed");
  return failure(
    500,
    "INTERNAL_ERROR",
    "Account service unavailable. Please try again.",
  );
}

export async function me() {
  try {
    const user = await getCurrentUser();
    return user
      ? json(user)
      : failure(401, "UNAUTHENTICATED", "Please sign in.");
  } catch {
    return unavailable();
  }
}

export async function changeSession(
  req: Request,
  mode: "register" | "login" | "logout",
) {
  const origin = req.headers.get("origin");
  if (
    (origin && origin !== new URL(req.url).origin) ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return failure(403, "FORBIDDEN", "Invalid request origin.");
  try {
    if (mode === "logout") {
      await endSession();
      return new Response(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (
      req.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    )
      return failure(400, "VALIDATION_ERROR", "Expected JSON.");
    const data = await req.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data))
      return failure(400, "VALIDATION_ERROR", "Invalid request body.");
    const result = await authenticate(mode, data);
    return "error" in result
      ? json({ error: result.error }, result.status)
      : json(result.user, mode === "register" ? 201 : 200);
  } catch {
    return unavailable();
  }
}
