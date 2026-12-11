# manavmanav.xyz

My personal site. Markdown files, one HTML template, one stylesheet.

```sh
npm install
npm run dev      # builds, then serves dist/ at http://localhost:4321
npm run build    # outputs to dist/
```

- `pages/` holds the site. Each `.md` file becomes a page: `pages/books.md` is
  `/books/`, `pages/blog/some-post.md` is `/blog/some-post/`. The first `# `
  heading is the page title.
- `drafts/` is not built. Move a file into `pages/blog/` and link it from
  `pages/blog/index.md` to publish it.
- `template.html` wraps every page. `static/` is copied as is.

Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`.
