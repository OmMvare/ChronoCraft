/**
 * ChronoCraft – Main JavaScript
 * Architecture: Lenis → GSAP ScrollTrigger → Canvas Frame Sequence
 * ─────────────────────────────────────────────────────────────────
 * Frame files: /frames/ezgif-frame-001.jpg … /frames/ezgif-frame-240.jpg
 */

'use strict';

/* ═══════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════ */
const TOTAL_FRAMES   = 240;
const FRAME_FOLDER   = './frames/';
const FRAME_PREFIX   = 'ezgif-frame-';
const FRAME_EXT      = '.jpg';
const INITIAL_LOAD   = 50;   // Frames to load before showing site
const BUFFER_RANGE   = 10;   // Frames ahead/behind to keep warm

/* ═══════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════ */
const state = {
  frames:       new Array(TOTAL_FRAMES).fill(null), // Image objects
  loadedCount:  0,
  currentFrame: 0,
  renderedFrame: -1,
  canvasReady:  false,
  framesFound:  false,  // At least one frame loaded successfully
};

/* ═══════════════════════════════════════════════════════════
   UTILS
   ═══════════════════════════════════════════════════════════ */

/** Build a frame path from a 1-based index */
function framePath(index) {
  return `${FRAME_FOLDER}${FRAME_PREFIX}${String(index).padStart(3, '0')}${FRAME_EXT}`;
}

/** Clamp a value between min and max */
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/* ═══════════════════════════════════════════════════════════
   CANVAS SETUP
   ═══════════════════════════════════════════════════════════ */
const canvas  = document.getElementById('clockCanvas');
const ctx     = canvas.getContext('2d');
const fallback = document.getElementById('canvasFallback');

function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  // Re-render current frame after resize
  if (state.frames[state.currentFrame]) {
    renderFrame(state.currentFrame);
  }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/* ═══════════════════════════════════════════════════════════
   FRAME RENDERING
   ═══════════════════════════════════════════════════════════ */

/**
 * Draw a single frame to the canvas, cover-fitting it.
 */
function renderFrame(index) {
  const img = state.frames[index];
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const cw = canvas.width;
  const ch = canvas.height;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  // Cover-fit: scale to fill entire canvas while maintaining aspect ratio
  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);

  state.renderedFrame = index;
  state.canvasReady   = true;
  state.framesFound   = true;
}

/* ═══════════════════════════════════════════════════════════
   FRAME LOADING
   ═══════════════════════════════════════════════════════════ */

/**
 * Load a single frame by 1-based index.
 * Returns a Promise that resolves with the Image or null on error.
 */
function loadFrame(index) {
  return new Promise((resolve) => {
    // Already loaded
    if (state.frames[index - 1]) {
      resolve(state.frames[index - 1]);
      return;
    }

    const img = new Image();
    img.src = framePath(index);

    img.onload = () => {
      state.frames[index - 1] = img;
      state.loadedCount++;
      resolve(img);
    };

    img.onerror = () => {
      // Frame missing – leave null
      resolve(null);
    };
  });
}

/**
 * Preload a batch of frames (async, non-blocking).
 * @param {number} start – 1-based start
 * @param {number} end   – 1-based end (inclusive)
 */
async function preloadRange(start, end) {
  const s = clamp(start, 1, TOTAL_FRAMES);
  const e = clamp(end,   1, TOTAL_FRAMES);
  const promises = [];
  for (let i = s; i <= e; i++) {
    if (!state.frames[i - 1]) {
      promises.push(loadFrame(i));
    }
  }
  await Promise.all(promises);
}

/* ═══════════════════════════════════════════════════════════
   LOADER UI
   ═══════════════════════════════════════════════════════════ */
const loader    = document.getElementById('loader');
const loaderBar = document.getElementById('loaderBar');
const loaderPct = document.getElementById('loaderPct');

function updateLoader(loaded, total) {
  const pct = Math.round((loaded / total) * 100);
  loaderBar.style.width = pct + '%';
  loaderPct.textContent  = pct + '%';
}

function hideLoader() {
  loader.classList.add('hidden');
}

/* ═══════════════════════════════════════════════════════════
   LIVE CLOCK FALLBACK (shown when frames are unavailable)
   ═══════════════════════════════════════════════════════════ */
const fallbackTime = document.getElementById('fallbackTime');

