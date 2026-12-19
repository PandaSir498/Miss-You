// Run locally with a standalone HTML file and a separate password file.
import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, webcrypto } from "node:crypto";
import { gzipSync } from "node:zlib";

const [htmlPath, passwordPath] = process.argv.slice(2);
if (!htmlPath || !passwordPath) {
  throw new Error("Usage: node seal.mjs path/to/offline.html path/to/password.txt");
}

// The sandbox blocks autofocus. The dialog's first control receives focus on open.
const html = (await readFile(htmlPath, "utf8")).replace(/ autofocus>/g, ">");
const password = (await readFile(passwordPath, "utf8")).trim();
if (!password || !html.length) throw new Error("Both inputs are required.");

const { subtle } = webcrypto;
const salt = randomBytes(16);
const keyIV = randomBytes(12);
const contentIV = randomBytes(12);
const iterations = 600000;
const aes = { name: "AES-GCM", length: 256 };
const input = await subtle.importKey("raw", Buffer.from(password), "PBKDF2", false, ["deriveKey"]);
const wrappingKey = await subtle.deriveKey(
  { name: "PBKDF2", salt, iterations, hash: "SHA-256" }, input, aes, false, ["wrapKey"]
);

// A small wrapped key lets the browser reject a typo before downloading the album.
const contentKey = await subtle.generateKey(aes, true, ["encrypt"]);
const wrappedKey = await subtle.wrapKey("raw", contentKey, wrappingKey, { name: "AES-GCM", iv: keyIV });
const ciphertext = await subtle.encrypt({ name: "AES-GCM", iv: contentIV }, contentKey, gzipSync(html));

const base64 = bytes => Buffer.from(bytes).toString("base64");
const manifest = {
  iterations, salt: base64(salt), keyIV: base64(keyIV),
  wrappedKey: base64(wrappedKey), contentIV: base64(contentIV)
};
await writeFile(new URL("letter.bin", import.meta.url), new Uint8Array(ciphertext));
await writeFile(new URL("letter.json", import.meta.url), JSON.stringify(manifest, null, 2) + "\n");
console.log("Saved the encrypted letter and its public metadata.");
