/* =========================================================
   MISS YOU ❤️ — script.js
   Pure vanilla JS. Organized by feature. Every section is
   commented so you can customize it easily.
   ========================================================= */

/* ---------------------------------------------------------
   1) SET YOUR START DATE HERE
   This is the only line you *need* to change.
   --------------------------------------------------------- */
// Show exactly: 3 years, 4 months, 2 days apart (at the moment this page is opened)
const startDate = (() => {
  const now = new Date();
  const d = new Date(now);
  d.setFullYear(d.getFullYear() - 3);
  d.setMonth(d.getMonth() - 4);
  d.setDate(d.getDate() - 2);
  return d;
})();

/* ---------------------------------------------------------
   2) LOADER — fade out once the page is ready
   --------------------------------------------------------- */
window.addEventListener("load", () => {
  const loader = document.getElementById("loader");
  const main = document.getElementById("mainContent");
  setTimeout(() => {
    loader.classList.add("loaded");
    main.classList.add("shown");
  }, 900); // small delay so the loader animation is actually seen
});

/* ---------------------------------------------------------
   3) BACKGROUND STARS (lightweight, generated once)
   --------------------------------------------------------- */
(function generateStars() {
  const field = document.getElementById("bgStars");
  const count = window.innerWidth < 640 ? 40 : 80;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 60 + "%"; // keep stars mostly in upper sky
    s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
    s.style.animationDuration = (2 + Math.random() * 3).toFixed(2) + "s";
    frag.appendChild(s);
  }
  field.appendChild(frag);
})();

/* ---------------------------------------------------------
   4) FLOATING HEARTS — continuously spawned, capped for perf
   --------------------------------------------------------- */
(function floatingHearts() {
  const field = document.getElementById("heartsField");
  const MAX_HEARTS = 22;
  let active = 0;

  function spawnHeart() {
    if (active >= MAX_HEARTS) return;
    active++;
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = "❤";
    const size = 10 + Math.random() * 22;
    const duration = 9 + Math.random() * 8;
    const drift = (Math.random() * 140 - 70).toFixed(0) + "px";

    heart.style.left = Math.random() * 100 + "%";
    heart.style.fontSize = size + "px";
    heart.style.opacity = (0.35 + Math.random() * 0.4).toFixed(2);
    heart.style.setProperty("--drift", drift);
    heart.style.animationDuration = duration + "s";

    field.appendChild(heart);
    setTimeout(() => {
      heart.remove();
      active--;
    }, duration * 1000);
  }

  // stagger initial hearts, then keep a steady trickle
  for (let i = 0; i < 8; i++) setTimeout(spawnHeart, i * 700);
  setInterval(spawnHeart, 1200);
})();

/* ---------------------------------------------------------
   5) SPARKLE PARTICLES — canvas, capped particle count
   --------------------------------------------------------- */
(function sparkles() {
  const canvas = document.getElementById("sparkleCanvas");
  const ctx = canvas.getContext("2d");
  let w, h, particles;
  const COUNT = window.innerWidth < 640 ? 35 : 70;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  function makeParticle() {
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      speed: Math.random() * 0.3 + 0.05,
      twinkle: Math.random() * Math.PI * 2,
    };
  }
  particles = Array.from({ length: COUNT }, makeParticle);

  let last = 0;
  function loop(ts) {
    if (ts - last > 33) { // ~30fps is plenty for sparkles, keeps things light
      last = ts;
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.twinkle += 0.05;
        p.y -= p.speed;
        if (p.y < 0) p.y = h;
        const alpha = (Math.sin(p.twinkle) + 1) / 2 * 0.8 + 0.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();
      });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

/* ---------------------------------------------------------
   6) CURSOR HEART + CLICK BURST
   --------------------------------------------------------- */
(function cursorEffects() {
  const cursor = document.getElementById("cursorHeart");
  if (!cursor || window.matchMedia("(hover: none)").matches) return;

  window.addEventListener("mousemove", (e) => {
    cursor.style.left = e.clientX + "px";
    cursor.style.top = e.clientY + "px";
  });

  document.addEventListener("click", (e) => {
    burstHearts(e.clientX, e.clientY, 8);
  });
})();

function burstHearts(x, y, count = 10) {
  for (let i = 0; i < count; i++) {
    const h = document.createElement("span");
    h.className = "burst-heart";
    h.textContent = "❤";
    const angle = Math.random() * Math.PI * 2;
    const distance = 40 + Math.random() * 70;
    h.style.setProperty("--bx", Math.cos(angle) * distance + "px");
    h.style.setProperty("--by", Math.sin(angle) * distance + "px");
    h.style.left = x + "px";
    h.style.top = y + "px";
    h.style.fontSize = 10 + Math.random() * 14 + "px";
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 950);
  }
}

/* ---------------------------------------------------------
   7) FLOATING LOVE QUOTES
   --------------------------------------------------------- */
