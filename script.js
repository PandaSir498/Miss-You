const notes = [
  "Distance means so little when someone means everything.",
  "Every text from you feels like sunshine.",
  "I miss your smile.",
  "You are always in my heart.",
  "Counting the minutes until I see you again.",
  "Forever yours."
];

// Filenames are case sensitive. The last value sets the crop for each preview.
const photos = [
  { file: "Image 1.png", caption: "above the city", position: "50% 46%" },
  { file: "Image 2.png", caption: "that smile", position: "50% 36%" },
  { file: "image 3.png", caption: "flowers for you", position: "50% 42%" },
  { file: "Image 4.png", caption: "a quiet morning", position: "50% 38%" },
  { file: "Image 5.png", caption: "a day out", position: "50% 50%" },
  { file: "Image 6.png", caption: "hiding your smile", position: "50% 50%" },
  { file: "Image 7.png", caption: "a little sunshine", position: "50% 35%" },
  { file: "Image 8.png", caption: "just passing by", position: "50% 55%" },
  { file: "Image 9.png", caption: "under the same sky", position: "50% 80%" },
  { file: "image 10.png", caption: "my favorite person", position: "50% 40%" }
];

const byId = id => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function timerUnits(months, seconds) {
  return [
    Math.floor(months / 12), months % 12, Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60
  ];
}

// Both dates use Nepal's calendar and clock in their UTC fields.
function timeApart(from, now) {
  if (now < from) return [0, 0, 0, 0, 0, 0];

  function anniversary(offset) {
    const date = new Date(from);
    date.setUTCMonth(from.getUTCMonth() + offset + 1, 0);
    date.setUTCDate(Math.min(from.getUTCDate(), date.getUTCDate()));
    return date;
  }

  let months = (now.getUTCFullYear() - from.getUTCFullYear()) * 12 + now.getUTCMonth() - from.getUTCMonth();
  if (anniversary(months) > now) months--;
  const anchor = anniversary(months);
  const seconds = Math.floor((now - anchor) / 1000);
  return timerUnits(months, seconds);
}

function startTimer() {
  const fields = document.querySelectorAll(".counter b");
  const startDate = new Date(byId("apartSince").dateTime + "T00:00:00Z");
  // Nepal is UTC+05:45. Use the same midnight for visitors in every time zone.
  const nepalOffset = (5 * 60 + 45) * 60_000;

  function tick() {
    const now = new Date(Date.now() + nepalOffset);
    const values = timeApart(startDate, now);
    fields.forEach((field, index) => {
      const value = String(values[index]).padStart(2, "0");
      if (field.textContent !== value) field.textContent = value;
    });
  }

  tick();
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick();
  });
  window.addEventListener("pageshow", tick);
}

function setupCover() {
  const photo = byId("flipPhoto");
  let index = 0;

  photo.addEventListener("click", () => {
    const showNote = photo.getAttribute("aria-pressed") === "false";
    if (showNote) {
      byId("photoNote").textContent = notes[index];
      index = (index + 1) % notes.length;
    }
    photo.setAttribute("aria-pressed", String(showNote));
    photo.setAttribute("aria-label", showNote
      ? byId("photoNote").textContent + " Flip back to the photo."
      : "Flip photo to read a note");
    byId("flipHint").textContent = showNote ? "flip back" : "flip me";
  });
}

function setupMusic() {
  const audio = byId("bgAudio");
  const button = byId("musicToggleBtn");
  const error = byId("musicError");
  audio.volume = 0.5;

  function updateButton() {
    const playing = !audio.paused && !audio.error;
    button.classList.toggle("playing", playing);
    byId("musicLabel").textContent = playing ? "Pause music" : "Play music";
  }

  audio.addEventListener("playing", updateButton);
  audio.addEventListener("pause", updateButton);
  audio.addEventListener("error", () => {
    updateButton();
    error.textContent = "Music unavailable";
  });
  button.addEventListener("click", async () => {
    error.textContent = "";
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch (err) {
      if (err.name !== "AbortError") error.textContent = "Music unavailable";
      updateButton();
    }
  });
}

// The complete letter retains its space and remains readable by screen readers.
let letterStarted = false;
function revealLetter() {
  if (letterStarted || reducedMotion.matches) return;
  letterStarted = true;
  const original = byId("letterText");
  const typed = byId("typedMessage");
  const text = original.textContent;
  original.style.opacity = "0";
  typed.hidden = false;
  let i = 0;
  const timer = setInterval(() => {
    typed.textContent = text.slice(0, ++i);
    if (i >= text.length || byId("page-letter").hidden || reducedMotion.matches) {
      clearInterval(timer);
      original.style.opacity = "";
      typed.hidden = true;
    }
  }, 23);
}

