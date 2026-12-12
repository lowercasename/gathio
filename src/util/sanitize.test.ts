import assert from "node:assert/strict";
import { test } from "node:test";
import {
  escapeHTML,
  jsonForScript,
  safeUrl,
  sanitizeHTML,
} from "./sanitize.js";

test("jsonForScript cannot close the surrounding script element", () => {
  const data = { name: "</script><script>alert('Hello!')</script>" };
  const output = jsonForScript(data);
  assert.ok(!output.includes("<"));
  assert.ok(!output.includes(">"));
  assert.deepEqual(JSON.parse(output), data);
});

test("jsonForScript round-trips ordinary values", () => {
  const data = { name: "Tea & <3", location: undefined, max: 4, open: true };
  assert.deepEqual(JSON.parse(jsonForScript(data)), {
    name: "Tea & <3",
    max: 4,
    open: true,
  });
});

test("jsonForScript escapes JavaScript line terminators", () => {
  const output = jsonForScript({ name: "a\u2028b\u2029c" });
  assert.ok(!/[\u2028\u2029]/.test(output));
});

test("escapeHTML encodes markup instead of removing it", () => {
  assert.equal(
    escapeHTML('<img src=x onerror="alert(1)">'),
    "&lt;img src&#x3D;x onerror&#x3D;&quot;alert(1)&quot;&gt;",
  );
  assert.equal(escapeHTML(undefined), "");
});

test("sanitizeHTML keeps safe markup and drops scripts and handlers", () => {
  const clean = sanitizeHTML(
    '<p>Hi <a href="https://example.com" onclick="x()">there</a></p>' +
      "<script>alert(1)</script><img src=x onerror=alert(1)>",
  );
  assert.ok(clean.includes('<a href="https://example.com">there</a>'));
  assert.ok(!clean.includes("script"));
  assert.ok(!clean.includes("onerror"));
  assert.ok(!clean.includes("onclick"));
});

test("sanitizeHTML removes javascript: links", () => {
  assert.ok(
    !sanitizeHTML('<a href="javascript:alert(1)">x</a>').includes("javascript"),
  );
});

test("safeUrl only passes http and https URLs", () => {
  assert.equal(
    safeUrl("https://example.com/a?b=c"),
    "https://example.com/a?b=c",
  );
  assert.equal(safeUrl("http://example.com"), "http://example.com");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("data:text/html,<script>alert(1)</script>"), "");
  assert.equal(safeUrl("not a url"), "");
  assert.equal(safeUrl(undefined), "");
});
