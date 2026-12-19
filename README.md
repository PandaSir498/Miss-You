# Miss You

Open `index.html` in a browser. The page runs offline. Keep the `audio`, `fonts` and `images` folders next to the HTML, CSS and JavaScript files.

## Explore the page

- **Time apart** shows the live timer. Tap the portrait or its handwritten hint to turn it over. Flip it again for the next note.
- **Love letter** reveals the message the first time you visit.
- **Memories** shows ten photos. Swipe or use the arrows, dots or keyboard arrow keys. Select a photo to open the full image. Use Escape or the close button to return.
- **Play music** starts the song. It continues when you switch sections until you pause it.

The slideshow runs only while the gallery is visible. The system setting for reduced motion disables automatic playback and shows the complete letter immediately.

## Personalize it

### Timer

The counter starts at midnight on September 4, 2026 in Nepal (UTC+05:45). It uses the device clock to recalculate the elapsed years, months, days, hours, minutes and seconds. It keeps counting across visits and has no end date.

To change the date, edit the `datetime` value and visible date in the `apartSince` time element in `index.html`. The timer uses the same Nepal time zone for everyone.

### Photos and text

- Edit the title, letter, signature and cover caption in `index.html`. The cover portrait uses `images/image 10.png`.
- Edit the short messages in the `notes` list in `script.js`.
- Put replacement photos in `images/` and update the `photos` list in `script.js`. Match capitalization exactly. Each entry has a filename, a handwritten caption and a crop position for the preview. The full photo stays uncropped.
- To change the song, replace `audio/videoplayback.m4a` or update the audio element's `src` in `index.html`.
- Adjust the palette in the `:root` block of `style.css`.

## Design assets

The local fonts are Cormorant Garamond, DM Sans and La Belle Aurore. Their licenses are in `fonts/`.

<details>
<summary>Pressed flowers · images/cosmos.png · built-in image generation prompt</summary>

Photorealistic natural botanical cutout for a romantic vintage paper scrapbook. Make a single delicate, airy pressed wildflower sprig of three deep dusty red and rosy pink cosmos flowers and two tiny closed buds on very long curved, very thin olive green stems, with sparse feathery olive leaves. The largest wine red flower is open facing the viewer showing a tiny ochre middle. One medium faded dusty rose blossom is angled slightly in profile. Authentic dried and pressed real flowers with imperfect crinkly translucent papery petals and tiny veins, elegantly asymmetrical and wispy. Top-down macro flat-lay photograph of the actual pressed specimen, sharp, warm natural light. Vertical portrait composition, blooms in upper half at staggered heights, stems running down gathering together loosely at bottom, untied. Whole plant fully visible with a small margin on all sides. Isolated object on truly transparent alpha background with clean edges. No paper, no backing, no outline, no tape, no extra objects, no drop shadow, no labels, no typography.

</details>
