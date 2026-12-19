const form = document.querySelector("#unlock");
const password = document.querySelector("#password");
const reveal = document.querySelector("#reveal");
const submit = document.querySelector("#open");
const statusLine = document.querySelector("#status");
const decode = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));

function togglePassword(visible) {
  password.type = visible ? "text" : "password";
  reveal.setAttribute("aria-label", visible ? "Hide password" : "Show password");
}

reveal.addEventListener("click", () => togglePassword(password.type === "password"));

async function getContentKey(secret, manifest) {
  const aes = { name: "AES-GCM", length: 256 };
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveKey"]
  );
  const wrappingKey = await crypto.subtle.deriveKey({
    name: "PBKDF2", salt: decode(manifest.salt),
    iterations: manifest.iterations, hash: "SHA-256"
  }, material, aes, false, ["unwrapKey"]);

  return crypto.subtle.unwrapKey(
    "raw", decode(manifest.wrappedKey), wrappingKey,
    { name: "AES-GCM", iv: decode(manifest.keyIV) }, aes, false, ["decrypt"]
  );
}

async function loadLetter(key, manifest) {
  const version = encodeURIComponent(manifest.contentIV);
  const response = await fetch("letter.bin?v=" + version);
  if (!response.ok) throw new Error("Download failed");
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(manifest.contentIV) }, key, await response.arrayBuffer()
  );
  const stream = new Blob([decrypted]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Blob([await new Response(stream).arrayBuffer()], { type: "text/html;charset=utf-8" });
}

function openLetter(blob) {
  const frame = document.createElement("iframe");
  frame.title = "Your letter";
  frame.setAttribute("sandbox", "allow-scripts allow-downloads");
  frame.allow = "fullscreen";
  const url = URL.createObjectURL(blob);
  frame.src = url;
  document.querySelector("main").hidden = true;
  document.body.append(frame);
  frame.focus();

  window.addEventListener("pagehide", () => {
    frame.remove();
    URL.revokeObjectURL(url);
    document.querySelector("main").hidden = false;
    statusLine.textContent = "";
  }, { once: true });
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submit.disabled) return;
  if (location.protocol === "file:") {
    statusLine.textContent = "Open the website link or the offline copy from your ZIP.";
    return;
  }
  if (!window.crypto?.subtle || !window.DecompressionStream) {
    statusLine.textContent = "Please open the secure link in an up-to-date browser.";
    return;
  }

  const secret = password.value.trim();
  togglePassword(false);
  submit.disabled = true;
  password.readOnly = true;
  statusLine.textContent = "Checking your password…";
  try {
    const response = await fetch("letter.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Letter unavailable");
    const manifest = await response.json();
    let key;
    try {
      key = await getContentKey(secret, manifest);
    } catch (error) {
      if (error.name !== "OperationError") throw error;
      statusLine.textContent = "That password didn’t match. Please try again.";
      return;
    }
    password.value = "";
    statusLine.textContent = "Opening your letter, photos and film…";
    openLetter(await loadLetter(key, manifest));
  } catch {
    statusLine.textContent = "The letter couldn’t load. Check your connection and try again.";
  } finally {
    submit.disabled = false;
    password.readOnly = false;
    if (!document.querySelector("iframe")) {
      password.focus();
      password.select();
    }
  }
});
