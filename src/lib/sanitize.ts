/**
 * Lightweight server-side HTML sanitizer for TipTap journal content.
 * Removes dangerous elements (<script>, <iframe>, <object>, <embed>, <style>, <svg>, etc.),
 * inline event handlers (on*), and unsafe URL schemes (javascript:, vbscript:, data:text/html).
 */
export function sanitizeJournalHtml(input: string): string {
  if (!input) return "";

  let html = input;

  // Remove HTML comments
  html = html.replace(/<!--[\s\S]*?-->/g, "");

  // Drop dangerous container tags and their contents
  const dropWithContent = [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "applet",
    "svg",
    "math",
    "template",
    "noscript",
    "form",
  ];
  for (const tag of dropWithContent) {
    const re = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
    html = html.replace(re, "");
    const selfClosing = new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi");
    html = html.replace(selfClosing, "");
  }

  // Strip inline event handlers (onclick=..., onerror=..., etc.)
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize dangerous schemes inside href / src / xlink:href attributes
  html = html.replace(
    /(\b(?:href|src|xlink:href)\s*=\s*)(["']?)([\s\S]*?)\2(?=\s|>|\/)/gi,
    (_full, attr: string, quote: string, rawVal: string) => {
      const normalized = rawVal.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
      if (
        normalized.startsWith("javascript:") ||
        normalized.startsWith("vbscript:") ||
        normalized.startsWith("data:text/html") ||
        normalized.startsWith("data:application/xhtml")
      ) {
        return `${attr}${quote}#${quote}`;
      }
      return `${attr}${quote}${rawVal}${quote}`;
    }
  );

  return html;
}
