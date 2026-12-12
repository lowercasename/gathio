import assert from "node:assert/strict";
import { test } from "node:test";
import { generateEditToken, generateMagicLinkToken } from "./generator.js";

for (const [name, generate] of [
  ["edit token", generateEditToken],
  ["magic link token", generateMagicLinkToken],
] as const) {
  test(`a new ${name} is 32 lowercase letters and digits`, () => {
    assert.match(generate(), /^[0-9a-z]{32}$/);
  });

  test(`a new ${name} does not come from Math.random`, (t) => {
    t.mock.method(Math, "random", () => {
      throw new Error("Math.random must not be used for tokens");
    });
    assert.notEqual(generate(), generate());
  });
}
