# A letter for you

Open the [letter](https://pandasir498.github.io/Miss-You/) over HTTPS in a current browser. The password is shared separately. The browser unlocks the keepsake locally and asks for the password again on reload.

## Updating the letter

Keep private source files, unencrypted media, archives and passwords outside the public build. To publish a new self-contained HTML file, use Node.js 22 or newer and run the following from the project folder.

```sh
node seal.mjs ../offline.html ../password.txt
```

Commit `letter.bin` and `letter.json` together. The first contains the compressed, encrypted page and the second holds the wrapped content key and public parameters. The unlock screen uses Web Crypto and a sandboxed frame. To preview this build, serve the public files alone on localhost.

Only deploy the files tracked in the public branch. Previous versions of this repository contained unencrypted media, which remains in their commit history.

## Design assets

The local fonts are Cormorant Garamond, DM Sans and La Belle Aurore. Their licenses are in `fonts/`.

<details>
<summary>Pressed flowers · images/cosmos.png · built-in image generation prompt</summary>

Photorealistic natural botanical cutout for a romantic vintage paper scrapbook. Make a single delicate, airy pressed wildflower sprig of three deep dusty red and rosy pink cosmos flowers and two tiny closed buds on very long curved, very thin olive green stems, with sparse feathery olive leaves. The largest wine red flower is open facing the viewer showing a tiny ochre middle. One medium faded dusty rose blossom is angled slightly in profile. Authentic dried and pressed real flowers with imperfect crinkly translucent papery petals and tiny veins, elegantly asymmetrical and wispy. Top-down macro flat-lay photograph of the actual pressed specimen, sharp, warm natural light. Vertical portrait composition, blooms in upper half at staggered heights, stems running down gathering together loosely at bottom, untied. Whole plant fully visible with a small margin on all sides. Isolated object on truly transparent alpha background with clean edges. No paper, no backing, no outline, no tape, no extra objects, no drop shadow, no labels, no typography.

</details>
