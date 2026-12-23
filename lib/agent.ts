// ─────────────────────────────────────────────────────────────────────────────
// Machine-readable views of the site for AI agents. Everything is built from the
// same data the pages use (lib/site.ts, lib/programmes.ts, lib/plans.ts), so it
// stays in step with the HTML. Used by:
//   • JSON-LD          — components/JsonLd.tsx (Organization, WebSite, Course…)
//   • Markdown pages   — app/md/[[...path]]/route.ts (served for Accept: text/markdown)
//   • /llms.txt        — app/llms.txt/route.ts
//   • tools            — app/api/mcp/route.ts (MCP) and components/WebMcp.tsx (WebMCP)
// Client-safe: no server-only imports.
// ─────────────────────────────────────────────────────────────────────────────

import { fundingModels, maxBalance, platformLabels, usd, type FundingModel } from "@/lib/plans";
import { categories, getProgramme, programmes, type Category, type Programme } from "@/lib/programmes";
import { disclaimer, fundedFaqs, homeFaqs, itServices, site, siteUrls, team } from "@/lib/site";

const abs = (path: string) => `${siteUrls.main}${path === "/" ? "" : path}`;
const courseUrl = (slug: string) => abs(`/courses/${slug}`);

// ── Structured data (schema.org JSON-LD) ─────────────────────────────────────

export const ORG_ID = `${site.url}/#organization`;
export const WEBSITE_ID = `${site.url}/#website`;

/** Profiles that confirm this is the same entity (schema.org sameAs). */
export const sameAs = [
  // The Trustpilot link the footer uses.
  site.links.trustpilot,
  // Google Maps listing: same place as the map embedded on /contact (site.mapEmbed, place id 0xa6d5b54c0944500a).
  "https://maps.google.com/?cid=12021714118513020938",
  // TODO: add the Companies House profile URL once confirmed, e.g.
  //   `https://find-and-update.company-information.service.gov.uk/company/${site.companyNumber}`
  // TODO: add the company LinkedIn page URL (not yet linked anywhere on the site).
];

// Employees, with the titles the About page shows. Kept as a fixed list: these
// three and no others.
const employees = [
  { "@type": "Person", name: "Major Singh", jobTitle: "Managing Director" },
  { "@type": "Person", name: "Neil Crammond", jobTitle: "Trading Strategy & Mentorship" },
  { "@type": "Person", name: "Ratender Dhull", jobTitle: "Head of Operations" },
];

export function organizationJsonLd() {
  return {
    "@type": ["Organization", "EducationalOrganization", "LocalBusiness"],
    "@id": ORG_ID,
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    logo: `${site.url}/icon.svg`,
    image: `${site.url}/opengraph-image.png`,
    description: site.description,
    slogan: "Learn the craft. Trade the capital.",
    foundingDate: "2025-02-14",
    identifier: { "@type": "PropertyValue", propertyID: "UK Companies House number", value: site.companyNumber },
    email: site.emails.support,
    telephone: site.phones.general.label,
    // As the Contact page's "Registered office" block shows it.
    address: {
      "@type": "PostalAddress",
      streetAddress: "Office 3A:1, Rathbone House, Dexter House, 24–28 Tanfield Road",
      addressLocality: "Croydon",
      addressRegion: "London",
      postalCode: "CR0 1BT",
      addressCountry: "GB",
    },
    geo: { "@type": "GeoCoordinates", latitude: 51.3673694, longitude: -0.1068544 },
    // Only the contact details the Contact page and footer show.
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: site.emails.support,
        telephone: site.phones.general.label,
        url: abs("/contact"),
        availableLanguage: ["English"],
      },
      { "@type": "ContactPoint", contactType: "compliance", email: site.emails.compliance },
    ],
    sameAs,
    knowsAbout: ["Trading education", "Financial markets", "Funded trading accounts", "Software engineering", "Data engineering", "AI automation"],
    employee: employees,
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: site.url,
    name: site.name,
    description: site.description,
    inLanguage: "en-GB",
    publisher: { "@id": ORG_ID },
  };
}

export function webPageJsonLd(url: string, name: string, description: string) {
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en-GB",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
  };
}

