import { markdownFor } from "@/lib/agent";

// Markdown versions of the main pages. Reachable directly (/md, /md/courses, …)
// and, via proxy.ts, at the normal page URL when a client sends
// Accept: text/markdown.
export async function GET(_request: Request, { params }: RouteContext<"/md/[[...path]]">) {
  const { path = [] } = await params;
  const md = markdownFor("/" + path.join("/"));
  if (!md) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Same URL can also serve HTML (content negotiation): never let a shared
      // cache hand this Markdown to a browser.
      "Cache-Control": "private, max-age=300",
      Vary: "Accept",
    },
  });
}
