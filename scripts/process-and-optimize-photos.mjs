import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import exifr from 'exifr';

let sharp = null;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const INPUT_DIR = path.join(rootDir, 'src', 'assets', 'photos', 'Captured By Me');
const HEROS_INPUT_DIR = path.join(rootDir, 'src', 'assets', 'photos', 'heros');

const OPTIMIZED_DIR = path.join(rootDir, 'src', 'assets', 'optimized');
const FULL_DIR = path.join(OPTIMIZED_DIR, 'full');
const GALLERY_DIR = path.join(OPTIMIZED_DIR, 'gallery');
const HEROS_OUTPUT_DIR = path.join(OPTIMIZED_DIR, 'heros');

const OUTPUT_JSON_SRC = path.join(rootDir, 'src', 'assets', 'photos.json');
const OUTPUT_JSON_PUBLIC = path.join(rootDir, 'public', 'photos.json');

const SUPPORTED_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.dng'];

function getCleanBase(originalName) {
  const parsed = path.parse(originalName);
  return parsed.name
    .toLowerCase()
    .replace(/[\s\(\)]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function sanitizeFilename(originalName) {
  return `${getCleanBase(originalName)}.webp`;
}

function formatCamera(make, model) {
  const m = (model || '').trim();
  const mk = (make || '').trim();
  if (!m && !mk) return '';
  if (!m) return mk;
  if (mk && m.toLowerCase().startsWith(mk.toLowerCase())) {
    return m;
  }
  return mk ? `${mk} ${m}` : m;
}

async function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function hasValidPrebuiltManifest() {
  try {
    if (!fs.existsSync(OUTPUT_JSON_SRC) || !fs.existsSync(OUTPUT_JSON_PUBLIC)) return false;
    const manifest = JSON.parse(fs.readFileSync(OUTPUT_JSON_SRC, 'utf8'));
    if (!Array.isArray(manifest.photos) || !Array.isArray(manifest.heroes)) return false;

    const heroFiles = fs.existsSync(HEROS_INPUT_DIR)
      ? fs.readdirSync(HEROS_INPUT_DIR).filter((f) => SUPPORTED_EXTS.includes(path.extname(f).toLowerCase()))
      : [];
    const galleryFiles = fs.existsSync(INPUT_DIR)
      ? fs.readdirSync(INPUT_DIR).filter((f) => SUPPORTED_EXTS.includes(path.extname(f).toLowerCase()))
      : [];

    if (manifest.heroes.length !== heroFiles.length || manifest.photos.length !== galleryFiles.length) {
      return false;
    }

    for (const h of manifest.heroes) {
      if (!h.path || !fs.existsSync(path.join(rootDir, 'src', h.path))) return false;
      if (h.mobilePath && !fs.existsSync(path.join(rootDir, 'src', h.mobilePath))) return false;
    }
    for (const p of manifest.photos) {
      if (!p.path || !fs.existsSync(path.join(rootDir, 'src', p.path))) return false;
      if (!p.thumbPath || !fs.existsSync(path.join(rootDir, 'src', p.thumbPath))) return false;
    }
    return manifest;
  } catch {
    return false;
  }
}

/**
 * Decodes RAW .dng via Windows PresentationCore (WIC) to a temp PNG when Sharp cannot demosaic directly.
 * Never modifies original files.
 */
async function prepareImageSource(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  const inputMeta = await sharp(inputPath, { failOn: 'none' }).metadata();

  let fullWidth = inputMeta.width || 2000;
  let fullHeight = inputMeta.height || 1500;
  if (inputMeta.orientation && [5, 6, 7, 8].includes(inputMeta.orientation)) {
    [fullWidth, fullHeight] = [fullHeight, fullWidth];
  }

  if (ext !== '.dng') {
    return {
      sourcePath: inputPath,
      width: fullWidth,
      height: fullHeight,
      applyRotate: (pipeline) => pipeline.rotate(),
      cleanup: () => {}
    };
  }

  if (process.platform !== 'win32') {
    throw new Error('RAW .DNG conversion requires Windows WIC locally (commit pre-generated WebP for CI/Linux)');
  }

  const tmpPng = path.join(os.tmpdir(), `agy-dng-${Date.now()}-${Math.random().toString(36).slice(2)}.png`);
  const psScript = [
    'Add-Type -AssemblyName PresentationCore;',
    `$s = [System.IO.File]::OpenRead('${inputPath.replace(/'/g, "''")}');`,
    'try {',
    '  $d = [System.Windows.Media.Imaging.BitmapDecoder]::Create($s, [System.Windows.Media.Imaging.BitmapCreateOptions]::None, [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad);',
    '  $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder;',
    '  $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($d.Frames[0]));',
    `  $out = [System.IO.File]::Create('${tmpPng.replace(/'/g, "''")}');`,
    '  try { $enc.Save($out); } finally { $out.Close(); }',
    '} finally { $s.Close(); }'
  ].join(' ');

  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'pipe' });

  const rotMap = { 3: 180, 6: 90, 8: 270 };
  const angle = rotMap[inputMeta.orientation] || 0;

  return {
    sourcePath: tmpPng,
    width: fullWidth,
    height: fullHeight,
    applyRotate: (pipeline) => (angle ? pipeline.rotate(angle) : pipeline),
    cleanup: () => {
      try {
        if (fs.existsSync(tmpPng)) fs.unlinkSync(tmpPng);
      } catch {}
    }
  };
}

