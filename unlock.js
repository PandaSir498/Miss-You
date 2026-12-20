const form = document.querySelector("#unlock");
const password = document.querySelector("#password");
const reveal = document.querySelector("#reveal");
const submit = document.querySelector("#open");
const statusLine = document.querySelector("#status");
const main = document.querySelector("main");
const decode = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));

function togglePassword(visible) {
  password.type = visible ? "text" : "password";
  reveal.setAttribute("aria-label", visible ? "Hide password" : "Show password");
}

reveal.addEventListener("click", () => togglePassword(password.type === "password"));
password.addEventListener("input", () => {
  if (!submit.disabled) statusLine.textContent = "";
});

function setBusy(busy) {
  submit.disabled = busy;
  reveal.disabled = busy;
  password.readOnly = busy;
}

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

// Support browsers without AbortSignal.timeout or AbortSignal.any.
async function withTimeout(ms, parent, run) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, ms);
  if (parent?.aborted) abort();
  else parent?.addEventListener("abort", abort);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener("abort", abort);
  }
}

async function loadManifest() {
  const manifest = await withTimeout(15000, null, async signal => {
    const response = await fetch("letter.json", { cache: "no-store", signal });
    if (!response.ok) throw new Error("Letter unavailable");
    return response.json();
  });
  // Earlier, single-file builds do not have a media list.
  manifest.mediaIVs ??= [];
  if (!Array.isArray(manifest.mediaIVs) || !manifest.contentIV || !manifest.wrappedKey) {
    throw new Error("Incomplete letter");
  }
  return manifest;
}

// Fetch only the public metadata while the visitor enters their password.
let metadata;
let session;
if (location.protocol === "file:") {
  form.hidden = true;
  document.querySelector("#localHelp").hidden = false;
} else if (!window.crypto?.subtle || !window.AbortController) {
  submit.disabled = true;
  statusLine.textContent = "Please open the secure link in an up-to-date browser.";
} else {
  metadata = loadManifest().catch(() => null);
}

window.addEventListener("pagehide", () => {
  if (session) {
    session.abort();
    session = null;
    setBusy(false);
  }
  metadata = null;
  password.value = "";
  togglePassword(false);
  statusLine.textContent = "";
});

async function decryptFile(key, path, iv, sessionSignal) {
  const bytes = await withTimeout(90000, sessionSignal, async signal => {
    const response = await fetch(path + "?v=" + encodeURIComponent(iv), { signal });
    if (!response.ok) throw new Error("Download failed");
    return response.arrayBuffer();
  });
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(iv) }, key, bytes);
}

async function loadLetter(key, manifest, signal) {
  const decrypted = await decryptFile(key, "letter.bin", manifest.contentIV, signal);
  if (manifest.compression === "none") return new Blob([decrypted], { type: "text/html;charset=utf-8" });
  // Older builds used gzip.
  const stream = new Blob([decrypted]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Blob([await new Response(stream).arrayBuffer()], { type: "text/html;charset=utf-8" });
}

async function emailLike({ recipient, photo }, signal) {
  if (!Number.isInteger(photo) || photo < 1 || photo > 999 ||
      !/^[\w.+-]+@gmail\.com$/i.test(recipient)) return "failed";
  // Use the site's origin for FormSubmit, never a private photo or page fragment.
  const response = await fetch("https://formsubmit.co/ajax/" + recipient, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    referrerPolicy: "origin",
    credentials: "omit",
    signal,
    body: JSON.stringify({
      _subject: "Someone liked photo " + photo + " in your album",
      message: "A heart for photo " + photo + " ♥"
    })
  });
  const result = await response.json();
  if (response.ok && String(result.success) === "true") return "sent";
  return /activat/i.test(result.message) ? "activation" : "failed";
}

function openLetter(blob, key, manifest, signal) {
  const frame = document.createElement("iframe");
  frame.title = "Your letter";
  frame.setAttribute("sandbox", "allow-scripts allow-downloads");
  frame.allow = "fullscreen";
  // Keep the key here. Only this frame can request numbered items from this build.
  window.addEventListener("message", async event => {
    const id = event.data?.media;
    const port = event.ports[0];
    if (event.source !== frame.contentWindow || event.origin !== "null" || !port) return;
    try {
      if (event.data?.like) {
        port.postMessage(await withTimeout(15000, signal, request => emailLike(event.data.like, request)));
        return;
      }
      if (!Number.isInteger(id) || id < 0 || id >= manifest.mediaIVs.length) {
        port.postMessage(null);
        return;
      }
      const bytes = await decryptFile(key, "media/" + id + ".bin", manifest.mediaIVs[id], signal);
      port.postMessage(bytes, [bytes]);
    } catch {
      port.postMessage(null);
    } finally {
      port.close();
    }
  }, { signal });
  const url = URL.createObjectURL(blob);
  frame.src = url;
  main.hidden = true;
  document.body.append(frame);
  frame.focus();

  signal.addEventListener("abort", () => {
    frame.remove();
    URL.revokeObjectURL(url);
    main.hidden = false;
  }, { once: true });
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (main.hidden || form.hidden || submit.disabled) return;

  const secret = password.value.trim();
  togglePassword(false);
  if (!secret) {
    statusLine.textContent = "Please enter your password.";
    password.focus();
    password.select();
    return;
  }
  session = new AbortController();
  password.blur();
  const { signal } = session;
  setBusy(true);
  statusLine.textContent = "Checking your password…";
  try {
    const manifest = (await metadata) ?? await loadManifest();
    if (signal.aborted) return;
    metadata = null;
    let key;
    try {
      key = await getContentKey(secret, manifest);
    } catch (error) {
      if (signal.aborted) return;
      if (error.name !== "OperationError") throw error;
      statusLine.textContent = "That password didn’t match. Please try again.";
      return;
    }
    if (signal.aborted) return;
    statusLine.textContent = "Opening your letter…";
    const blob = await loadLetter(key, manifest, signal);
    if (signal.aborted) return;
    password.value = "";
    openLetter(blob, key, manifest, signal);
  } catch {
    if (signal.aborted) return;
    metadata = null;
    statusLine.textContent = "The letter couldn’t load. Check your connection and try again.";
  } finally {
    if (!signal.aborted) {
      setBusy(false);
      if (!main.hidden) {
        password.focus();
        password.select();
      }
    }
  }
});
