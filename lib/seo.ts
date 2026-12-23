import type { Metadata } from "next";
import { site } from "@/lib/site";

/** The home page's <title>; other pages use the "%s | ZenithWave Capital" template. */
export const defaultTitle = `${site.name} | Learn the craft. Trade the capital.`;

/**
 * Per-page metadata: title, description, canonical, Open Graph and Twitter.
 * Metadata is merged shallowly, so a page that sets `openGraph` replaces the
 * root layout's whole object: siteName, locale and type are repeated here.
 *
 * `url`: a main-site path (resolved against metadataBase) or an absolute URL
 * for the subdomain sites. `title` omitted → the home page's default title.
 */
export function pageMetadata({ title, description = site.description, url }: { title?: string; description?: string; url: string }): Metadata {
  const fullTitle = title ? `${title} | ${site.name}` : defaultTitle;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, locale: "en_GB", url, title: fullTitle, description, images: [ogImage] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [twitterImage] },
  };
}

// The root app/opengraph-image.png and app/twitter-image.png are not applied to a
// page that sets its own openGraph/twitter, so they are named here explicitly.
// Always absolute on the main site, so the funded and IT subdomains get them too.
const ogImage = { url: `${site.url}/opengraph-image.png`, width: 1200, height: 630, type: "image/png" };
const twitterImage = { url: `${site.url}/twitter-image.png`, width: 1200, height: 630, type: "image/png" };
