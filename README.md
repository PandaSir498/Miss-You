# Miss You ❤️ — Setup Guide

Everything now lives in one `index.html` — open it in a browser and it runs.
No more separate page1/page2/page3 files needed.

## How the flow works
- **Step 1 (opening):** hero + the live "we've been apart for" counter, with
  a **Next** button that takes you to the message.
- **Step 2:** the love message, with a **"So you want to see some magic?
  Click here"** button that takes you to the photos.
- **Step 3:** the 10-photo gallery + the "Click If You Miss Me" button +
  footer, with a small **Back to Time** button to return to step 1.
- A small **music button floats in the top-right corner at all times**,
  on every step — tap it to play/pause the background song.

## Three things to personalize

### 1. Set the date you've been apart since
Open `script.js`, near the top (`startDate`). Change it to your own
date/time, e.g.:
```js
const startDate = new Date("2025-05-10T18:00:00");
```

### 2. Add your photos
Drop exactly 10 images into the `images/` folder, named:
```
photo1.jpg, photo2.jpg, ... photo10.jpg
```
Until you add them, the gallery shows soft colored placeholders instead of
broken images.

### 3. Add your music
Drop an MP3 into `audio/music.mp3`. The floating top-right button already
works — it just won't produce sound until a real file is there.

---

No build step, no dependencies. Just open `index.html`. Colors, copy, and
timing can all be tweaked directly in `style.css` and `script.js`.
