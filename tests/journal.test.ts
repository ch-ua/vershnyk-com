import {existsSync, readdirSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {afterEach, describe, expect, it, vi} from "vitest";
import {formatDate, getAllArticles, getArticle, markdownToHtml} from "@/lib/journal";
import sitemap from "@/app/sitemap";

const root = process.cwd();
const contentDir = join(root, "content", "journal");
const files = readdirSync(contentDir).filter(f => f.endsWith(".md") && !f.startsWith("_"));

afterEach(() => { vi.useRealTimers(); });

describe("journal content", () => {
  it.each(files)("%s is complete and points to existing files", file => {
    const raw = readFileSync(join(contentDir, file), "utf8");
    const frontmatter = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
    const field = (name: string) => frontmatter.match(new RegExp(`^${name}: *(.+)$`, "m"))?.[1].trim() ?? "";
    for (const name of ["title", "description", "category", "imageAlt"]) expect(field(name), name).not.toBe("");
    expect(field("date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const images = [field("image"), ...[...raw.matchAll(/^!\[[^\]]*\]\(([^)\s]+)\)$/gm)].map(m => m[1])];
    for (const image of images) expect(existsSync(join(root, "public", image)), image).toBe(true);
    const service = field("service");
    if (service) expect(existsSync(join(root, "src/app/leistungen", service, "page.tsx")), service).toBe(true);
  });
});

describe("getAllArticles", () => {
  it("hides the template and articles dated in the future", () => {
    vi.useFakeTimers({now: new Date("2026-12-07T10:00:00Z")});
    const articles = getAllArticles();
    expect(articles.map(a => a.slug)).toContain("gewaechshaus-fundament-schalsteine");
    expect(articles.map(a => a.slug)).not.toContain("_VORLAGE");
    expect(getArticle("vordach-laerchenholz-haustuer")).toBeUndefined();
  });

  it("lists the newest article first and keeps colons in titles", () => {
    vi.useFakeTimers({now: new Date("2026-12-26T10:00:00Z")});
    const dates = getAllArticles().map(a => a.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(getArticle("betonoptik-wand-spachteltechnik")?.title).toMatch(/^Betonoptik an der Wand: So entsteht/);
  });
});

describe("sitemap", () => {
  it("contains every published article and only existing pages", () => {
    vi.useFakeTimers({now: new Date("2026-12-26T10:00:00Z")});
    const paths = sitemap().map(entry => new URL(entry.url).pathname);
    for (const article of getAllArticles()) expect(paths).toContain("/journal/" + article.slug);
    for (const path of paths.filter(p => !p.startsWith("/journal/"))) expect(existsSync(join(root, "src/app", path, "page.tsx")), path).toBe(true);
  });
});

describe("markdownToHtml", () => {
  it("renders headings, lists, quotes and inline formatting", () => {
    expect(markdownToHtml("## Titel\n\n- eins\n- **zwei**\n\n1. a\n2. b\n\n> Tipp\n\nText *kursiv*")).toBe(
      "<h2>Titel</h2>\n<ul><li>eins</li><li><strong>zwei</strong></li></ul>\n<ol><li>a</li><li>b</li></ol>\n<blockquote><p>Tipp</p></blockquote>\n<p>Text <em>kursiv</em></p>");
  });

  it("opens only external links in a new tab", () => {
    expect(markdownToHtml("[intern](/kalender)")).toBe('<p><a href="/kalender">intern</a></p>');
    expect(markdownToHtml("[extern](https://example.com)")).toContain('target="_blank" rel="noopener"');
  });

  it("groups consecutive images into a gallery", () => {
    const html = markdownToHtml("![Vorher](/a.jpg)\n![](/b.jpg)");
    expect(html).toContain("journalGallery2");
    expect(html.match(/<figcaption>/g)).toHaveLength(1);
  });

  it("escapes HTML", () => {
    expect(markdownToHtml("<script>alert(1)</script>")).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });
});

it("formatDate uses the German format", () => {
  expect(formatDate("2026-12-02")).toBe("2. Dezember 2026");
});
