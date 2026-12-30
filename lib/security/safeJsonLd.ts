/**
 * Safely serializes JSON-LD for `<script type="application/ld+json">` so
 * `<`, `>`, `&`, and line/paragraph separators can never break out of a `<script>` tag.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
