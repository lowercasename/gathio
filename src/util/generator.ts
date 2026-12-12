import crypto from "node:crypto";
import { customAlphabet } from "nanoid";

// This alphabet (used to generate all event, group, etc. IDs) is missing '-'
// because ActivityPub doesn't like it in IDs
const nanoid = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_",
  21,
);

// Tokens are credentials: an edit token alone authorises changing an event.
// nanoid draws from the crypto random source, unlike Math.random().
const token = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 32);

export const generateEventID = () => nanoid();

export const generateEditToken = () => token();

export const generateMagicLinkToken = () => token();

export const generateRSAKeypair = () => {
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: 4096,
    publicKeyEncoding: {
      type: "spki",
      format: "pem",
    },
    privateKeyEncoding: {
      type: "pkcs8",
      format: "pem",
    },
  });
};

export const hashString = (input: string) =>
  crypto.createHash("sha256").update(input).digest("hex");