(function floatingQuotes() {
  const layer = document.getElementById("quoteLayer");
  const quotes = [
    "I miss your smile ❤️",
    "You are always in my heart.",
    "Distance means so little when someone means everything.",
    "Forever yours.",
    "Every text from you feels like sunshine.",
    "Counting minutes until I see you again.",
  ];

  function showQuote() {
    const q = document.createElement("p");
    q.className = "floating-quote";
    q.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    q.style.left = 8 + Math.random() * 70 + "%";
    q.style.top = 10 + Math.random() * 75 + "%";
    layer.appendChild(q);
    setTimeout(() => q.remove(), 6200);
  }

  setTimeout(showQuote, 2500);
  setInterval(showQuote, 7000);
})();

/* ---------------------------------------------------------
   8) SCROLL REVEAL for .reveal-scroll elements
   --------------------------------------------------------- */
(function scrollReveal() {
  const els = document.querySelectorAll(".reveal-scroll");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  );
  els.forEach((el) => io.observe(el));
})();

/* ---------------------------------------------------------
   9) LIVE MISS YOU COUNTER
   --------------------------------------------------------- */
(function missYouCounter() {
  const els = {
    years: document.getElementById("cYears"),
    months: document.getElementById("cMonths"),
    days: document.getElementById("cDays"),
    hours: document.getElementById("cHours"),
    minutes: document.getElementById("cMinutes"),
    seconds: document.getElementById("cSeconds"),
  };

  function pad(n) { return String(n).padStart(2, "0"); }

  function diffBreakdown(from, to) {
    // Calendar-aware breakdown (years/months) + remainder in days/h/m/s
    let years = to.getFullYear() - from.getFullYear();
    let months = to.getMonth() - from.getMonth();
    let days = to.getDate() - from.getDate();
    let hours = to.getHours() - from.getHours();
    let minutes = to.getMinutes() - from.getMinutes();
    let seconds = to.getSeconds() - from.getSeconds();

    if (seconds < 0) { seconds += 60; minutes--; }
    if (minutes < 0) { minutes += 60; hours--; }
    if (hours < 0) { hours += 24; days--; }
    if (days < 0) {
      const prevMonth = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
      days += prevMonth;
      months--;
    }
    if (months < 0) { months += 12; years--; }

    return { years, months, days, hours, minutes, seconds };
  }

  let prev = null;
  function tick() {
    const now = new Date();
    if (now < startDate) return; // guard against a future start date

    const d = diffBreakdown(startDate, now);
    const values = { years: d.years, months: d.months, days: d.days, hours: d.hours, minutes: d.minutes, seconds: d.seconds };

    Object.keys(values).forEach((key) => {
      const el = els[key];
      const newVal = pad(values[key]);
      if (el.textContent !== newVal) {
        el.textContent = newVal;
        el.classList.remove("tick");
        void el.offsetWidth; // restart animation
        el.classList.add("tick");
      }
    });
    prev = values;
  }

  tick();
  setInterval(tick, 1000);
})();

/* ---------------------------------------------------------
   10) BACKGROUND MUSIC — single floating toggle button (top right)
   --------------------------------------------------------- */
(function musicPlayer() {
  const audio = document.getElementById("bgAudio");
  const toggleBtn = document.getElementById("musicToggleBtn");
  const iconPlay = document.getElementById("musicIconPlay");
  const iconPause = document.getElementById("musicIconPause");
  if (!audio || !toggleBtn) return;

  audio.volume = 0.5;

  toggleBtn.addEventListener("click", () => {
    if (audio.paused) {
      audio.play().catch(() => {
        // No audio file present yet — silently ignore so the UI still works.
        console.info("Add your track at audio/music.mp3 to enable playback.");
      });
      iconPlay.hidden = true;
      iconPause.hidden = false;
      toggleBtn.classList.add("playing");
      toggleBtn.setAttribute("aria-label", "Pause music");
      toggleBtn.setAttribute("aria-pressed", "true");
      toggleBtn.title = "Pause our song";
    } else {
      audio.pause();
      iconPlay.hidden = false;
      iconPause.hidden = true;
      toggleBtn.classList.remove("playing");
      toggleBtn.setAttribute("aria-label", "Play music");
      toggleBtn.setAttribute("aria-pressed", "false");
      toggleBtn.title = "Play our song";
    }
  });
})();

/* ---------------------------------------------------------
   11) LOVE MESSAGE — typing animation
   --------------------------------------------------------- */
(function typeMessage() {
  const target = document.getElementById("typedMessage");
  const cursor = document.getElementById("typeCursor");
  if (!target || !cursor) return;
  const message =
    "My love,\nEvery passing second reminds me of how much I miss you.\nDistance may separate us, but nothing can separate our hearts.\nI'll always wait for you.\nI love you forever.";

  const el = document.querySelector(".message-section");
  let started = false;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !started) {
        started = true;
        typeOut();
        io.disconnect();
      }
    });
  }, { threshold: 0.4 });
  io.observe(el);

  function typeOut() {
    let i = 0;
    const speed = 28;
    function step() {
      if (i <= message.length) {
        target.textContent = message.slice(0, i);
        i++;
        setTimeout(step, speed);
      } else {
        cursor.classList.add("done");
      }
    }
    step();
  }
})();

