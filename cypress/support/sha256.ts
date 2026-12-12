// The unattend and answers links are keyed on a SHA-256 hash of the attendee's
// removal password. Specs run in the browser, so hash with Web Crypto.
export const sha256Hex = (win: Cypress.AUTWindow, input: string) =>
  win.crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(input))
    .then((buffer) =>
      Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join(""),
    );
