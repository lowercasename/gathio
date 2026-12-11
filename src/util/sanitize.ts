import { JSDOM } from "jsdom";
import DOMPurify from "dompurify";
import handlebars from "handlebars";
import serialize from "serialize-javascript";

const purify = DOMPurify(new JSDOM("").window);

// Parses an HTML fragment and keeps only DOMPurify's allowlisted markup.
// Every HTML string that leaves the server outside a Handlebars template
// (emails, ActivityPub content) must pass through this.
export const sanitizeHTML = (html: string): string => purify.sanitize(html);

// Encodes plain text (names, locations) for use inside HTML we assemble by
// hand, using the same escaping Handlebars applies to {{ }} expressions.
export const escapeHTML = (text: unknown): string =>
  handlebars.escapeExpression(text == null ? "" : String(text));

// Serializes data for an inline <script> block. HTML sanitization is the wrong
// tool there: the values must round-trip unchanged, but "</script>" and
// friends must not be able to end the block.
export const jsonForScript = (data: unknown): string =>
  serialize(data, { isJSON: true });

export const isHttpUrl = (url: unknown): url is string => {
  if (typeof url !== "string") return false;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

// Returns the URL only if it is http(s), so stored or federated values such
// as "javascript:..." can never become a clickable link.
export const safeUrl = (url: unknown): string => (isHttpUrl(url) ? url : "");
