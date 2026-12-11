# manavmanav.xyz

Plain static site. Simplicity is the point: do not add frameworks, bundlers or
linters, and keep the number of files small.

- `pages/**/*.md` are the pages. `build.mjs` renders each into `dist/` through
  `template.html`, and writes `rss.xml` and `sitemap.xml`. The first `# `
  heading is the page title. There is no front matter.
- A post is a file in `pages/blog/` with a line holding only an ISO date.
- `markdown.mjs` holds the renderer: `markdown-it` and its plugins,
  `highlight.js` for code, KaTeX with MathML output for math, and the site's
  own rules (sticky notes `[text]{note}`, new-tab external links, responsive
  Unsplash images).
- `site.mjs` holds the site URL, author name, email and profile links.
- `static/` is copied to `dist/` unchanged. Colours and fonts are custom
  properties at the top of `static/style.css`.
- The only client JavaScript is mermaid (`static/diagrams.js`), self-hosted and
  loaded only on pages with a diagram.
- `drafts/` is not built.
- `npm run build` builds; `npm run dev` builds and serves on port 4321;
  `npm run new "Title"` creates a post.
- Deployed to GitHub Pages from `main`.
- Development happens on WSL2: browsers are headless-only and system packages
  need sudo.
