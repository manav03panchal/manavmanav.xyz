// Draws mermaid code blocks as diagrams, in the colours from style.css.
// Only pages that contain a diagram load this file.
import mermaid from "/mermaid/mermaid.esm.min.mjs";

const styles = getComputedStyle(document.documentElement);
const color = (name) => styles.getPropertyValue(name).trim();

mermaid.initialize({
  startOnLoad: true,
  theme: "base",
  themeVariables: {
    background: color("--paper"),
    fontFamily: color("--sans"),
    lineColor: color("--ink"),
    primaryBorderColor: color("--ink"),
    primaryColor: color("--panel"),
    primaryTextColor: color("--ink"),
    secondaryColor: color("--note"),
    tertiaryColor: color("--paper"),
  },
});
