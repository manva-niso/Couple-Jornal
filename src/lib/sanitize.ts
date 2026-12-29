import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "blockquote",
  "code",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "a",
  "hr",
  "span",
  "div",
];

/**
 * Strict server-side HTML sanitizer backed by `sanitize-html` (real HTML parser).
 * Neutralizes XSS payloads including `<img/src=x/onerror=alert(1)>`, `<script>`,
 * `<svg onload=...>`, and `javascript:` / `data:` URL schemes.
 */
export function sanitizeJournalHtml(input: string): string {
  if (!input) return "";
  return sanitizeHtml(input, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      span: ["data-audio-id"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
      }),
    },
    disallowedTagsMode: "discard",
  });
}
