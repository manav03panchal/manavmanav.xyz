// Renders pages/**/*.md into dist/ with template.html, and copies static/.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { marked } from "marked";

const TITLE = /^# (.+)$/m;
const template = await readFile("template.html", "utf8");

await rm("dist", { force: true, recursive: true });
await cp("static", "dist", { recursive: true });

const files = await readdir("pages", { recursive: true });

for (const file of files.filter((name) => name.endsWith(".md"))) {
  const markdown = await readFile(join("pages", file), "utf8");
  const name = file.slice(0, -".md".length);
  // index.md and 404.md keep their names; anything else gets a clean URL.
  const isRootFile = name === "404" || name === "index" || name.endsWith("/index");
  const out = join("dist", isRootFile ? `${name}.html` : `${name}/index.html`);
  const html = template
    .replace("{{title}}", () => markdown.match(TITLE)?.[1] ?? "Manav Panchal")
    .replace("{{content}}", () => marked.parse(markdown));

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
}