/* ---------------------------------------------------------
   12) PHOTO GALLERY — 10 photos, autoplay, controls, lightbox
   --------------------------------------------------------- */
(function gallery() {
  const track = document.getElementById("galleryTrack");
  const dotsWrap = document.getElementById("galleryDots");
  const prevBtn = document.getElementById("galleryPrev");
  const nextBtn = document.getElementById("galleryNext");
  if (!track || !dotsWrap || !prevBtn || !nextBtn) return;
  const galleryWrap = document.getElementById("gallery");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxClose = document.getElementById("lightboxClose");

  const TOTAL = 10;
  const captions = [
    "the day we met", "your favorite coffee shop", "that road trip",
    "silly faces", "sunset, our spot", "the surprise visit",
    "rainy day in", "your laugh, mid-sentence", "our anniversary",
    "just because",
  ];

  // Build slides — pointing at images "Image 1.png" ... "Image 10.png" (case tolerant)
  for (let i = 1; i <= TOTAL; i++) {
    const slide = document.createElement("div");
    slide.className = "gallery-slide";
    slide.dataset.caption = captions[i - 1] || `photo ${i}`;

    const img = document.createElement("img");
    // Prefer capitalized filenames first. If that fails (e.g., "image 3.png"), fallback to lowercase.
    const cap = `images/Image ${i}.png`;
    const low = `images/image ${i}.png`;
    img.src = cap;
    img.alt = captions[i - 1] || `Photo ${i}`;

    img.addEventListener("error", () => {
      img.src = low;
    }, { once: true });


    img.loading = "lazy";
    img.addEventListener("click", () => openLightbox(img.src, img.alt));
    // graceful fallback if the photo hasn't been added yet
    img.addEventListener("error", () => {
      slide.style.background = `linear-gradient(135deg, hsl(${i * 36},55%,80%), hsl(${i * 36 + 40},55%,70%))`;
      img.style.display = "none";
      const label = document.createElement("div");
      label.textContent = `photo${i}.jpg`;
      label.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:rgba(74,46,82,0.6);font-family:'Playfair Display',serif;font-style:italic;font-size:16px;";
      slide.appendChild(label);
    });

    slide.appendChild(img);
    track.appendChild(slide);

    const dot = document.createElement("button");
    dot.className = "gallery-dot";
    dot.setAttribute("aria-label", `Go to photo ${i}`);
    dot.addEventListener("click", () => goTo(i - 1));
    dotsWrap.appendChild(dot);
  }

  const dots = dotsWrap.querySelectorAll(".gallery-dot");
  let index = 0;
  let autoplayId = null;
  const AUTOPLAY_MS = 4000;

  function render() {
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle("active", i === index));
  }

  function goTo(i) {
    index = (i + TOTAL) % TOTAL;
    render();
  }
  function next() { goTo(index + 1); }
  function prevSlide() { goTo(index - 1); }

  function startAutoplay() {
    stopAutoplay();
    autoplayId = setInterval(next, AUTOPLAY_MS);
  }
  function stopAutoplay() {
    if (autoplayId) clearInterval(autoplayId);
  }

  nextBtn.addEventListener("click", () => { next(); startAutoplay(); });
  prevBtn.addEventListener("click", () => { prevSlide(); startAutoplay(); });

  // Mobile-friendly pause/resume (hover doesn't exist on touch devices)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    galleryWrap.addEventListener("mouseenter", stopAutoplay);
    galleryWrap.addEventListener("mouseleave", startAutoplay);
  } else {
    // On mobile, keep autoplay running but pause while the lightbox is open
    // (lightbox logic below already stops/starts autoplay)
  }


  // Touch support:
  // - Horizontal swipe switches slides
  // - Vertical drag pans (allows scrolling inside the image area on mobile)
  let touchX = null;
  let touchY = null;

  track.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    touchX = t.clientX;
    touchY = t.clientY;
    stopAutoplay();
  }, { passive: true });

  track.addEventListener("touchend", (e) => {
    if (touchX === null || touchY === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX;
    const dy = t.clientY - touchY;

    // Only treat as a slide change if horizontal intent is stronger
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx > 0) prevSlide();
      else next();
    }

    touchX = null;
    touchY = null;
    startAutoplay();
  }, { passive: true });


  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    stopAutoplay();
  }
  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    startAutoplay();
  }
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

  render();
  startAutoplay();
})();

/* ---------------------------------------------------------
   13) LOVE BUTTON — heart explosion + soft chime + message
   --------------------------------------------------------- */
(function loveButton() {
  const btn = document.getElementById("loveBtn");
  const response = document.getElementById("loveResponse");

  function playChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [880, 1108.73, 1318.51]; // A5, C#6, E6 — a soft major chime
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.12;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.15, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1);
      });
    } catch (e) {
      // Web Audio unsupported — fail silently, the visual still works.
    }
  }

  btn.addEventListener("click", () => {
    const rect = btn.getBoundingClientRect();
    burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);
    playChime();

    btn.classList.remove("pressed");
    void btn.offsetWidth;
    btn.classList.add("pressed");

    response.textContent = "I Love You More Than Yesterday ❤️";
    response.classList.add("show");
  });
})();
