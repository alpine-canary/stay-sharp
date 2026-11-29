// The <head> of each prerendered page (SEO, 2026-11-29). index.html is the template: the build
// writes each page's title, description, Open Graph text, canonical and og:url into a copy of it
// (scripts/prerender.mjs). Pages with nothing for a search engine say noindex and claim no URL.

export const SITE = "https://stay-sharp.lumineth.com";

export interface PageHead {
  /** Path of the page on the site; the canonical and og:url of an indexable page. */
  path: string;
  title: string;
  description: string;
  /** Link previews (LinkedIn, X): the title and description when not given. */
  ogTitle?: string;
  ogDescription?: string;
  index: boolean;
}

const HOME_DESCRIPTION =
  "Five questions a day to keep your judgement sharp while coding agents write the code. Free, no account.";

/** Keyed like PAGES in prerender.tsx. */
export const HEADS: Record<string, PageHead> = {
  "/": {
    path: "/",
    title: "Coding quiz for developers, five a day - Stay Sharp",
    description:
      "A free daily coding quiz for developers: five questions, about five minutes, a short explanation after every answer. No account, no ads, no trackers.",
    ogTitle: "Stay Sharp: a daily 5-minute game for developers",
    ogDescription: HOME_DESCRIPTION,
    index: true,
  },
  "/play": {
    path: "/play",
    title: "Play today's set: five questions - Stay Sharp",
    description:
      "Today's five questions, one from each deck, about five minutes. A short explanation after each answer. Scored once a day; a replay is never scored.",
    index: true,
  },
  "/practice": {
    path: "/practice",
    title: "Practise past coding questions by deck - Stay Sharp",
    description:
      "Past daily questions, by deck: Spot the bug, Could do better, What if it fails? and more. No timer, no score; the ones you miss come back sooner.",
    index: true,
  },
  "/privacy": {
    path: "/privacy",
    title: "Privacy: what we keep, and where - Stay Sharp",
    description:
      "No account, no ads, no cookies, no trackers. Your progress stays in your browser; the server keeps answers under a random code for about 90 days.",
    index: true,
  },
  "/result?play=prerender": {
    path: "/result",
    title: "Your result - Stay Sharp",
    description: HOME_DESCRIPTION,
    index: false,
  },
  "/account": {
    path: "/account",
    title: "Your account - Stay Sharp",
    description: HOME_DESCRIPTION,
    index: false,
  },
  "/c/AAAAAAAAAAAA": {
    path: "/c/",
    title: "Challenge: play the same five questions - Stay Sharp",
    description:
      "A colleague sent you their Stay Sharp set. Play the same five questions, then see both results side by side. Links last 30 days. Free, no account.",
    ogTitle: "A colleague challenges you to five questions",
    index: false,
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: "Stay Sharp",
      url: `${SITE}/`,
      description: HOME_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": "https://www.lumineth.com/#organization" },
    },
    {
      "@type": "Organization",
      "@id": "https://www.lumineth.com/#organization",
      name: "Lumineth",
      url: "https://www.lumineth.com/",
    },
  ],
};

function escape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function swap(html: string, re: RegExp, by: string, what: string): string {
  if (!re.test(html)) throw new Error(`index.html has no ${what}`);
  return html.replace(re, by);
}

/** The template with this page's head. Throws when the template lost one of the tags. */
export function applyHead(template: string, head: PageHead): string {
  const title = escape(head.title);
  const description = escape(head.description);
  const ogTitle = escape(head.ogTitle ?? head.title);
  const ogDescription = escape(head.ogDescription ?? head.description);
  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${title}</title>`, "title");
  html = swap(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${description}" />`, "description");
  html = swap(html, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${ogTitle}" />`, "og:title");
  html = swap(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${ogDescription}" />`, "og:description");
  const ogUrl = /\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/;
  if (!ogUrl.test(html)) throw new Error("index.html has no og:url");
  if (head.index) {
    const url = `${SITE}${head.path}`;
    html = html.replace(ogUrl, `\n    <meta property="og:url" content="${url}" />\n    <link rel="canonical" href="${url}" />`);
  } else {
    html = html.replace(ogUrl, '\n    <meta name="robots" content="noindex" />');
  }
  if (head.path === "/") {
    const json = JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c");
    html = swap(html, /<\/head>/, `  <script type="application/ld+json">${json}</script>\n  </head>`, "</head>");
  }
  return html;
}

/** sitemap.xml: the indexable pages, in the order of HEADS. */
export function sitemap(): string {
  const urls = Object.values(HEADS)
    .filter((h) => h.index)
    .map((h) => `  <url><loc>${SITE}${h.path}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n");
}
