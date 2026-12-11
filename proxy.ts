import { NextResponse, type NextRequest } from "next/server";
import { hasMarkdown } from "@/lib/agent";
import { siteUrls } from "@/lib/site";

// One app, three sites:
//   main host    → app/(main)/*
//   funded host  → app/(funded)/funded-accounts
//   it host      → app/(it)/it-services
// Each subdomain only serves its own page at "/"; any other path is sent to the
// main site. Visiting /funded-accounts or /it-services on the main host
// redirects to the subdomain, so old links keep working.

const hostOf = (url: string) => new URL(url).hostname;

// ── Agents ──────────────────────────────────────────────────────────────────
// Clients that send `Accept: text/markdown` get the page's Markdown version
// (app/md/[[...path]]/route.ts) at the same URL. Every HTML page advertises it,
// llms.txt and the MCP server card in an RFC 8288 Link header.

function wantsMarkdown(request: NextRequest) {
  const accept = request.headers.get("accept") ?? "";
  return accept.split(",").some((part) => {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    return type.trim() === "text/markdown" && !params.some((p) => /^\s*q=0(\.0*)?\s*$/.test(p));
  });
}

/** Rewrites to the Markdown version, or returns null if the page has none. */
function markdownRewrite(request: NextRequest, path: string) {
  if (!hasMarkdown(path)) return null;
  const res = NextResponse.rewrite(new URL(path === "/" ? "/md" : `/md${path}`, request.url));
  res.headers.set("Vary", "Accept");
  res.headers.set("Cache-Control", "private, max-age=300");
  return res;
}

/** Adds the Link header to an HTML page response. (Next rewrites Vary on pages,
 * so the Markdown response is marked private instead: shared caches never store it.) */
function withAgentHeaders(res: NextResponse, path: string) {
  const links = [`</llms.txt>; rel="describedby"; type="text/plain"`, `</.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"`];
  if (hasMarkdown(path)) links.unshift(`<${mdUrl(path)}>; rel="alternate"; type="text/markdown"`);
  // append, not set: Next appends its own Link values (font preloads) to these.
  res.headers.append("Link", links.join(", "));
  return res;
}

const mdUrl = (path: string) => `${siteUrls.main}/md${path === "/" ? "" : path}`;

const subsites = [
  { host: hostOf(siteUrls.funded), url: siteUrls.funded, path: "/funded-accounts" },
  { host: hostOf(siteUrls.it), url: siteUrls.it, path: "/it-services" },
];

export function proxy(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim().split(":")[0];
  const { pathname, search } = request.nextUrl;

  const subsite = subsites.find((s) => s.host === host);
  if (subsite) {
    if (pathname === "/") {
      if (wantsMarkdown(request)) {
        const md = markdownRewrite(request, subsite.path);
        if (md) return md;
      }
      const res = withAgentHeaders(NextResponse.rewrite(new URL(subsite.path + search, request.url)), subsite.path);
      // Next marks these static pages `s-maxage=31536000`, so the hosting CDN
      // kept serving day-old HTML after a redeploy. That HTML pointed at JS
      // chunks the new build had deleted (404) → "This page couldn't load".
      // Make the CDN revalidate with the server on every request instead.
      res.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      return res;
    }
    if (pathname === subsite.path) return NextResponse.redirect(new URL("/" + search, subsite.url));
    return NextResponse.redirect(new URL(pathname + search, siteUrls.main));
  }

  const legacy = subsites.find((s) => pathname === s.path || pathname.startsWith(s.path + "/"));
  if (legacy) return NextResponse.redirect(new URL("/" + search, legacy.url), 308);

  if (pathname === "/md" || pathname.startsWith("/md/")) return NextResponse.next();
  if (wantsMarkdown(request)) {
    const md = markdownRewrite(request, pathname);
    if (md) return md;
  }
  return withAgentHeaders(NextResponse.next(), pathname);
}

export const config = {
  // Skip Next internals and static files (anything with an extension).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
