import type { NextRequest } from "next/server";

// Resolve the private Spring origin at runtime, including in the standalone image.
async function forward(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const allowed =
    request.method === "POST"
      ? pathname === "/api/recommendations"
      : /^\/api\/(genres|movies(\/\d+)?|shelves\/[a-z_]+)$/.test(pathname);
  if (!allowed)
    return Response.json({ detail: "Unknown endpoint." }, { status: 404 });

  const backend = process.env.BACKEND_URL;
  if (!backend)
    return Response.json({ detail: "Catalog unavailable." }, { status: 503 });
  const timeout = AbortSignal.timeout(11000);
  try {
    const upstream = await fetch(new URL(pathname + search, backend), {
      method: request.method,
      headers: { "Content-Type": "application/json" },
      body: request.method === "POST" ? await request.text() : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([timeout, request.signal]),
    });
    return Response.json(await upstream.json(), {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { detail: "Catalog unavailable." },
      { status: timeout.aborted ? 504 : 502 },
    );
  }
}

export { forward as GET, forward as POST };
