// The editable album and original media can live next to the public build.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const types = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json", bin: "application/octet-stream",
  svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2"
};
const publicFile = /^\/(?:index\.html|unlock\.(?:css|js)|letter\.(?:json|bin)|media\/\d+\.bin|images\/(?:cosmos\.webp|(?:heart|grain|postmark)\.svg)|fonts\/[\w-]+\.woff2)$/;

export const server = createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  const file = path === "/" ? "/index.html" : path;
  if (!publicFile.test(file) || !["GET", "HEAD"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const data = await readFile(new URL("." + file, import.meta.url));
    response.writeHead(200, {
      "Content-Type": types[file.split(".").pop()],
      "Cache-Control": "no-store",
      "Content-Length": data.length
    });
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(4173, "127.0.0.1", () => console.log("Open http://127.0.0.1:4173/"));
}