async function readExifSafe(inputPath, filename) {
  let exif = null;
  try {
    exif = await exifr.parse(inputPath, true);
  } catch {
    // Fallback below
  }

  let dateTaken = '';
  let timeTaken = '';
  let hour = 12;

  const match = filename.match(/IMG_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})/);
  if (match) {
    dateTaken = `${match[1]}-${match[2]}-${match[3]}`;
    timeTaken = `${match[4]}:${match[5]}`;
    hour = parseInt(match[4], 10);
  } else if (exif?.DateTimeOriginal instanceof Date) {
    dateTaken = exif.DateTimeOriginal.toISOString().split('T')[0];
    timeTaken = exif.DateTimeOriginal.toTimeString().substring(0, 5);
    hour = exif.DateTimeOriginal.getHours();
  }

  let timeMood = 'daylight';
  if (hour >= 6 && hour < 10) timeMood = 'golden-hour';
  else if (hour >= 18 || hour < 6) timeMood = 'dusk-night';

  const make = exif?.Make;
  const model = exif?.Model;
  const focal = exif?.FocalLength ?? exif?.['37386'];
  const fNum = exif?.FNumber ?? exif?.['33437'];
  const exp = exif?.ExposureTime ?? exif?.['33434'];
  const iso = exif?.ISO ?? exif?.['34855'];
  const lens = exif?.LensModel;
  const camera = formatCamera(make, model);

  const hasExif = !!(camera || focal || fNum || exp || iso);

  const metadata = hasExif
    ? {
        camera: camera || 'Nothing Phone (4a)',
        lens: lens || 'Wide Primary Lens',
        focalLength: focal ? `${focal}mm` : undefined,
        aperture: fNum ? `ƒ/${fNum}` : undefined,
        shutterSpeed: exp ? (exp < 1 ? `1/${Math.round(1 / exp)}s` : `${exp}s`) : undefined,
        iso: iso ? `${iso}` : undefined,
        location: 'Captured by Rajaguru',
        year: dateTaken ? dateTaken.substring(0, 4) : '2026'
      }
    : undefined;

  return { dateTaken: dateTaken || '2026-05-01', timeTaken: timeTaken || '12:00', timeMood, metadata };
}

