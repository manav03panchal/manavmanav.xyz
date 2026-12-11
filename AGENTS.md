# manavmanav.xyz

Plain static site. Simplicity is the point: do not add frameworks, bundlers,
linters, client JS or dependencies beyond `marked`.

- `pages/**/*.md` are the pages; `build.mjs` renders each into `dist/` through
  `template.html`. The first `# ` heading is the page title. No front matter.
- `static/` is copied to `dist/` unchanged (`style.css`, `CNAME`, favicon).
- `drafts/` is not built.
- `npm run build` builds; `npm run dev` builds and serves on port 4321.
- Deployed to GitHub Pages from `main`.
- Development happens on WSL2: browsers are headless-only and system packages
  need sudo.