function updateFallbackClock() {
  const now = new Date();
  const hh  = String(now.getHours()).padStart(2, '0');
  const mm  = String(now.getMinutes()).padStart(2, '0');
  const ss  = String(now.getSeconds()).padStart(2, '0');
  if (fallbackTime) fallbackTime.textContent = `${hh}:${mm}:${ss}`;
}

setInterval(updateFallbackClock, 1000);
updateFallbackClock();

/* ═══════════════════════════════════════════════════════════
   MAIN INITIALIZATION
   ═══════════════════════════════════════════════════════════ */
async function init() {
  // ── Step 1: Load initial batch of frames ──────────────────
  const initialPromises = [];
  for (let i = 1; i <= INITIAL_LOAD; i++) {
    initialPromises.push(loadFrame(i));
  }

  // Track progress for loader
  let loaded = 0;
  for (const p of initialPromises) {
    p.then(() => {
      loaded++;
      updateLoader(loaded, INITIAL_LOAD);
    });
  }

  await Promise.all(initialPromises);

  // ── Step 2: Determine if frames exist ─────────────────────
  const hasFrames = state.frames.some(f => f !== null);

  if (hasFrames) {
    // Render frame 1 immediately
    renderFrame(0);
    canvas.style.display = 'block';
    fallback.classList.remove('visible');
  } else {
    // No frames found → show live clock fallback
    canvas.style.display = 'none';
    fallback.classList.add('visible');
    console.warn(
      '[ChronoCraft] No frames found in /frames/. ' +
      'Add ezgif-frame-001.jpg … ezgif-frame-240.jpg to the frames/ folder.'
    );
  }

  // ── Step 3: Hide loader ───────────────────────────────────
  hideLoader();

  // ── Step 4: Background load remaining frames ──────────────
  if (hasFrames) {
    preloadRange(INITIAL_LOAD + 1, TOTAL_FRAMES);
  }

  // ── Step 5: Boot scroll engine & animations ───────────────
  bootLenis();
  bootScrollAnimations(hasFrames);
  bootNavScrolled();
  bootTextAnimations();
}

/* ═══════════════════════════════════════════════════════════
   LENIS SMOOTH SCROLL
   ═══════════════════════════════════════════════════════════ */
let lenis;

function bootLenis() {
  lenis = new Lenis({
    duration:        1.4,
    easing:          (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation:     'vertical',
    gestureOrientation: 'vertical',
    smoothWheel:     true,
    wheelMultiplier: 1,
    touchMultiplier: 2,
  });

  // Connect Lenis to GSAP ticker
  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);
}

/* ═══════════════════════════════════════════════════════════
   SCROLL-DRIVEN FRAME SEQUENCING
   ═══════════════════════════════════════════════════════════ */
const frameCounter = document.getElementById('frameCounter');
const framNumEl    = document.getElementById('framNum');
const progressBar  = document.getElementById('progressBar');

function bootScrollAnimations(hasFrames) {
  gsap.registerPlugin(ScrollTrigger);

  // The scroll-container drives all of our scroll progress
  ScrollTrigger.create({
    trigger:   '#scroll-container',
    start:     'top top',
    end:       'bottom bottom',
    scrub:     true,
    onUpdate:  (self) => {
      const progress = self.progress; // 0 → 1

      // Update scroll progress bar
      progressBar.style.width = (progress * 100) + '%';

      if (!hasFrames) return;

      // Map progress → frame index (0-based)
      const rawIndex = Math.floor(progress * (TOTAL_FRAMES - 1));
      const frameIdx = clamp(rawIndex, 0, TOTAL_FRAMES - 1);

      if (frameIdx !== state.currentFrame) {
        state.currentFrame = frameIdx;

        // Render the frame (if loaded)
        renderFrame(frameIdx);

        // Lazy-load buffer around current frame
        const bufStart = frameIdx + 1;   // 1-based start
        const bufEnd   = frameIdx + 1 + BUFFER_RANGE;
        preloadRange(bufStart, bufEnd);

        // Dev counter
        if (framNumEl) framNumEl.textContent = frameIdx + 1;
      }
    }
  });
}

/* ═══════════════════════════════════════════════════════════
   NAVBAR SCROLL CLASS
   ═══════════════════════════════════════════════════════════ */
function bootNavScrolled() {
  const navbar = document.getElementById('navbar');

  ScrollTrigger.create({
    trigger: '#scroll-container',
    start:   'top-=80 top',
    onEnter:       () => navbar.classList.add('scrolled'),
    onLeaveBack:   () => navbar.classList.remove('scrolled'),
  });
}

