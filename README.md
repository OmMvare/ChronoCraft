# ChronoCraft – Clock Transformation Experience

A premium, scroll-driven cinematic website that transforms a digital clock into an analog masterpiece using a pre-rendered frame sequence.

---

## 🚀 Quick Start

This is a **zero-build static site**. Just open `index.html` in any modern browser or serve it with any static file server.

```bash
# Python (built-in)
python -m http.server 3000

# Node.js (npx)
npx serve .

# VS Code: Use "Live Server" extension
```

Then open: `http://localhost:3000`

---

## 📁 Project Structure

```
clock website/
├── index.html        ← Main HTML entry point
├── style.css         ← All styles (tokens, layout, animations)
├── main.js           ← Frame loading, canvas rendering, GSAP + Lenis
├── vercel.json       ← Vercel deployment config with cache headers
└── frames/           ← ⚠️  Add your animation frames here
    ├── ezgif-frame-001.jpg
    ├── ezgif-frame-002.jpg
    ├── ...
    └── ezgif-frame-240.jpg
```

---

## 🖼️ Adding Animation Frames

1. **Place all 240 frames** inside the `/frames/` folder
2. Files must be named exactly: `ezgif-frame-001.jpg` through `ezgif-frame-240.jpg`
3. All frames must be the **same resolution**
4. Numbering must be **continuous** (no gaps)

The site will automatically detect whether frames are present:
- ✅ Frames found → Full cinematic scroll animation
- ⚠️ No frames found → Live digital clock fallback is shown

---

## 🎬 How It Works

```
User Scrolls
    ↓
Lenis (smooth scroll engine)
    ↓
GSAP ScrollTrigger (scroll progress 0→1)
    ↓
Map progress × 239 → frame index
    ↓
Load frame from /frames/ezgif-frame-NNN.jpg
    ↓
Canvas drawImage() (cover-fit, responsive)
```

- **Initial load:** First 50 frames load before the site appears (with progress bar)
- **Lazy loading:** Remaining 190 frames load in the background
- **Buffer:** 10 frames ahead of current position are always pre-fetched

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| Background | `#000000` |
| Text primary | `#ffffff` |
| Text secondary | `#aaaaaa` |
| Accent (gold) | `#d4af37` |
| Font | Poppins (Google Fonts) |

---

## 🌐 Deploying to Vercel

1. Push this folder to a GitHub repository
2. Import the repo in [vercel.com](https://vercel.com)
3. Framework Preset: **Other** (static site)
4. Root directory: `./`
5. Click **Deploy**

> The `vercel.json` config sets 1-year immutable cache headers on all frame assets for maximum performance.

---

## 📦 Dependencies (all CDN)

| Library | Version | Purpose |
|---------|---------|---------|
| GSAP | 3.12.5 | Animation engine |
| ScrollTrigger | 3.12.5 | Scroll-to-animation mapping |
| Lenis | 1.0.42 | Smooth scroll |
| Poppins | – | Typography |

No build step. No npm. No bundler needed.

---

## 🔧 Configuration

Edit the constants at the top of `main.js` to adjust behavior:

```js
const TOTAL_FRAMES   = 240;   // Total number of frames
const FRAME_FOLDER   = './frames/';
const FRAME_PREFIX   = 'ezgif-frame-';
const FRAME_EXT      = '.jpg';
const INITIAL_LOAD   = 50;    // Frames loaded before reveal
const BUFFER_RANGE   = 10;    // Look-ahead buffer
```

---

© 2026 ChronoCraft · Precision in Every Second
