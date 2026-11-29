// Search engines (SEO, 2026-11-29): each prerendered page carries its own title, description,
// canonical and og:url; pages with nothing to find (challenge links, results, account) say
// noindex; the sitemap lists the indexable pages only.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HEADS, SITE, applyHead, sitemap, type PageHead } from "./pageHead";
import { PAGES } from "./prerender";

const template = readFileSync(join(__dirname, "..", "index.html"), "utf8");

function head(url: string): PageHead {
  const found = HEADS[url];
  if (!found) throw new Error(`no head for ${url}`);
  return found;
}

function tag(html: string, re: RegExp): string[] {
  return [...html.matchAll(re)].map((m) => m[1] ?? "");
}

describe("page heads", () => {
  it("has one head per prerendered page", () => {
    expect(Object.keys(HEADS).sort()).toEqual(Object.keys(PAGES).sort());
  });

  it("gives every indexable page a distinct title and description within the limits", () => {
    const indexed = Object.values(HEADS).filter((h) => h.index);
    expect(new Set(indexed.map((h) => h.title)).size).toBe(indexed.length);
    expect(new Set(indexed.map((h) => h.description)).size).toBe(indexed.length);
    for (const h of Object.values(HEADS)) {
      expect(h.title.length).toBeLessThanOrEqual(60);
      expect(h.description.length).toBeLessThanOrEqual(155);
    }
  });

  it("writes title, description, canonical and og:url for an indexable page", () => {
    const practice = head("/practice");
    const html = applyHead(template, practice);
    expect(tag(html, /<title>([^<]*)<\/title>/g)).toEqual([practice.title]);
    expect(tag(html, /<meta\s+name="description"\s+content="([^"]*)"/g)).toEqual([practice.description]);
    expect(tag(html, /<meta\s+property="og:title"\s+content="([^"]*)"/g)).toEqual([practice.title]);
    expect(tag(html, /<link rel="canonical" href="([^"]*)"/g)).toEqual([`${SITE}/practice`]);
    expect(tag(html, /<meta\s+property="og:url"\s+content="([^"]*)"/g)).toEqual([`${SITE}/practice`]);
    expect(html).not.toContain("noindex");
  });

  it("marks challenge links noindex, without canonical or og:url, and keeps the preview image", () => {
    const html = applyHead(template, head("/c/AAAAAAAAAAAA"));
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('property="og:url"');
    expect(html).toContain(`content="${SITE}/og.png"`);
    expect(html).toContain('<meta property="og:title" content="A colleague challenges you to five questions" />');
  });

  it("adds the WebSite and Organization data on the home page only", () => {
    const home = applyHead(template, head("/"));
    const json = tag(home, /<script type="application\/ld\+json">([^<]*)<\/script>/g);
    expect(json).toHaveLength(1);
    const types = (JSON.parse(json[0] ?? "") as { "@graph": { "@type": string }[] })["@graph"].map((n) => n["@type"]);
    expect(types).toEqual(["WebSite", "Organization"]);
    expect(applyHead(template, head("/play"))).not.toContain("application/ld+json");
  });

  it("fails loudly when the template lost a tag", () => {
    expect(() => applyHead("<html></html>", head("/"))).toThrow();
  });

  it("lists the indexable pages in the sitemap", () => {
    const xml = sitemap();
    const locs = tag(xml, /<loc>([^<]*)<\/loc>/g);
    expect(locs).toEqual([`${SITE}/`, `${SITE}/play`, `${SITE}/practice`, `${SITE}/privacy`]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  });
});

describe("robots.txt", () => {
  it("points to the sitemap", () => {
    const robots = readFileSync(join(__dirname, "..", "public", "robots.txt"), "utf8");
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
