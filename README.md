# Rajaguru — Visual Stories & Photography Portfolio

A high-performance, fully animated, static photography portfolio crafted for **Rajaguru** using **Angular** (Standalone Components), **SCSS**, **Lenis Smooth Scroll**, and an automated **Sharp WebP image optimization pipeline**.

---

## 🌟 Key Features

* **Cinematic Hero:** Fullscreen hero with slow Ken Burns zoom, live India Standard Time (IST) clock, EXIF camera metadata HUD (`Nothing Phone (4a)`), and an interactive curated hero switcher (switching between the top 3 landscape shots).
* **Asymmetrical Editorial Gallery:** Responsive masonry grid showcasing both expansive horizontal horizons and vertical portrait stories with zero Cumulative Layout Shift (CLS).
* **Smart Filter Chips:** Instant, smooth filtering by composition and lighting mood:
  * **All Archives** (Total active collection)
  * **Landscapes** (Wide & 16:9 panoramic captures)
  * **Portraits** (Vertical street & character captures)
  * **Golden Hour** (06:00 – 09:30 AM dawn captures)
  * **Dusk & Night** (18:00 – 23:59 low-light captures)
* **Full-Featured Lightbox:**
  * Keyboard navigation (`←`, `→`, `Esc`, `Z` for zoom, `I` for details)
  * Touch swipe gestures for mobile
  * 1x / 2x interactive zoom toggle
  * Complete EXIF slide-out drawer (Camera body, aperture, shutter speed, ISO, capture date & time)
* **Custom Magnetic Reactive Cursor:** Fluid trailing circle with amber glow that expands into an interactive "VIEW" disc over gallery photos (automatically disabled on touch screens).
* **Theme Switcher:** Animated Dark Mode (Cinematic Obsidian `#0a0b0e`) & Light Mode (Fine Art Paper `#f8f7f4`).
* **About & Optical Arsenal:** Narrative of Rajaguru's visual philosophy, key milestones, and optical gear list.
* **Direct Contact:** 1-click email copy button with tooltip feedback, mailto inquiry launcher, and Instagram connection (`@raja.raw.captures`).

---

## 📸 Automated Photo Optimization Pipeline

Your original photos are placed inside:
```
src/assets/photos/Captured By Me/
```

Before building or serving, the pipeline script (`scripts/process-and-optimize-photos.mjs`):
1. **Reads All Images:** Supports JPG, JPEG, PNG, WebP, HEIC, and safely skips RAW sensor dumps (`.DNG`).
2. **Auto-Rotates:** Corrects orientation based on EXIF orientation metadata so no images appear sideways.
3. **Generates Two WebP Tiers (Non-destructive):**
   * **Full Size (`src/assets/optimized/full/`):** Max 2000px on the long edge, 80% quality (for Hero & Lightbox).
   * **Gallery Size (`src/assets/optimized/gallery/`):** Max 1000px on the long edge, 80% quality (for fast Masonry loading).
   * **Blur-Up Placeholders:** Generates a tiny base64 WebP (~24px) stored directly in `photos.json` for zero-CLS instantaneous loading.
4. **Cleans Orphaned Files:** Whenever you delete or add images in `Captured By Me/`, running the script automatically deletes old derivative WebPs and refreshes `photos.json`.
5. **No Hardcoded Names:** Angular components read directly from the generated `photos.json`.

---

## 🚀 Getting Started

### 1. Prerequisites
* **Node.js:** v18+ or v20+ (v24 tested)
* **npm:** v9+

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server
```bash
npm start
```
> `npm start` automatically triggers `npm run generate:photos` first to ensure all photos and manifests are up to date, then launches Angular on `http://localhost:4200/`.

### 4. Build for Production (Fully Static)
```bash
npm run build
```
The compiled, production-ready static files will be located in:
```
dist/photo-show-case/browser/
```

---

## 🔄 Adding or Deleting Photos

1. **To Add New Photos:** Simply drop your `.jpg`, `.jpeg`, or `.png` files into `src/assets/photos/Captured By Me/`.
2. **To Remove Photos:** Delete them from `src/assets/photos/Captured By Me/`.
3. Run:
```bash
npm run generate:photos
```
The script will optimize new files, clean up deleted ones, update the EXIF manifest, and refresh the website automatically.

---

## 🌐 Deployment Instructions

The output in `dist/photo-show-case/browser/` is 100% static client-side HTML, CSS, JavaScript, and WebP images. No backend or SSR server is needed.

### Deploy to Netlify
1. Connect your repository to Netlify.
2. Set **Build command:** `npm run build`
3. Set **Publish directory:** `dist/photo-show-case/browser`
4. Deploy!

### Deploy to GitHub Pages
1. Build the static site:
   ```bash
   npx ng build --base-href /<repo-name>/
   ```
2. Deploy the `dist/photo-show-case/browser` directory using `gh-pages`:
   ```bash
   npx angular-cli-ghpages --dir=dist/photo-show-case/browser
   ```

---

## 🎨 Customization Guide

### 1. Colors & Accents
Open [`src/styles.scss`](file:///c:/Users/ELCOT/Documents/photo-show-case/src/styles.scss):
* `--accent`: `#e5a93b` (Warm Amber / Golden Hour)
* `--bg-primary`: `#0a0b0e` (Cinematic Deep Obsidian)
* Light mode palette is defined under `[data-theme='light']`.

### 2. Typography
Fonts are loaded in [`src/index.html`](file:///c:/Users/ELCOT/Documents/photo-show-case/src/index.html):
* **Display / Serifs:** `'Cinzel', serif`
* **Body / Grotesque:** `'Plus Jakarta Sans', sans-serif`
* **Metadata / Monospace:** `'Space Mono', monospace`

### 3. Contact & Social Links
Open [`src/app/features/contact/contact.component.ts`](file:///c:/Users/ELCOT/Documents/photo-show-case/src/app/features/contact/contact.component.ts):
```typescript
readonly email = 'gururaja1701@gmail.com';
readonly instagram = 'raja.raw.captures';
```

---

## 📄 License & Credits
* **Photographer:** Rajaguru ([@raja.raw.captures](https://instagram.com/raja.raw.captures))
* All images are copyrighted by Rajaguru.
