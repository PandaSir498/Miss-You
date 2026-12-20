import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright-core";
import { server } from "./preview.mjs";

const passwordFile = process.env.LETTER_PASSWORD_FILE;
const protectedTest = { skip: !passwordFile && "Set LETTER_PASSWORD_FILE for the album tests" };
let base, browser;

before(async () => {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  base = "http://127.0.0.1:" + server.address().port;
  const channel = process.env.BROWSER_CHANNEL || (process.platform === "win32" ? "msedge" : "chrome");
  browser = channel === "webkit" ? await webkit.launch() : await chromium.launch({ channel });
});

after(async () => {
  server.close();
  await browser?.close();
});

async function newPage(t, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

async function enterPassword(page) {
  const secret = (await readFile(passwordFile, "utf8")).trim();
  await page.locator("#password").evaluate((input, value) => { input.value = value; }, secret);
  await page.click("#open");
}

async function letterFrame(page) {
  await page.frameLocator("iframe").locator("#page-time").waitFor();
  return page.frames()[1];
}

test("preview serves the public build only", async () => {
  for (const file of ["/", "/unlock.js?v=3", "/letter.json", "/letter.bin"]) {
    assert.equal((await fetch(base + file, { method: "HEAD" })).status, 200);
  }
  for (const file of ["/keepsake.html", "/script.js", "/images/album/sample.webp", "/.git/config", "/PRIVATE.md"]) {
    assert.equal((await fetch(base + file)).status, 404);
  }
});

test("opening index.html from disk explains how to start the site without fetching the manifest", async t => {
  const page = await newPage(t);
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto(new URL("index.html", import.meta.url).href);
  assert(await page.isVisible("#localHelp"));
  assert(await page.isHidden("#unlock"));
  assert(!requests.some(url => url.endsWith("letter.json")));
});

test("the unlock screen handles empty input and typos without fetching private content", async t => {
  const page = await newPage(t);
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto(base);
  await page.fill("#password", "  ");
  await page.click("#open");
  assert.match(await page.textContent("#status"), /enter your password/);
  await page.fill("#password", "intentionally-incorrect-for-test");
  await page.click("#reveal");
  assert.equal(await page.getAttribute("#password", "type"), "text");
  await page.press("#password", "Enter");
  await page.waitForSelector("#open:enabled");
  assert.match(await page.textContent("#status"), /didn’t match/);
  assert.equal(await page.getAttribute("#password", "type"), "password");
  assert(!requests.some(url => url.includes(".bin")));
  assert.equal(await page.locator("iframe").count(), 0);
});

test("a failed cover download can be retried, and reload locks the letter", protectedTest, async t => {
  const page = await newPage(t);
  await page.route("**/letter.bin?*", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto(base);
  await enterPassword(page);
  await page.waitForSelector("#open:enabled");
  assert.match(await page.textContent("#status"), /couldn’t load/);
  assert((await page.inputValue("#password")).length > 0);
  await page.click("#open");
  const frame = await letterFrame(page);
  assert(await page.locator("#password").evaluate(input => !input.value));
  await frame.click("#flipPhoto");
  assert.equal(await frame.getAttribute("#flipPhoto", "aria-pressed"), "true");
  await page.reload();
  assert(await page.isVisible("#unlock"));
  assert.equal(await page.locator("iframe").count(), 0);
});

test("phone taps open the letter and thumbnails without newer browser APIs", protectedTest, async t => {
  const page = await newPage(t, {
    viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: "reduce"
  });
  await page.addInitScript(() => {
    delete window.DecompressionStream;
    delete AbortSignal.timeout;
    delete AbortSignal.any;
  });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.tap(".time-details .primary");
  await frame.waitForSelector("#letterTitle");
  await frame.tap(".actions .primary");
  await frame.tap("#viewAll");
  await frame.waitForSelector("#photoGrid button img");
  assert(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test("mobile album recovers from a failed photo and supports selection and wraparound", protectedTest, async t => {
  const page = await newPage(t, {
    viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: "reduce"
  });
  await page.route("**/media/0.bin?*", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.tap(".time-details .primary");
  await frame.waitForSelector("#letterTitle");
  assert(await frame.isHidden("#typedMessage"));
  await frame.tap(".actions .primary");
  await frame.waitForSelector("#preview .retry-photo");
  await frame.tap("#preview");
  await frame.waitForFunction(() => document.querySelector("#galleryImage").naturalWidth > 0);
  assert(await frame.isHidden("#lightbox"));
  assert.equal(await frame.getAttribute("#slideshow", "aria-label"), "Play slideshow");
  await frame.tap("#viewAll");
  await frame.waitForSelector("#photoGrid button");
  const total = await frame.locator("#photoGrid button").count();
  assert(total > 1);
  await frame.tap("#photoGrid button:last-child");
  await frame.tap("#preview");
  await frame.waitForSelector("#lightbox[open]");
  await frame.tap("#fullNext");
  assert.equal(await frame.textContent("#photoCount"), "01 / " + total);
  await page.keyboard.press("ArrowLeft");
  assert.equal(await frame.textContent("#photoCount"), String(total).padStart(2, "0") + " / " + total);
  await page.keyboard.press("Escape");
  await frame.waitForSelector("#lightbox", { state: "hidden" });
  assert(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test("double taps like one photo once, with full-screen retry", protectedTest, async t => {
  const page = await newPage(t, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const requests = [];
  await page.route("https://formsubmit.co/**", route => {
    const req = route.request();
    if (req.method() === "POST") requests.push(req.postDataJSON());
    return route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" },
      json: { success: requests.length !== 2 }
    });
  });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.tap('nav a[href="#memories"]');
  await frame.waitForSelector("#galleryImage[src]:not(.loading)");
  await frame.tap("#slideshow");
  const tapTwice = async selector => {
    const box = await frame.locator(selector).boundingBox();
    for (let i = 0; i < 2; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await tapTwice("#preview");
  await frame.waitForSelector("#gallery .like-photo:has-text('Like sent')");
  assert(await frame.isHidden("#lightbox"));
  await tapTwice("#preview");
  await frame.tap("#preview");
  await frame.waitForSelector("#lightbox[open]");
  assert.equal(requests.length, 1);
  assert.deepEqual(Object.keys(requests[0]).sort(), ["_subject", "message"]);
  assert.match(requests[0].message, /photo 1 /);
  await frame.tap("#fullNext");
  await frame.waitForSelector("#lightboxImg[src]:not(.loading)");
  await tapTwice("#lightboxImg");
  await frame.waitForSelector("#lightbox .like-photo:has-text('retry')");
  await frame.tap("#lightbox .like-photo");
  await frame.waitForSelector("#lightbox .like-photo:has-text('Like sent')");
  assert.equal(requests.length, 3);
  assert.match(requests[2].message, /photo 2 /);
});

test("album advances after three seconds and clears transition layers", protectedTest, async t => {
  const page = await newPage(t, { reducedMotion: "no-preference" });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.click('nav a[href="#memories"]');
  await frame.waitForFunction(() => document.querySelector("#galleryImage").naturalWidth > 0);
  const start = await frame.evaluate(() => performance.now());
  await frame.waitForFunction(() => document.querySelector("#photoCount").textContent.startsWith("02"));
  const elapsed = await frame.evaluate(() => performance.now()) - start;
  assert(elapsed > 2600 && elapsed < 4000, "Slide changed after " + elapsed + " ms");
  await frame.waitForSelector("#preview .previous-print");
  await frame.waitForSelector(".album-heart");
  await frame.click("#slideshow");
  await frame.waitForSelector(".previous-print, .album-heart", { state: "detached" });
  await frame.click("#galleryPrev");
  await frame.waitForSelector("#preview .previous-print");
  assert.match(await frame.textContent("#photoCount"), /^01/);
});

test("every thumbnail and full photo can be decoded", protectedTest, async t => {
  const page = await newPage(t, { reducedMotion: "reduce" });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.click('nav a[href="#memories"]');
  await frame.click("#viewAll");
  await frame.waitForSelector("#photoGrid button");
  const count = await frame.locator("#photoGrid img").evaluateAll(async images => {
    for (const image of images) {
      image.loading = "eager";
      await image.decode();
    }
    return images.length;
  });
  await frame.click("#allPhotos .dismiss");
  await frame.click("#preview");
  for (let i = 0; i < count; i++) {
    await frame.waitForFunction(() => {
      const image = document.querySelector("#lightboxImg");
      return image.naturalWidth && !image.matches(".loading, .failed");
    });
    assert.equal(await frame.textContent("#photoCount"), String(i + 1).padStart(2, "0") + " / " + count);
    await page.keyboard.press("ArrowRight");
  }
});

test("phone music menu switches tracks and retains volume", protectedTest, async t => {
  const page = await newPage(t, { viewport: { width: 320, height: 700 } });
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  await frame.click("#musicOptions");
  const panel = await frame.locator("#musicPanel").boundingBox();
  assert(panel.x >= 0 && panel.x + panel.width <= 320);
  const audio = frame.locator("#bgAudio");
  await frame.click("#volumeUp");
  assert.equal(await audio.evaluate(a => a.volume), 0.6);
  await frame.click("#volumeDown");
  await frame.press("#volume", "End");
  await frame.click("#volumeUp");
  assert.equal(await audio.evaluate(a => a.volume), 1);
  await frame.press("#volume", "Home");
  await frame.click("#volumeDown");
  assert.equal(await audio.evaluate(a => a.volume), 0);
  await frame.click("#volumeUp");
  assert.match(await frame.innerText("#trackArtist"), /Mehul Mahesh/);
  await frame.click("#playerToggle");
  await frame.waitForSelector("#musicPanel.playing");
  await frame.click("#playerToggle");
  assert(await audio.evaluate(a => a.paused));
  await frame.press("#songSeek", "ArrowRight");
  assert(await audio.evaluate(a => a.currentTime >= 1));
  await frame.click("#previousSong");
  await frame.waitForSelector("#musicPanel.playing");
  assert.equal(await frame.locator("#songChoice").evaluate(s => s.selectedIndex), 2);
  await frame.click("#nextSong");
  await frame.waitForSelector("#musicPanel.playing");
  assert.match(await audio.evaluate(a => a.dataset.track), /Zulfein - Mehul Mahesh/);
  await frame.selectOption("#songChoice", { index: 1 });
  for (const index of [1, 2, 0]) {
    await frame.waitForFunction(i => {
      const song = document.querySelector("#bgAudio");
      return song.dataset.track === document.querySelector("#songChoice").options[i].value
        && !song.paused && song.currentTime > 0;
    }, index);
    assert.equal(await audio.evaluate(a => a.volume), 0.1);
    if (index !== 0) await audio.evaluate(a => { a.currentTime = a.duration - 0.2; });
  }
  await frame.press("#songChoice", "Escape");
  assert(await frame.isHidden("#musicPanel"));
});

test("film retry plays on one click and the first music request switches playback", protectedTest, async t => {
  const page = await newPage(t);
  await page.goto(base);
  await enterPassword(page);
  const frame = await letterFrame(page);
  const filmId = await frame.locator("#film").evaluate(film => window.sealedMedia[film.dataset.src]);
  await page.route("**/media/" + filmId + ".bin?*", route => route.fulfill({ status: 503 }), { times: 1 });
  await frame.click('nav a[href="#film"]');
  await frame.click("#playFilm.retry");
  await frame.waitForFunction(() => document.querySelector("#film").currentTime > 0);
  await frame.click("#musicToggleBtn");
  await frame.waitForFunction(() => document.querySelector("#bgAudio").currentTime > 0);
  assert(await frame.locator("#film").evaluate(film => film.paused));
  await frame.locator("#film").evaluate(film => film.play());
  await frame.waitForFunction(() => document.querySelector("#bgAudio").paused);
  await frame.click("#loveBtn");
  await frame.waitForSelector("#lastNote[open]");
  await frame.waitForFunction(() => !document.querySelector("#bgAudio").paused);
  await frame.click("#lastNote .back");
  await frame.waitForSelector("#coverTitle");
});
