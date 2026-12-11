import { llmsTxt } from "@/lib/agent";

/** /llms.txt — a Markdown summary of the site for LLMs (https://llmstxt.org). */
export function GET() {
  return new Response(llmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
