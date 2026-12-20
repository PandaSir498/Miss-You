// Build the static site using the local keepsake and a separate password file.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomBytes, webcrypto } from "node:crypto";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const [htmlPath, passwordPath] = process.argv.slice(2);
if (!htmlPath || !passwordPath) {
  throw new Error("Usage: node seal.mjs path/to/keepsake.html path/to/password.txt");
}
const local = file => readFile(resolve(dirname(htmlPath), file));
const output = (file, data) => writeFile(new URL(file, import.meta.url), data);
const base64 = bytes => Buffer.from(bytes).toString("base64");
const inline = (type, bytes) => `data:${type};base64,${base64(bytes)}`;
let html = (await readFile(htmlPath, "utf8")).replace(/ autofocus>/g, ">");
const password = (await readFile(passwordPath, "utf8")).trim();
if (!password || !html.length) throw new Error("Both inputs are required.");
if (html.includes('id="unlock"')) throw new Error("Choose the letter source, not the unlock screen.");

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

const mediaIVs = [];
const media = {};
// Finish reading and processing every input before replacing a working build.
const assets = new Map();

async function sealAsset(name, data) {
  const id = mediaIVs.length;
  const iv = randomBytes(12);
  const bytes = await subtle.encrypt({ name: "AES-GCM", iv }, contentKey, data);
  mediaIVs.push(base64(iv));
  media[name] = id;
  assets.set(`media/${id}.bin`, new Uint8Array(bytes));
}

// Keep the cover self-contained. Encrypt the larger assets individually so
// they can be fetched on demand without exposing filenames or private content.
if (html.includes('src="script.js"')) {
  const script = '<script src="script.js" defer></script>';
  const stylesheet = '<link rel="stylesheet" href="style.css">';
  if (!html.includes(script) || !html.includes(stylesheet) || !html.includes("</body>")) {
    throw new Error("Missing keepsake script, stylesheet or closing body tag.");
  }
  const sharp = createRequire(import.meta.url)("sharp");
  const webImage = async (file, width, quality) => sharp(await local(file))
    .autoOrient().resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();

  const app = (await local("script.js")).toString();
  let css = (await local("style.css")).toString();
  const flowers = await webImage("images/cosmos.png", 440, 84);
  assets.set("images/cosmos.webp", flowers);
  html = html.replaceAll("images/cosmos.png", inline("image/webp", flowers));
  for (const file of ["images/heart.svg", "images/grain.svg", "images/postmark.svg"]) {
    const data = inline("image/svg+xml", await local(file));
    css = css.replaceAll(file, data);
    html = html.replaceAll(file, data);
  }
  for (const [, file] of css.matchAll(/url\("(fonts\/[^"]+\.woff2)"\)/g)) {
    css = css.replaceAll(file, inline("font/woff2", await local(file)));
  }

  const cover = html.match(/class="portrait" src="([^"]+)"/)?.[1];
  if (!cover) throw new Error("Missing cover portrait.");
  html = html.replace('src="' + cover + '"', 'src="' + inline("image/webp", await webImage(cover, 950, 84)) + '"');

  const thumbnails = {};
  for (const [, name] of app.matchAll(/^\s*\["([^"]+\.(?:png|webp|jpe?g))",/gm)) {
    const file = "images/" + name;
    if (file in media) continue;
    const photo = file.endsWith(".webp") ? await local(file) : await webImage(file, 1920, 92);
    await sealAsset(file, photo);
    const small = await sharp(photo).resize({width: 220, height: 300, fit: "inside"}).webp({quality: 72}).toBuffer();
    thumbnails[file] = inline("image/webp", small);
  }
  if (!Object.keys(thumbnails).length) throw new Error("No album entries found");
  await sealAsset("thumbnails", Buffer.from(JSON.stringify(thumbnails)));

  for (const [, file] of html.matchAll(/<option value="(audio\/[^"]+\.(?:m4a|mp3))"/g)) {
    await sealAsset(file, await local(file));
  }
  for (const [, file] of html.matchAll(/src="([^"]+\.(?:m4a|mp4))"/g)) {
    await sealAsset(file, await local(file));
    html = html.replace('src="' + file + '"', 'data-src="' + file + '"')
      .replaceAll('href="' + file + '"', '');
  }
  for (const [, file] of html.matchAll(/<img src="(images\/[^"]+)"/g)) {
    if (!(file in media)) await sealAsset(file, await webImage(file, 1920, 92));
    html = html.replace('<img src="' + file + '"', '<img data-src="' + file + '"');
  }
  html = html.replace(stylesheet, () => '<style>' + css + '</style>')
    .replace(script, '')
    .replace('</body>', () => '<script>window.sealedMedia = ' + JSON.stringify(media) + ';\n' + app + '\n</script></body>');
}

// Keep decrypted content readable without the browser's DecompressionStream API.
const ciphertext = await subtle.encrypt({ name: "AES-GCM", iv: contentIV }, contentKey, Buffer.from(html));
const manifest = {
  compression: "none",
  iterations, salt: base64(salt), keyIV: base64(keyIV),
  wrappedKey: base64(wrappedKey), contentIV: base64(contentIV), mediaIVs
};
if (assets.size) {
  await mkdir(new URL("media/", import.meta.url), { recursive: true });
  await mkdir(new URL("images/", import.meta.url), { recursive: true });
  for (const [file, data] of assets) await output(file, data);
}
await output("letter.bin", new Uint8Array(ciphertext));
await output("letter.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(`Encrypted cover: ${ciphertext.byteLength} bytes. Deferred assets: ${mediaIVs.length}.`);
