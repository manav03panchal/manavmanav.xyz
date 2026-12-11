// Creates pages/blog/<slug>.md. The build lists it on the blog and home pages.
// Usage: npm run new "Post title"
import { writeFile } from "node:fs/promises";

const NON_SLUG_CHARACTERS = /[^a-z0-9]+/g;
const EDGE_DASHES = /^-|-$/g;

const title = process.argv.slice(2).join(" ").trim();
const slug = title
  .toLowerCase()
  .replace(NON_SLUG_CHARACTERS, "-")
  .replace(EDGE_DASHES, "");

if (!slug) {
  console.error('Usage: npm run new "Post title"');
  process.exit(1);
}

// en-CA formats as YYYY-MM-DD in local time.
const date = new Date().toLocaleDateString("en-CA");
const file = `pages/blog/${slug}.md`;

try {
  // "wx" refuses to overwrite an existing post.
  await writeFile(file, `# ${title}\n\n${date}\n\n`, { flag: "wx" });
} catch (error) {
  if (error.code !== "EEXIST") {
    throw error;
  }
  console.error(`${file} already exists.`);
  process.exit(1);
}

console.log(file);