export function faqJsonLd(faqs: readonly { q: string; a: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function courseJsonLd(p: Programme) {
  return {
    "@type": "Course",
    "@id": `${courseUrl(p.slug)}#course`,
    url: courseUrl(p.slug),
    name: p.title,
    description: p.summary,
    provider: { "@id": ORG_ID },
    inLanguage: "en-GB",
    audience: { "@type": "Audience", audienceType: p.audience },
    ...(p.certification ? { educationalCredentialAwarded: p.certification } : {}),
    ...(p.outcomes.length ? { teaches: p.outcomes } : {}),
    // No offers/price: course fees are not shown on the site.
    ...(stated(p.format) || stated(p.duration)
      ? {
          hasCourseInstance: {
            "@type": "CourseInstance",
            ...(stated(p.format) ? { courseMode: p.format } : {}),
            // The page's duration text, as shown. schema.org `duration` must be ISO 8601,
            // which free text like "12 weeks of mentoring" is not; courseWorkload takes text.
            ...(stated(p.duration) ? { courseWorkload: p.duration } : {}),
            ...(p.starts ? { courseSchedule: { "@type": "Schedule", description: p.starts } } : {}),
          },
        }
      : {}),
  };
}

/** False for placeholders such as "To be announced" (coming-soon programmes). */
const stated = (v: string | undefined) => !!v && !/^to be announced$/i.test(v.trim());

export function courseListJsonLd(list: Programme[]) {
  return {
    "@type": "ItemList",
    name: `${site.name} courses`,
    itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: courseUrl(p.slug), name: p.title })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function servicesJsonLd() {
  return [
    {
      "@type": "Service",
      name: "Funded trading accounts",
      serviceType: "Funded trading account assessments",
      url: siteUrls.funded,
      provider: { "@id": ORG_ID },
      description: `Six funding models on accounts up to ${usd(maxBalance)}, with 75–90% profit split. Assessments are provided by Prop Account, LLC.`,
    },
    {
      "@type": "Service",
      name: "IT services",
      serviceType: "Software, data, cloud and AI consulting",
      url: siteUrls.it,
      provider: { "@id": ORG_ID },
      description: itServices.map((s) => s.title).join(", ") + ".",
    },
  ];
}

// ── Markdown ─────────────────────────────────────────────────────────────────

const bullets = (items: readonly string[]) => items.map((i) => `- ${i}`).join("\n");

function contactMd() {
  return `## Contact

- Email: [${site.emails.support}](mailto:${site.emails.support})
- Compliance & privacy: [${site.emails.compliance}](mailto:${site.emails.compliance})
- Phone: [${site.phones.general.label}](${site.phones.general.href})
- Business line: [${site.phones.business.label}](${site.phones.business.href})
- Address: ${site.address.lines.join(", ")}
- Contact form: ${abs("/contact")}`;
}

function fundingModelMd(m: FundingModel) {
  const targets = m.phases.length ? `profit target ${m.phases.map((p) => `${p.target}% (${p.name})`).join(", ")}` : "no evaluation — funded immediately";
  return `- **${m.name}** — ${m.blurb} ${targets}; ${m.profitSplit}% profit split; ${m.maxDrawdown}% ${m.drawdownType.toLowerCase()} max drawdown; ${
    m.dailyLoss ? `${m.dailyLoss}% daily loss limit` : "no daily loss limit"
  }; leverage 1:${m.leverage}; platforms: ${m.platforms.map((p) => platformLabels[p]).join(", ")}.`;
}

function faqMd(faqs: readonly { q: string; a: string }[]) {
  return faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");
}

const courseLine = (p: Programme) => `- [${p.title}](${courseUrl(p.slug)})${p.comingSoon ? " (coming soon)" : ""} — ${p.summary}`;

function coursesByCategory(category?: Category) {
  return categories
    .filter((c) => !category || c.id === category)
    .map((c) => {
      const list = programmes.filter((p) => p.category === c.id);
      return list.length ? `### ${c.label}\n\n${c.blurb}\n\n${list.map(courseLine).join("\n")}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

function homeMd() {
  return `# ${site.name} — Learn the craft. Trade the capital.

> ${site.description}

${site.legalName} (UK company no. ${site.companyNumber}, incorporated ${site.incorporated}) offers three services:

1. **[Education](${abs("/courses")})** — CISI-aligned courses from Level 3 foundations to Level 4 professional preparation, with live webinars and 1-to-1 mentoring.
2. **[Funded Accounts](${siteUrls.funded})** — six funding models (one, two or three-step assessments, crypto, or Instant Funding) on accounts up to ${usd(maxBalance)}, keeping 75–90% of profits.
3. **[IT Services](${siteUrls.it})** — data engineering, cloud & DevOps, web & mobile, QA, UX and AI.

## Featured courses

${programmes.filter((p) => p.featured).map(courseLine).join("\n")}

All courses: ${abs("/courses")}

## How it works

1. **Learn** — build your foundation with CISI-aligned courses, e-books and live sessions.
2. **Evaluate** — pass a one, two or three-step assessment within the drawdown limits, or skip it with Instant Funding.
3. **Get funded** — trade on DXtrade, MTR, cTrader or PropX and keep 75–90% of your profits.
4. **Scale** — size up to ${usd(maxBalance)}, with payouts every 30 days, or faster with Rapid Payout.

## FAQ

${faqMd(homeFaqs)}

${contactMd()}

---

${disclaimer}
`;
}

function coursesMd(category?: Category) {
  return `# Courses — ${site.name}

CISI-aligned trading education, ISFT certificates and financial-literacy programmes. Fees are given on request: enquire at ${abs("/contact")}.

${coursesByCategory(category)}

${contactMd()}
`;
}

export function courseMd(p: Programme) {
  const cat = categories.find((c) => c.id === p.category);
  const facts = [
    ["Category", cat?.label ?? p.category],
    ["Audience", p.audience],
    ["Duration", p.duration],
    ["Format", p.format],
    ["Credits", p.credits],
    ["Certification", p.certification],
    ["Start dates", p.starts],
    ["Status", p.comingSoon ? "Coming soon — register interest" : p.badge],
    ["Fee", p.comingSoon ? "TBA" : "Price on request"],
  ].filter(([, v]) => v);
  const sections: string[] = [];
  if (p.outcomes.length) sections.push(`## Outcomes\n\n${bullets(p.outcomes)}`);
  if (p.modules.length)
    sections.push(
      `## Curriculum\n\n${p.modules
        .map((m, i) => `### ${i + 1}. ${m.title}${m.meta ? ` (${m.meta})` : ""}\n\n${bullets(m.topics)}${m.milestone ? `\n\nMilestone: ${m.milestone}` : ""}`)
        .join("\n\n")}`,
    );
  if (p.assessment) sections.push(`## Assessment\n\n${bullets(p.assessment)}`);
  if (p.included) sections.push(`## What's included\n\n${bullets(p.included)}`);
  if (p.entry) sections.push(`## Entry requirements\n\n${bullets(p.entry)}`);
  if (p.faqs) sections.push(`## FAQ\n\n${faqMd(p.faqs)}`);

  return `# ${p.title}

> ${p.tagline}

${facts.map(([k, v]) => `- **${k}:** ${v}`).join("\n")}

${p.overview.join("\n\n")}

${sections.join("\n\n")}

## Enrol

${p.comingSoon ? "Register interest" : "Enquire and enrol"}: ${abs(`/contact?topic=courses&programme=${p.slug}`)}
Page: ${courseUrl(p.slug)}
`;
}

function aboutMd() {
  return `# About ${site.name}

> ${site.description}

- Legal name: ${site.legalName}
- Company number: ${site.companyNumber} (England & Wales, incorporated ${site.incorporated})
- Office: ${site.address.lines.join(", ")}
- Reviews: ${site.links.trustpilot}
- Learning platform: ${site.links.learningPlatform}

## Team

${team.map((m) => `- **${m.name}** — ${m.role}. ${m.bio}`).join("\n")}

${contactMd()}
`;
}

function contactPageMd() {
  return `# Contact ${site.name}

Send an enquiry about courses, funded accounts or IT services. We reply by email.

${contactMd()}
`;
}

function fundedMd() {
  return `# Funded Accounts — ${site.name}

Trade with capital up to ${usd(maxBalance)}. Choose from ${fundingModels.length} funding models; keep 75–90% of profits; payouts every 30 days as standard.

## Funding models

${fundingModels.map(fundingModelMd).join("\n")}

Build a challenge and buy: ${siteUrls.funded}

## FAQ

${faqMd(fundedFaqs)}

${contactMd()}

---

${disclaimer}
`;
}

function itMd() {
  return `# IT Services — ${site.name}

Technology that delivers: data, cloud, software, QA, design and AI for businesses.

## Services

${itServices.map((s) => `- **${s.title}** — ${s.body} Enquire: ${abs(`/contact?topic=it&service=${s.slug}`)}`).join("\n")}

${contactMd()}
`;
}

const normalise = (path: string) => path.replace(/\/+$/, "") || "/";
const MARKDOWN_PAGES = new Set(["/", "/courses", "/about", "/contact", "/funded-accounts", "/it-services", ...programmes.map((p) => `/courses/${p.slug}`)]);

/** Whether markdownFor(path) has a page — cheap, for proxy.ts. */
export const hasMarkdown = (path: string) => MARKDOWN_PAGES.has(normalise(path));

/** Paths with a Markdown version (main-site paths; subdomain sites use their internal path). */
export function markdownFor(path: string): string | null {
  const p = normalise(path);
  if (p === "/") return homeMd();
  if (p === "/courses") return coursesMd();
  if (p === "/about") return aboutMd();
  if (p === "/contact") return contactPageMd();
  if (p === "/funded-accounts") return fundedMd();
  if (p === "/it-services") return itMd();
  const course = p.match(/^\/courses\/([^/]+)$/);
  if (course) {
    const prog = getProgramme(course[1]);
    return prog ? courseMd(prog) : null;
  }
  return null;
}

// ── llms.txt (https://llmstxt.org) ───────────────────────────────────────────

export function llmsTxt() {
  return `# ${site.name}

> ${site.description}

${site.legalName} is a UK company (no. ${site.companyNumber}) based in ${site.address.short}. It runs three sites: trading education (this site), funded trading accounts (${siteUrls.funded}) and IT services (${siteUrls.it}). Course fees are on request. Funded-account assessments are provided by Prop Account, LLC; ${site.name} is an affiliate. Nothing on the site is investment advice.

Every page listed here also has a Markdown version: request it with \`Accept: text/markdown\`, or open the /md/… URL shown.

## Key facts

- Company name: ${site.name} (legal name ${site.legalName})
- Company number: ${site.companyNumber} (England & Wales)
- Incorporated: ${site.incorporated}
- Registered office: Office 3A:1, Rathbone House, Dexter House, 24–28 Tanfield Road, Croydon CR0 1BT
- Funding partner: Prop Account, LLC provides all funding assessments; ${site.legalName} is an affiliate of Prop Account, LLC
- Courses: ${programmes.length} programmes, listed below and at ${abs("/courses")}

## Main pages

- [Home](${abs("/")}): overview of education, funded accounts and IT services ([Markdown](${abs("/md")}))
- [Courses](${abs("/courses")}): every course and programme by category ([Markdown](${abs("/md/courses")}))
- [Funded Accounts](${siteUrls.funded}): funding models, rules, platforms and FAQ ([Markdown](${abs("/md/funded-accounts")}))
- [IT Services](${siteUrls.it}): data, cloud, web & mobile, QA, UX and AI services ([Markdown](${abs("/md/it-services")}))
- [About](${abs("/about")}): company details and team ([Markdown](${abs("/md/about")}))
- [Contact](${abs("/contact")}): enquiry form, email ${site.emails.support}, phone ${site.phones.general.label} ([Markdown](${abs("/md/contact")}))

## Courses (${programmes.length})

${programmes.map((p) => `- [${p.title}](${courseUrl(p.slug)}): ${p.summary} ([Markdown](${abs(`/md/courses/${p.slug}`)}))`).join("\n")}

## For agents

- [MCP server card](${abs("/.well-known/mcp/server-card.json")}): read-only MCP server at ${abs("/api/mcp")} with tools to look up courses, funding models, IT services and contact details
- In-browser agents: pages register WebMCP tools (navigator.modelContext), including one that sends an enquiry

## Optional

- [Terms and Conditions](${abs("/legal/terms-and-conditions")})
- [Privacy Policy](${abs("/legal/privacy-policy")})
- [Refund Policy](${abs("/legal/refund-policy")})
- [Reviews on Trustpilot](${site.links.trustpilot})
`;
}

// ── Tools (shared by the MCP server and WebMCP) ──────────────────────────────

type JsonSchema = Record<string, unknown>;
export type AgentTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  /** Returns Markdown. Throws an Error with a user-facing message on bad input. */
  run: (args: Record<string, unknown>) => string;
};

export const agentTools: AgentTool[] = [
  {
    name: "get_company_info",
    title: "Company overview",
    description: `Overview of ${site.name}: what it offers (trading education, funded trading accounts, IT services), company details and contact information.`,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => `${homeMd()}\n\n${aboutMd()}`,
  },
  {
    name: "list_courses",
    title: "List courses",
    description: "List all trading-education courses and programmes, grouped by category, with a one-line summary and link for each. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: { category: { type: "string", enum: categories.map((c) => c.id), description: "Only list courses in this category." } },
      additionalProperties: false,
    },
    run: (args) => {
      const category = typeof args.category === "string" ? (args.category as Category) : undefined;
      if (category && !categories.some((c) => c.id === category)) throw new Error(`Unknown category "${category}".`);
      return coursesByCategory(category);
    },
  },
  {
    name: "get_course",
    title: "Course details",
    description: "Full details of one course: audience, duration, format, certification, outcomes, curriculum, assessment, entry requirements, FAQ and how to enrol.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", enum: programmes.map((p) => p.slug), description: "Course identifier, as returned by list_courses." } },
      required: ["slug"],
      additionalProperties: false,
    },
    run: (args) => {
      const prog = getProgramme(String(args.slug ?? ""));
      if (!prog) throw new Error(`Unknown course "${String(args.slug)}". Use list_courses to see valid slugs.`);
      return courseMd(prog);
    },
  },
  {
    name: "list_funding_models",
    title: "Funded account models",
    description: "Funded trading account options: each funding model's profit targets, profit split, drawdown and daily loss limits, leverage and trading platforms, plus FAQ.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => fundedMd(),
  },
  {
    name: "list_it_services",
    title: "IT services",
    description: "The IT services offered (data engineering, cloud & DevOps, web & mobile, QA, UX, AI) with descriptions and enquiry links.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => itMd(),
  },
];
