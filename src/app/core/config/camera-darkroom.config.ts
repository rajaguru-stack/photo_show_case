/**
 * Camera + Darkroom Feature Configuration
 * 
 * Toggle any individual camera/darkroom visual feature or animation on/off
 * by switching the corresponding boolean flag below.
 */
export const CAMERA_DARKROOM_CONFIG = {
  /** Feature 1: 6-8 blade SVG aperture iris preloader with f/22 -> f/1.8 mono counter */
  ENABLE_APERTURE_PRELOADER: true,

  /** Feature 2: Viewfinder HUD, corner brackets, focus box, autofocus hunt & focus-pull on hero */
  ENABLE_VIEWFINDER: true,

  /** Feature 3: Chemical darkroom print tray developing reveal (sepia -> color) on gallery scroll */
  ENABLE_DARKROOM_DEVELOP: true,

  /** Feature 4: Smart focus reticle custom cursor with live EXIF (f-stop, shutter, ISO) */
  ENABLE_FOCUS_RETICLE_CURSOR: true,

  /** Feature 5: Shutter flash transition, ambient color glow, RGB histogram & sun-arc in Lightbox */
  ENABLE_SHUTTER: true,
  ENABLE_AMBIENT_LIGHTBOX: true,
  ENABLE_HISTOGRAM: true,
  ENABLE_SUN_ARC: true,

  /** Feature 6: 35mm horizontal scroll filmstrip & Contact Sheet tight-grid view toggle */
  ENABLE_FILMSTRIP: true,
  ENABLE_CONTACT_SHEET: true,

  /** Feature 7: Generative SVG Kolam / Rangoli line-art scroll-drawn accents */
  ENABLE_KOLAM: true,

  /** Feature 8: Atmospheric film grain, amber light leaks, letter-by-letter mask reveals & parallax */
  ENABLE_GRAIN: true,
  ENABLE_LIGHT_LEAKS: true,
  ENABLE_TITLE_REVEAL: true,
  ENABLE_PARALLAX: true,

  /** Hero Slideshow & Intro Controls */
  HERO_AUTOPLAY_MS: 3000,
  HERO_INTRO_NAME: true,
  ENABLE_HERO_SWIPE: true,
};

