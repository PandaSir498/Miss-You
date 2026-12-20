# A letter for you

Open the [letter](https://pandasir498.github.io/Miss-You/) over HTTPS in a current browser. The password is shared separately. The browser unlocks the keepsake locally and asks for the password again on reload.

## Local preview

With Node.js 22 or newer, run `node preview.mjs` in this folder, then open [the local preview](http://127.0.0.1:4173/). Press Ctrl+C to stop it. The preview serves only the public site assets. Opening `index.html` directly from disk prevents the browser from fetching the encrypted files.

## Updating the letter

Keep the editable source files, original media, archives and password outside the public build. Run these commands from the project folder, substituting the paths to your private source and password file.

```sh
npm ci
node seal.mjs ../private/keepsake.html ../password.txt
```

For the editable version, keep `script.js`, `style.css`, `fonts/`, `images/` and `audio/` beside `keepsake.html`. The builder uses Sharp to prepare the images. A standalone HTML file with all assets already embedded can also be used as input.

Publish `letter.bin`, `letter.json`, the generated `media/*.bin` files and `images/cosmos.webp` together. The unlock screen uses Web Crypto and a sandboxed frame. It downloads the encrypted album, music and film on demand.

Only deploy the files tracked in the public branch. Previous versions of this repository contained unencrypted media, which remains in their commit history.

## Browser tests

Run `npm ci` once, then `npm test`. Tests use installed Edge on Windows and Chrome elsewhere. Set `BROWSER_CHANNEL` to `msedge` or `chrome` to override the default. Set `LETTER_PASSWORD_FILE` to the path of your password file to include the encrypted album and playback tests. The tests start their own loopback server.

## Design assets

The local fonts are Cormorant Garamond, DM Sans and La Belle Aurore. Their licenses are in `fonts/`.

<details>
<summary>Pressed flowers · images/cosmos.png · built-in image generation prompt</summary>

Photorealistic natural botanical cutout for a romantic vintage paper scrapbook. Make a single delicate, airy pressed wildflower sprig of three deep dusty red and rosy pink cosmos flowers and two tiny closed buds on very long curved, very thin olive green stems, with sparse feathery olive leaves. The largest wine red flower is open facing the viewer showing a tiny ochre middle. One medium faded dusty rose blossom is angled slightly in profile. Authentic dried and pressed real flowers with imperfect crinkly translucent papery petals and tiny veins, elegantly asymmetrical and wispy. Top-down macro flat-lay photograph of the actual pressed specimen, sharp, warm natural light. Vertical portrait composition, blooms in upper half at staggered heights, stems running down gathering together loosely at bottom, untied. Whole plant fully visible with a small margin on all sides. Isolated object on truly transparent alpha background with clean edges. No paper, no backing, no outline, no tape, no extra objects, no drop shadow, no labels, no typography.

</details>
