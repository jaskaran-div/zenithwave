import { handleMcpMessage } from "@/lib/mcp";

// MCP Streamable HTTP endpoint (stateless, JSON responses, no auth: every tool
// is read-only public information). See lib/mcp.ts.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

// No server-initiated stream is offered.
export function GET() {
  return new Response("Method Not Allowed\n", { status: 405, headers: { ...cors, Allow: "POST, OPTIONS" } });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: cors });
  }

  const replies = (Array.isArray(body) ? body : [body]).map(handleMcpMessage).filter((r) => r !== null);
  // Only notifications or responses were sent: acknowledge with no body.
  if (replies.length === 0) return new Response(null, { status: 202, headers: cors });

  return Response.json(Array.isArray(body) ? replies : replies[0], {
    headers: { ...cors, "Cache-Control": "no-store" },
  });
}
