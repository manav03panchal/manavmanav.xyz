// The markdown renderer: markdown-it, its plugins, and the site's own rules.
import katex from "@vscode/markdown-it-katex";
import hljs from "highlight.js";
import markdownIt from "markdown-it";
import anchor from "markdown-it-anchor";
import deflist from "markdown-it-deflist";
import { full as emoji } from "markdown-it-emoji";
import footnote from "markdown-it-footnote";
import mark from "markdown-it-mark";
import sub from "markdown-it-sub";
import sup from "markdown-it-sup";
import taskLists from "markdown-it-task-lists";
import { SITE } from "./site.mjs";

const UNSPLASH_PHOTO = /https:\/\/images\.unsplash\.com\/[\w-]+/g;
const SRCSET_WIDTHS = [640, 960, 1280, 1920];
const DEFAULT_WIDTH = 1280;
// Matches the 44em text column in style.css.
const IMAGE_SIZES = "(min-width: 46em) 44em, 100vw";

export const MERMAID_BLOCK = '<pre class="mermaid">';

const { escapeHtml } = markdownIt().utils;

// A mermaid block is left as text for the browser to draw; without JavaScript
// the reader still sees the diagram's source. Returning "" for an unknown
// language lets markdown-it escape the code itself.
const highlight = (code, language) => {
  if (language === "mermaid") {
    return `${MERMAID_BLOCK}${escapeHtml(code)}</pre>`;
  }
  return hljs.getLanguage(language) ? hljs.highlight(code, { language }).value : "";
};

export const md = markdownIt({ highlight, html: true, linkify: true })
  .use(anchor, { tabIndex: false })
  .use(deflist)
  .use(emoji)
  .use(footnote)
  // MathML is drawn by the browser, so no KaTeX stylesheet or fonts are needed.
  .use(katex.default, { output: "mathml", throwOnError: false })
  .use(mark)
  .use(sub)
  .use(sup)
  .use(taskLists);

// --- Sticky notes -----------------------------------------------------------
// [text]{note} becomes text with a note that shows on hover, focus or tap.

const stickyNote = (state, silent) => {
  if (state.src[state.pos] !== "[") {
    return false;
  }
  const textEnd = state.md.helpers.parseLinkLabel(state, state.pos, true);
  const noteEnd = state.src.indexOf("}", textEnd + 2);
  const isNote =
    textEnd >= 0 && state.src[textEnd + 1] === "{" && noteEnd >= 0 && noteEnd <= state.posMax;
  if (!isNote) {
    return false;
  }
  if (!silent) {
    const open = state.push("note_open", "span", 1);
    open.attrs = [
      ["class", "note"],
      ["tabindex", "0"],
    ];
    // The marked text is parsed as ordinary inline markdown.
    const lineEnd = state.posMax;
    state.pos += 1;
    state.posMax = textEnd;
    state.md.inline.tokenize(state);
    state.posMax = lineEnd;
    const note = state.md.renderInline(state.src.slice(textEnd + 2, noteEnd));
    state.push("html_inline", "", 0).content = `<span class="note-body" role="note">${note}</span>`;
    state.push("note_close", "span", -1);
  }
  state.pos = noteEnd + 1;
  return true;
};

md.inline.ruler.before("link", "sticky_note", stickyNote);

// --- Links ------------------------------------------------------------------
// Links to other sites open in a new tab.

const isExternal = (href) => href.startsWith("http") && !href.startsWith(SITE);

const renderToken = (tokens, index, options, _env, self) =>
  self.renderToken(tokens, index, options);

md.renderer.rules.link_open = (tokens, index, ...rest) => {
  const token = tokens[index];
  if (isExternal(token.attrGet("href"))) {
    token.attrSet("target", "_blank");
    token.attrSet("rel", "noopener noreferrer");
  }
  return renderToken(tokens, index, ...rest);
};

// --- Images -----------------------------------------------------------------
// Every image loads lazily. An Unsplash photo also gets responsive sizes from
// Unsplash's image server, where auto=format picks AVIF or WebP, and its real
// dimensions so the page reserves its space before it loads.

const photoSizes = new Map();

const measurePhoto = async (photo) => {
  try {
    const response = await fetch(`${photo}?fm=json`);
    const { PixelHeight, PixelWidth } = await response.json();
    photoSizes.set(photo, { height: PixelHeight, width: PixelWidth });
  } catch {
    // Offline or unknown photo: the image still works, without reserved space.
    photoSizes.set(photo, null);
  }
};

// The Unsplash photos a page uses, in order. Call before rendering the page.
export const findPhotos = async (markdown) => {
  const photos = [...new Set(markdown.match(UNSPLASH_PHOTO))];
  await Promise.all(photos.filter((photo) => !photoSizes.has(photo)).map(measurePhoto));
  return photos;
};

const resized = (photo, width) => `${photo}?auto=format&fit=max&q=80&w=${width}`;

const renderImage = md.renderer.rules.image;

md.renderer.rules.image = (tokens, index, ...rest) => {
  const token = tokens[index];
  const [photo] = token.attrGet("src").match(UNSPLASH_PHOTO) ?? [];
  token.attrSet("loading", "lazy");
  token.attrSet("decoding", "async");
  if (photo) {
    const srcset = SRCSET_WIDTHS.map((width) => `${resized(photo, width)} ${width}w`);
    token.attrSet("src", resized(photo, DEFAULT_WIDTH));
    token.attrSet("srcset", srcset.join(", "));
    token.attrSet("sizes", IMAGE_SIZES);
    const size = photoSizes.get(photo);
    if (size) {
      token.attrSet("width", String(size.width));
      token.attrSet("height", String(size.height));
    }
  }
  return renderImage(tokens, index, ...rest);
};
