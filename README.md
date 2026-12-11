# manavmanav.xyz

My personal site. Markdown files, one HTML template, one stylesheet.

```sh
npm install
npm run dev                # builds, then serves dist/ at http://localhost:4321
npm run build              # outputs to dist/
npm run new "Post title"   # new post in pages/blog/
```

Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`.

## Layout

| Path | What it is |
| --- | --- |
| `pages/` | The site. Each `.md` file is a page. |
| `drafts/` | Unpublished posts. Not built. |
| `static/` | Copied as is: stylesheet, fonts, favicon, `robots.txt`. |
| `template.html` | Wraps every page. |
| `site.mjs` | Site URL, name, email and profile links. |
| `markdown.mjs` | The markdown renderer and its custom rules. |
| `build.mjs` | Renders pages and writes `rss.xml` and `sitemap.xml`. |
| `new.mjs` | The `npm run new` command. |

## Writing

- `pages/books.md` is `/books/`, and `pages/blog/some-post.md` is
  `/blog/some-post/`. The first `# ` heading is the page title.
- A post is a file in `pages/blog/` with a line holding only a date
  (`2026-12-11`). Posts go into `rss.xml`; every page goes into `sitemap.xml`.
- To publish a draft, move it into `pages/blog/`.
- The first paragraph becomes the description in search results and link
  previews. The preview image is the page's first Unsplash photo, or
  `static/og.png`.

## Beyond plain markdown

- `<!-- posts -->` becomes the list of all posts, `<!-- latest -->` the newest
  five. The blog and home pages use them.
- `[text]{note}` puts a sticky note on `text` that shows on hover, focus or tap.
- Code blocks are syntax highlighted. A `mermaid` block is drawn as a diagram
  in the browser; it is the only JavaScript on the site, and only pages with a
  diagram load it.
- Footnotes, definition lists, task lists, tables, `$math$`, `==highlight==`,
  `H~2~O`, `x^2^` and `:emoji:` codes all work.
- An image from `images.unsplash.com` needs only the bare photo URL. The build
  adds responsive sizes, modern formats and dimensions.
- Links to other sites open in a new tab.