function setupAlbum() {
  const page = byId("page-memories");
  const preview = byId("preview");
  const image = byId("galleryImage");
  const lightbox = byId("lightbox");
  const fullImage = byId("lightboxImg");
  const play = byId("slideshow");
  let index = 0;
  let autoplay = !reducedMotion.matches;
  let hovering = false;
  let timer;

  const dots = photos.map(({ caption }, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Photo ${i + 1}, ${caption}`);
    dot.addEventListener("click", () => showPhoto(i));
    byId("galleryDots").append(dot);
    return dot;
  });

  function schedule() {
    clearTimeout(timer);
    play.classList.toggle("paused", !autoplay);
    play.setAttribute("aria-label", autoplay ? "Pause slideshow" : "Play slideshow");
    if (autoplay && !page.hidden && !document.hidden && !hovering && !lightbox.open) {
      timer = setTimeout(() => showPhoto(index + 1), 5000);
    }
  }

  function showPhoto(next) {
    index = (next + photos.length) % photos.length;
    const { file, caption, position } = photos[index];
    image.src = "images/" + file;
    image.alt = caption;
    image.style.objectPosition = position;
    byId("galleryCaption").textContent = caption;
    preview.setAttribute("aria-label", `View full photo ${index + 1} of ${photos.length}, ${caption}`);
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (lightbox.open) {
      fullImage.src = image.src;
      fullImage.alt = image.alt;
    }
    schedule();
  }

  byId("galleryPrev").addEventListener("click", () => showPhoto(index - 1));
  byId("galleryNext").addEventListener("click", () => showPhoto(index + 1));
  play.addEventListener("click", () => {
    autoplay = !autoplay;
    schedule();
  });
  reducedMotion.addEventListener("change", () => {
    autoplay = !reducedMotion.matches;
    schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  preview.addEventListener("pointerenter", event => {
    hovering = event.pointerType === "mouse";
    schedule();
  });
  preview.addEventListener("pointerleave", () => {
    hovering = false;
    schedule();
  });

  preview.addEventListener("click", () => {
    fullImage.src = image.src;
    fullImage.alt = image.alt;
    lightbox.showModal();
    schedule();
  });
  byId("lightboxClose").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", event => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", schedule);
  document.addEventListener("keydown", event => {
    if (page.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "ArrowRight") showPhoto(index + 1);
    if (event.key === "ArrowLeft") showPhoto(index - 1);
  });

  for (const target of [preview, fullImage]) {
    let start;
    target.addEventListener("touchstart", event => {
      clearTimeout(timer);
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    target.addEventListener("touchcancel", schedule);
    target.addEventListener("touchend", event => {
      if (start) {
        const dx = event.changedTouches[0].clientX - start.clientX;
        const dy = event.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (event.cancelable) event.preventDefault();
          showPhoto(index + (dx > 0 ? -1 : 1));
        } else if (target === preview && Math.hypot(dx, dy) < 10 && event.cancelable) {
          // A browser can suppress the next click immediately after a swipe.
          event.preventDefault();
          preview.click();
        }
      }
      start = null;
      schedule();
    }, { passive: false });
  }

  return function updateAlbum() {
    if (page.hidden) {
      lightbox.close();
      hovering = false;
      clearTimeout(timer);
    } else {
      showPhoto(index);
    }
  };
}

function celebrate() {
  byId("loveResponse").textContent = "I love you more than yesterday.";
  if (!reducedMotion.matches) {
    const { left, top, width, height } = byId("loveBtn").getBoundingClientRect();
    for (let i = 0; i < 20; i++) {
      const heart = document.createElement("span");
      heart.className = "burst-heart";
      heart.style.left = left + width / 2 + "px";
      heart.style.top = top + height / 2 + "px";
      document.body.append(heart);
      const angle = i * Math.PI / 10;
      const distance = 65 + Math.random() * 95;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance - 35;
      const burst = heart.animate([
        { transform: "scale(1)", opacity: 1 },
        { transform: `translate(${x}px, ${y}px) rotate(${x}deg) scale(.4)`, opacity: 0 }
      ], { duration: 950, easing: "ease-out" });
      burst.onfinish = () => heart.remove();
    }
  }

  if (!window.AudioContext) return;
  const audio = new AudioContext();
  const notes = [880, 1108.73, 1318.51];
  notes.forEach((frequency, i) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + i * 0.12;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.06, start + .05);
    gain.gain.exponentialRampToValueAtTime(.001, start + .9);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 1);
    if (i === notes.length - 1) oscillator.onended = () => audio.close();
  });
}

startTimer();
setupCover();
setupMusic();
byId("loveBtn").addEventListener("click", celebrate);
const updateAlbum = setupAlbum();

function showPage() {
  const page = byId("page-" + location.hash.slice(1)) || byId("page-time");
  for (const section of document.querySelectorAll(".page")) section.hidden = section !== page;
  for (const link of document.querySelectorAll("nav a")) {
    if (page.id === "page-" + link.hash.slice(1)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (page.id === "page-letter") revealLetter();
  updateAlbum();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => {
  showPage();
  document.querySelector(".page:not([hidden]) [tabindex]").focus({ preventScroll: true });
});
showPage();
