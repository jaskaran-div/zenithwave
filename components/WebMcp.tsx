"use client";

import { useEffect } from "react";
import { sendContactMessage } from "@/app/(main)/contact/actions";

// WebMCP (https://github.com/webmachinelearning/webmcp): registers tools with
// in-browser AI agents through navigator.modelContext. Browsers without it skip
// all of this, and the tool data (lib/agent.ts) is only downloaded when the API
// exists, so ordinary visitors pay nothing.

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
type WebMcpTool = {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown;
  unregisterTool?: (name: string) => void;
};

const text = (t: string, isError = false): ToolResult => ({ content: [{ type: "text", text: t }], ...(isError ? { isError } : {}) });

const enquiryTool: WebMcpTool = {
  name: "send_enquiry",
  title: "Send an enquiry",
  description:
    "Send a message to ZenithWave Capital's team on the user's behalf, about courses, funded accounts, IT services or anything else. They reply by email. Only use with details the user has provided and agreed to send.",
  inputSchema: {
    type: "object",
    properties: {
      firstName: { type: "string", description: "The user's first name." },
      lastName: { type: "string", description: "The user's last name." },
      email: { type: "string", format: "email", description: "Email address the team should reply to." },
      phone: { type: "string", description: "Optional phone number, digits, spaces, +, ( ) or - only." },
      topic: { type: "string", enum: ["Courses", "Funded Accounts", "IT Services", "Other"], description: "What the enquiry is about." },
      programme: { type: "string", description: "Optional course slug (from list_courses) when the enquiry is about a course." },
      service: { type: "string", description: "Optional IT service slug when the enquiry is about an IT service." },
      message: { type: "string", minLength: 10, description: "The message, at least 10 characters." },
    },
    required: ["firstName", "lastName", "email", "topic", "message"],
    additionalProperties: false,
  },
  async execute(input) {
    const fd = new FormData();
    for (const key of ["firstName", "lastName", "email", "phone", "topic", "programme", "service", "message"]) {
      if (input[key] != null) fd.set(key, String(input[key]));
    }
    const res = await sendContactMessage({ status: "idle", message: "" }, fd);
    if (res.status === "success") return text(res.message);
    const details = res.errors ? Object.values(res.errors).join(" ") : "";
    return text(`${res.message} ${details}`.trim(), true);
  },
};

export default function WebMcp() {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;

    const controller = new AbortController();
    const names: string[] = [];
    const register = (tool: WebMcpTool) => {
      try {
        mc.registerTool(tool, { signal: controller.signal });
        names.push(tool.name);
      } catch (err) {
        console.warn(`WebMCP: could not register ${tool.name}`, err);
      }
    };

    register(enquiryTool);
    import("@/lib/agent").then(({ agentTools }) => {
      if (controller.signal.aborted) return;
      for (const t of agentTools) {
        register({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: { readOnlyHint: true },
          async execute(input) {
            try {
              return text(t.run(input ?? {}));
            } catch (err) {
              return text(err instanceof Error ? err.message : String(err), true);
            }
          },
        });
      }
    });

    return () => {
      controller.abort();
      for (const n of names) {
        try {
          mc.unregisterTool?.(n);
        } catch {
          /* already removed via the abort signal */
        }
      }
    };
  }, []);

  return null;
}