/* ═══════════════════════════════════════════════════════════
   TEXT REVEAL ANIMATIONS
   ═══════════════════════════════════════════════════════════ */
function bootTextAnimations() {
  // ── General fade-up for all [data-animate] in scroll-sections ──
  document.querySelectorAll('.scroll-section [data-animate]').forEach((el) => {
    const delay    = parseFloat(el.dataset.delay || 0);
    const animate  = el.dataset.animate;

    // Skip directional ones – handled separately below
    if (animate === 'fade-left' || animate === 'fade-right') return;
    // Also skip tagline – handled below
    if (animate === 'tagline') return;

    gsap.fromTo(el,
      { opacity: 0, y: 40 },
      {
        opacity:  1,
        y:        0,
        duration: 0.85,
        delay,
        ease:     'power2.out',
        scrollTrigger: {
          trigger:  el.closest('.scroll-section'),
          start:    'top 72%',
          toggleActions: 'play none none reverse',
        }
      }
    );
  });

  // ── Right-sliding text (transition section) ──────────────────
  document.querySelectorAll('.right-content [data-animate="fade-left"]').forEach((el) => {
    const delay = parseFloat(el.dataset.delay || 0);
    gsap.fromTo(el,
      { opacity: 0, x: 70 },
      {
        opacity:  1,
        x:        0,
        duration: 0.85,
        delay,
        ease:     'power2.out',
        scrollTrigger: {
          trigger: el.closest('.scroll-section'),
          start:   'top 72%',
          toggleActions: 'play none none reverse',
        }
      }
    );
  });

  // ── Left-sliding text (mechanism section) ─────────────────────
  document.querySelectorAll('.left-content [data-animate="fade-right"]').forEach((el) => {
    const delay = parseFloat(el.dataset.delay || 0);
    gsap.fromTo(el,
      { opacity: 0, x: -70 },
      {
        opacity:  1,
        x:        0,
        duration: 0.85,
        delay,
        ease:     'power2.out',
        scrollTrigger: {
          trigger: el.closest('.scroll-section'),
          start:   'top 72%',
          toggleActions: 'play none none reverse',
        }
      }
    );
  });

  // ── Tagline overlays – cinematic outline stroke reveal ────────
  document.querySelectorAll('.tagline-overlay').forEach((overlay) => {
    const txt = overlay.querySelector('.tagline-text');

    gsap.fromTo(txt,
      { opacity: 0, y: 40 },
      {
        opacity:  1,
        y:        0,
        duration: 1.1,
        ease:     'power3.out',
        scrollTrigger: {
          trigger:       overlay,
          start:         'top 80%',
          end:           'top 30%',
          toggleActions: 'play none none reverse',
          onEnter:  () => txt.classList.add('active'),
          onLeave:  () => txt.classList.remove('active'),
          onEnterBack:  () => txt.classList.add('active'),
          onLeaveBack:  () => txt.classList.remove('active'),
        }
      }
    );
  });

  // ── Value list: stagger each item in ─────────────────────────
  const valueList = document.querySelector('.value-list');
  if (valueList) {
    const items = valueList.querySelectorAll('.value-item');

    // Animate the list wrapper reveal
    gsap.fromTo(valueList,
      { opacity: 0, y: 32 },
      {
        opacity:  1,
        y:        0,
        duration: 0.6,
        ease:     'power2.out',
        scrollTrigger: {
          trigger: '#value-section',
          start:   'top 72%',
          toggleActions: 'play none none reverse',
        }
      }
    );

    // Stagger each card
    gsap.fromTo(items,
      { opacity: 0, y: 28, scale: 0.97 },
      {
        opacity:  1,
        y:        0,
        scale:    1,
        duration: 0.6,
        stagger:  0.12,
        ease:     'power2.out',
        delay:    0.15,
        scrollTrigger: {
          trigger: '#value-section',
          start:   'top 70%',
          toggleActions: 'play none none reverse',
        }
      }
    );
  }
}

/* ═══════════════════════════════════════════════════════════
   FOOTER REVEAL
   ═══════════════════════════════════════════════════════════ */
function bootFooterReveal() {
  gsap.fromTo('#site-footer',
    { opacity: 0, y: 40 },
    {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '#site-footer',
        start:   'top 90%',
        toggleActions: 'play none none reverse',
      }
    }
  );
}

/* ═══════════════════════════════════════════════════════════
   BOOT
   ═══════════════════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  bootFooterReveal();
  init();
});
