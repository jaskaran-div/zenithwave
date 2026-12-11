// Minimal, stateless MCP server (Streamable HTTP transport, JSON responses only)
// exposing the read-only tools from lib/agent.ts. Served at /api/mcp and
// described by the server card at /.well-known/mcp/server-card.json.

import { agentTools } from "@/lib/agent";
import { site, siteUrls } from "@/lib/site";

export const MCP_PATH = "/api/mcp";
const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const LATEST = "2025-06-18";

export const serverInfo = { name: "zenithwave-capital", title: `${site.name}`, version: "1.0.0" };
const instructions = `Read-only information about ${site.name}: trading-education courses, funded trading accounts, IT services and contact details. Answers are Markdown. To contact the team, point the user to ${siteUrls.main}/contact or ${site.emails.support}.`;

const toolList = () =>
  agentTools.map((t) => ({
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }));

/** MCP Server Card (SEP-1649). */
export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    name: serverInfo.name,
    protocolVersion: LATEST,
    serverInfo,
    description: instructions,
    iconUrl: `${site.url}/icon.svg`,
    documentationUrl: `${site.url}/llms.txt`,
    transport: { type: "streamable-http", endpoint: `${site.url}${MCP_PATH}` },
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false, schemes: [] },
    instructions,
    tools: toolList(),
  };
}

type JsonRpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const ok = (id: JsonRpcRequest["id"], result: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id: JsonRpcRequest["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

/** Handles one JSON-RPC message. Returns null for notifications (no reply). */
export function handleMcpMessage(msg: JsonRpcRequest) {
  if (!msg || typeof msg !== "object" || typeof msg.method !== "string") return fail(msg?.id, -32600, "Invalid request");
  const isNotification = msg.id === undefined;
  if (isNotification) return null;

  switch (msg.method) {
    case "initialize": {
      const requested = String(msg.params?.protocolVersion ?? "");
      return ok(msg.id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : LATEST,
        capabilities: { tools: { listChanged: false } },
        serverInfo,
        instructions,
      });
    }
    case "ping":
      return ok(msg.id, {});
    case "tools/list":
      return ok(msg.id, { tools: toolList() });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const tool = agentTools.find((t) => t.name === name);
      if (!tool) return fail(msg.id, -32602, `Unknown tool: ${name}`);
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        return ok(msg.id, { content: [{ type: "text", text: tool.run(args) }] });
      } catch (err) {
        return ok(msg.id, { content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }], isError: true });
      }
    }
    default:
      return fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}