async function computeStatsAndBlur(webpPath, aspectRatio) {
  const blurBuffer = await sharp(webpPath)
    .resize({ width: 24, height: Math.max(12, Math.round(24 / (aspectRatio || 1.5))) })
    .webp({ quality: 20 })
    .toBuffer();
  const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

  let dominantColor = '#12141a';
  try {
    const stats = await sharp(webpPath).stats();
    const r = Math.round(stats.channels[0].mean);
    const g = Math.round(stats.channels[1].mean);
    const b = Math.round(stats.channels[2].mean);
    dominantColor = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch {
    dominantColor = '#181b22';
  }

  return { blurDataUrl, dominantColor };
}

async function processHeroes() {
  if (!fs.existsSync(HEROS_INPUT_DIR)) {
    console.warn(`⚠️ Heroes folder not found: ${HEROS_INPUT_DIR}`);
    return [];
  }

  await ensureDir(HEROS_OUTPUT_DIR);

  const files = fs
    .readdirSync(HEROS_INPUT_DIR)
    .filter((f) => SUPPORTED_EXTS.includes(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

  const validOutputs = new Set();
  for (const f of files) {
    const base = getCleanBase(f);
    validOutputs.add(`${base}-2400.webp`);
    validOutputs.add(`${base}-1200.webp`);
  }

  for (const existing of fs.readdirSync(HEROS_OUTPUT_DIR)) {
    if (!validOutputs.has(existing)) {
      fs.unlinkSync(path.join(HEROS_OUTPUT_DIR, existing));
    }
  }

  const heroesManifest = [];

  for (let i = 0; i < files.length; i++) {
    const filename = files[i];
    const inputPath = path.join(HEROS_INPUT_DIR, filename);
    const base = getCleanBase(filename);
    const desktopName = `${base}-2400.webp`;
    const mobileName = `${base}-1200.webp`;
    const desktopOut = path.join(HEROS_OUTPUT_DIR, desktopName);
    const mobileOut = path.join(HEROS_OUTPUT_DIR, mobileName);

    let prepared = null;
    try {
      const { dateTaken, timeTaken, timeMood, metadata } = await readExifSafe(inputPath, filename);
      const needsDesktop = !fs.existsSync(desktopOut);
      const needsMobile = !fs.existsSync(mobileOut);

      if (needsDesktop || needsMobile) {
        prepared = await prepareImageSource(inputPath);
        const isLandscape = prepared.width >= prepared.height;

        if (needsDesktop) {
          await prepared
            .applyRotate(sharp(prepared.sourcePath, { failOn: 'none' }))
            .resize({
              width: isLandscape ? 2400 : undefined,
              height: !isLandscape ? 2400 : undefined,
              withoutEnlargement: true,
              fit: 'inside'
            })
            .webp({ quality: 80, effort: 4 })
            .toFile(desktopOut);
        }

        if (needsMobile) {
          await prepared
            .applyRotate(sharp(prepared.sourcePath, { failOn: 'none' }))
            .resize({
              width: isLandscape ? 1200 : undefined,
              height: !isLandscape ? 1200 : undefined,
              withoutEnlargement: true,
              fit: 'inside'
            })
            .webp({ quality: 80, effort: 3 })
            .toFile(mobileOut);
        }
      }

      const optMeta = await sharp(desktopOut).metadata();
      const finalWidth = optMeta.width || 2400;
      const finalHeight = optMeta.height || 1600;
      const orientation = finalWidth === finalHeight ? 'square' : finalWidth > finalHeight ? 'landscape' : 'portrait';
      const aspectRatio = parseFloat((finalWidth / finalHeight).toFixed(3));
      const { blurDataUrl, dominantColor } = await computeStatsAndBlur(mobileOut, aspectRatio);

      heroesManifest.push({
        id: base,
        title: `Hero Frame ${String(i + 1).padStart(2, '0')}`,
        filename: desktopName,
        originalFilename: filename,
        path: `assets/optimized/heros/${desktopName}`,
        mobilePath: `assets/optimized/heros/${mobileName}`,
        thumbPath: `assets/optimized/heros/${mobileName}`,
        width: finalWidth,
        height: finalHeight,
        aspectRatio,
        orientation,
        category: orientation,
        timeMood,
        tags: [orientation, timeMood],
        blurDataUrl,
        dominantColor,
        dateTaken,
        timeTaken,
        isHeroFeatured: true,
        ...(metadata ? { metadata } : {})
      });
    } catch (err) {
      console.warn(`\n⚠️ Warning processing hero ${filename}:`, err.message);
    } finally {
      prepared?.cleanup();
    }
  }

  return heroesManifest;
}

async function processGallery() {
  if (!fs.existsSync(INPUT_DIR)) {
    console.error(`❌ Source folder not found: ${INPUT_DIR}`);
    process.exit(1);
  }

  await ensureDir(FULL_DIR);
  await ensureDir(GALLERY_DIR);

  const files = fs
    .readdirSync(INPUT_DIR)
    .filter((f) => SUPPORTED_EXTS.includes(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

  const validCleanNames = new Set(files.map((f) => sanitizeFilename(f)));
  let removedCount = 0;
  for (const dir of [FULL_DIR, GALLERY_DIR]) {
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (!validCleanNames.has(f)) {
          fs.unlinkSync(path.join(dir, f));
          removedCount++;
        }
      }
    }
  }
  if (removedCount > 0) {
    console.log(`🧹 Cleaned up ${removedCount} orphaned optimized files.`);
  }

  const photosManifest = [];
  let processedCount = 0;
  let skippedCount = 0;

  for (const filename of files) {
    const inputPath = path.join(INPUT_DIR, filename);
    const cleanWebpName = sanitizeFilename(filename);
    const fullOutputPath = path.join(FULL_DIR, cleanWebpName);
    const galleryOutputPath = path.join(GALLERY_DIR, cleanWebpName);

    let prepared = null;
    try {
      const { dateTaken, timeTaken, timeMood, metadata } = await readExifSafe(inputPath, filename);
      const needsFull = !fs.existsSync(fullOutputPath);
      const needsGallery = !fs.existsSync(galleryOutputPath);

      if (needsFull || needsGallery) {
        prepared = await prepareImageSource(inputPath);
        const isLandscape = prepared.width >= prepared.height;

        if (needsFull) {
          await prepared
            .applyRotate(sharp(prepared.sourcePath, { failOn: 'none' }))
            .resize({
              width: isLandscape ? 2000 : undefined,
              height: !isLandscape ? 2000 : undefined,
              withoutEnlargement: true,
              fit: 'inside'
            })
            .webp({ quality: 80, effort: 4 })
            .toFile(fullOutputPath);
          processedCount++;
        } else {
          skippedCount++;
        }

        if (needsGallery) {
          await prepared
            .applyRotate(sharp(prepared.sourcePath, { failOn: 'none' }))
            .resize({
              width: isLandscape ? 1000 : undefined,
              height: !isLandscape ? 1000 : undefined,
              withoutEnlargement: true,
              fit: 'inside'
            })
            .webp({ quality: 80, effort: 3 })
            .toFile(galleryOutputPath);
        }
      } else {
        skippedCount++;
      }

      const optMeta = await sharp(fullOutputPath).metadata();
      const finalWidth = optMeta.width || 2000;
      const finalHeight = optMeta.height || 1500;
      const orientation = finalWidth === finalHeight ? 'square' : finalWidth > finalHeight ? 'landscape' : 'portrait';
      const aspectRatio = parseFloat((finalWidth / finalHeight).toFixed(3));
      const { blurDataUrl, dominantColor } = await computeStatsAndBlur(galleryOutputPath, aspectRatio);

      const id = cleanWebpName.replace('.webp', '');

      photosManifest.push({
        id,
        title: `Visual Frame ${String(photosManifest.length + 1).padStart(2, '0')}`,
        filename: cleanWebpName,
        originalFilename: filename,
        path: `assets/optimized/full/${cleanWebpName}`,
        thumbPath: `assets/optimized/gallery/${cleanWebpName}`,
        width: finalWidth,
        height: finalHeight,
        aspectRatio,
        orientation,
        category: orientation,
        timeMood,
        tags: [orientation, timeMood],
        blurDataUrl,
        dominantColor,
        dateTaken,
        timeTaken,
        isHeroFeatured: false,
        metadata: metadata || {
          camera: 'Nothing Phone (4a)',
          lens: 'Wide Primary Lens',
          focalLength: '24mm',
          aperture: 'ƒ/1.88',
          shutterSpeed: '1/250s',
          iso: '50',
          location: 'Captured by Rajaguru',
          year: dateTaken.substring(0, 4)
        }
      });

      process.stdout.write(`Processed ${photosManifest.length}/${files.length} (${cleanWebpName})\r`);
    } catch (err) {
      console.warn(`\n⚠️ Warning processing ${filename}:`, err.message);
    } finally {
      prepared?.cleanup();
    }
  }

  console.log(`\n✅ Gallery optimization complete! (Processed: ${processedCount}, Cached: ${skippedCount})`);

  photosManifest.sort((a, b) => b.dateTaken.localeCompare(a.dateTaken) || b.timeTaken.localeCompare(a.timeTaken));

  photosManifest.forEach((photo, idx) => {
    photo.title = `Visual Frame ${String(idx + 1).padStart(2, '0')}`;
  });

  return photosManifest;
}

async function main() {
  console.log('⚡ Starting Photo Optimization & Manifest Generation...');
  await ensureDir(path.dirname(OUTPUT_JSON_PUBLIC));

  const cleanRebuild = process.argv.includes('--clean');
  if (cleanRebuild && fs.existsSync(OPTIMIZED_DIR)) {
    console.log('🗑️ Clean rebuild requested: removing old optimized assets...');
    fs.rmSync(OPTIMIZED_DIR, { recursive: true, force: true });
  }

  const prebuilt = !cleanRebuild ? hasValidPrebuiltManifest() : false;
  if (!cleanRebuild && (process.env.VERCEL || process.env.CI) && prebuilt) {
    console.log(`✅ CI/Vercel detected with complete prebuilt assets. Gallery: ${prebuilt.photos.length} photos, Heroes: ${prebuilt.heroes.length}`);
    return;
  }

  try {
    const sharpMod = await import('sharp');
    sharp = sharpMod.default || sharpMod;
  } catch (err) {
    if (prebuilt) {
      console.warn(`⚠️ Sharp unavailable (${err.message}); using prebuilt manifest.`);
      console.log(`Gallery: ${prebuilt.photos.length} photos, Heroes: ${prebuilt.heroes.length}`);
      return;
    }
    throw err;
  }

  const heroes = await processHeroes();
  const photosManifest = await processGallery();

  let generatedAt = new Date().toISOString();
  if (prebuilt && JSON.stringify(prebuilt.heroes) === JSON.stringify(heroes) && JSON.stringify(prebuilt.photos) === JSON.stringify(photosManifest)) {
    generatedAt = prebuilt.generatedAt || generatedAt;
  }

  const manifestData = {
    photographer: 'Rajaguru',
    brand: 'Rajaguru | Visual Stories',
    instagram: 'raja.raw.captures',
    contactEmail: 'gururaja1701@gmail.com',
    generatedAt,
    totalPhotos: photosManifest.length,
    totalHeroes: heroes.length,
    categories: ['all', 'landscape', 'portrait', 'golden-hour', 'dusk-night'],
    heroes,
    photos: photosManifest
  };

  const jsonString = JSON.stringify(manifestData, null, 2);
  fs.writeFileSync(OUTPUT_JSON_SRC, jsonString);
  fs.writeFileSync(OUTPUT_JSON_PUBLIC, jsonString);

  console.log(`✨ Manifest written to:\n  - ${OUTPUT_JSON_SRC}\n  - ${OUTPUT_JSON_PUBLIC}`);
  console.log(`Gallery: ${photosManifest.length} photos, Heroes: ${heroes.length}`);
}

main().catch((err) => {
  console.error('Fatal error during optimization:', err);
  process.exit(1);
});
