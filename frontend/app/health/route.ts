export function GET() {
  return new Response("UP", { headers: { "Cache-Control": "no-store" } });
}
