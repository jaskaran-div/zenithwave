import { serverCard } from "@/lib/mcp";

/** MCP Server Card (SEP-1649) for the MCP server at /api/mcp. */
export function GET() {
  return Response.json(serverCard(), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" },
  });
}
