// Builds the site into dist/: every pages/**/*.md through template.html, the
// files in static/, and rss.xml and sitemap.xml.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { findPhotos, MERMAID_BLOCK, md } from "./markdown.mjs";
import { AUTHOR, EMAIL, PROFILES, SITE } from "./site.mjs";

const DESCRIPTION_LENGTH = 160;
const LATEST_COUNT = 5;
const MERMAID_FILES = "node_modules/mermaid/dist";
const MERMAID_SCRIPT = '<script type="module" src="/diagrams.js"></script>';

// Markers a page can contain: the list of all posts, or of the newest few.
const ALL_POSTS = "<!-- posts -->";
const LATEST_POSTS = "<!-- latest -->";

const TITLE = /^# (.+)$/m;
// A line holding only a date marks when a post was published.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/m;
const DATE_PARAGRAPH = /<p>(\d{4}-\d{2}-\d{2})<\/p>/;
const PARAGRAPH = /<p[^>]*>(.*?)<\/p>/gs;
const NOTE_BODY = /<span class="note-body".*?<\/span>/gs;
const TAG = /<[^>]+>/g;
const WHITESPACE = /\s+/g;
const INDEX_FILE = /index\.html$/;
const PLACEHOLDER = /\{\{(\w+)\}\}/g;

const escape = md.utils.escapeHtml;

// --- Reading ----------------------------------------------------------------

// index.md and 404.md keep their names; any other page gets a clean URL.
const readPage = async (file) => {
  const markdown = await readFile(join("pages", file), "utf8");
  const name = file.slice(0, -".md".length);
  const keepsName = name === "404" || name === "index" || name.endsWith("/index");
  const out = keepsName ? `${name}.html` : `${name}/index.html`;
  const date = markdown.match(ISO_DATE)?.[0];
  return {
    date,
    isPost: name.startsWith("blog/") && !keepsName && Boolean(date),
    markdown,
    out,
    title: markdown.match(TITLE)?.[1] ?? AUTHOR,
    url: `${SITE}/${out.replace(INDEX_FILE, "")}`,
  };
};

// --- Rendering --------------------------------------------------------------

const postList = (posts) => {
  if (posts.length === 0) {
    return "Nothing here yet.";
  }
  const items = posts.map((post) => {
    const link = `<a href="${escape(post.url.slice(SITE.length))}">${escape(post.title)}</a>`;
    return `<li><time datetime="${post.date}">${post.date}</time> ${link}</li>`;
  });
  return `<ul class="posts">\n${items.join("\n")}\n</ul>`;
};

// The first paragraph of real text, for search results and link previews.
const describe = (html) => {
  for (const [, paragraph] of html.matchAll(PARAGRAPH)) {
    const text = md.utils
      .unescapeAll(paragraph.replace(NOTE_BODY, "").replace(TAG, ""))
      .replace(WHITESPACE, " ")
      .trim();
    if (text && !ISO_DATE.test(text)) {
      return text.length > DESCRIPTION_LENGTH
        ? `${text.slice(0, DESCRIPTION_LENGTH - 1).trimEnd()}…`
        : text;
    }
  }
  return "";
};

// Adds the rendered parts of a page: its HTML, description and preview image.
const renderPage = async (page, posts) => {
  const markdown = page.markdown
    .replace(ALL_POSTS, () => postList(posts))
    .replace(LATEST_POSTS, () => postList(posts.slice(0, LATEST_COUNT)));
  const [photo] = await findPhotos(markdown);

  // A paragraph holding only a date is the post's date line.
  page.content = md
    .render(markdown)
    .replace(DATE_PARAGRAPH, '<p class="date"><time datetime="$1">$1</time></p>');
  page.description = describe(page.content);
  // Link previews use the page's first photo, or the site-wide card.
  page.image = photo ? `${photo}?fm=jpg&fit=crop&q=80&w=1200&h=630` : `${SITE}/og.png`;
};

// Structured data: who the site belongs to on the home page, post details on posts.
const structuredData = (page) => {
  const author = { "@type": "Person", name: AUTHOR, sameAs: PROFILES, url: `${SITE}/` };
  let data = null;
  if (page.isPost) {
    data = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      author,
      datePublished: page.date,
      description: page.description,
      headline: page.title,
      image: page.image,
      url: page.url,
    };
  } else if (page.url === `${SITE}/`) {
    data = {
      "@context": "https://schema.org",
      "@graph": [author, { "@type": "WebSite", name: AUTHOR, url: `${SITE}/` }],
    };
  }
  if (!data) {
    return "";
  }
  // "<" is escaped so text can never close the script tag early.
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
};

const fillTemplate = (template, page, updated) => {
  const values = {
    author: escape(AUTHOR),
    content: page.content,
    description: escape(page.description),
    email: escape(EMAIL),
    image: escape(page.image),
    // Mermaid is the only script, and only pages with a diagram load it.
    scripts: page.content.includes(MERMAID_BLOCK) ? MERMAID_SCRIPT : "",
    structuredData: structuredData(page),
    title: escape(page.title === AUTHOR ? page.title : `${page.title} - ${AUTHOR}`),
    type: page.isPost ? "article" : "website",
    updated,
    url: escape(page.url),
  };
  return template.replace(PLACEHOLDER, (_, key) => values[key]);
};

// --- Feeds ------------------------------------------------------------------

const rss = (posts) => {
  const items = posts.map(
    (post) => `    <item>
      <title>${escape(post.title)}</title>
      <link>${escape(post.url)}</link>
      <guid>${escape(post.url)}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escape(post.description)}</description>
      <content:encoded><![CDATA[${post.content.replaceAll("]]>", "]]]]><![CDATA[>")}]]></content:encoded>
    </item>`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${AUTHOR}</title>
    <link>${SITE}/</link>
    <description>Posts from ${AUTHOR}.</description>
    <language>en</language>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>
`;
};

const sitemap = (pages) => {
  const urls = pages
    .filter((page) => page.out !== "404.html")
    .map((page) => {
      const lastmod = page.date ? `<lastmod>${page.date}</lastmod>` : "";
      return `  <url><loc>${escape(page.url)}</loc>${lastmod}</url>`;
    })
    .sort();
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
};

// --- Build ------------------------------------------------------------------

await rm("dist", { force: true, recursive: true });
await cp("static", "dist", { recursive: true });

const files = await readdir("pages", { recursive: true });
const pages = await Promise.all(files.filter((file) => file.endsWith(".md")).map(readPage));
const posts = pages
  .filter((page) => page.isPost)
  .sort((a, b) => b.date.localeCompare(a.date));

const template = await readFile("template.html", "utf8");
// en-CA formats as YYYY-MM-DD in local time.
const updated = new Date().toLocaleDateString("en-CA");

for (const page of pages) {
  await renderPage(page, posts);
  await mkdir(dirname(join("dist", page.out)), { recursive: true });
  await writeFile(join("dist", page.out), fillTemplate(template, page, updated));
}

await writeFile("dist/rss.xml", rss(posts));
await writeFile("dist/sitemap.xml", sitemap(pages));

// Mermaid's browser files are only shipped when some page draws a diagram.
if (pages.some((page) => page.content.includes(MERMAID_BLOCK))) {
  await cp(`${MERMAID_FILES}/mermaid.esm.min.mjs`, "dist/mermaid/mermaid.esm.min.mjs");
  await cp(`${MERMAID_FILES}/chunks/mermaid.esm.min`, "dist/mermaid/chunks/mermaid.esm.min", {
    filter: (source) => !source.endsWith(".map"),
    recursive: true,
  });
}
