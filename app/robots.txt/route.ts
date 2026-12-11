import { site } from "@/lib/site";

// A route handler rather than app/robots.ts, because MetadataRoute.Robots has no
// field for Content-Signal (https://contentsignals.org): search indexing and
// answering users' questions (ai-input) are allowed; training models is not.
const body = `User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

Sitemap: ${site.url}/sitemap.xml
`;

export function GET() {
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
