import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const PHOTOS_DIR = path.join(rootDir, 'src', 'assets', 'photos');
const OUTPUT_JSON_SRC = path.join(rootDir, 'src', 'assets', 'photos.json');
const OUTPUT_JSON_PUBLIC = path.join(rootDir, 'public', 'photos.json');

const CATEGORIES = ['landscape', 'street', 'portrait', 'wildlife'];

const DEFAULT_METADATA = {
  landscape: [
    {
      title: 'Solitude Over Zanskar Range',
      location: 'Ladakh, Northern India',
      camera: 'Sony Alpha 7R V',
      lens: 'FE 16-35mm F2.8 GM',
      focalLength: '24mm',
      aperture: 'ƒ/8.0',
      shutterSpeed: '1/320s',
      iso: '100',
      year: '2024'
    },
    {
      title: 'Golden Horizon of Thar',
      location: 'Jaisalmer Desert, Rajasthan',
      camera: 'Sony Alpha 7R V',
      lens: 'FE 24-70mm F2.8 GM II',
      focalLength: '50mm',
      aperture: 'ƒ/5.6',
      shutterSpeed: '1/640s',
      iso: '125',
      year: '2024'
    },
    {
      title: 'Monsoon Whispers in Western Ghats',
      location: 'Munnar, Kerala',
      camera: 'Fujifilm GFX 100 II',
      lens: 'GF 32-64mm F4 R LM WR',
      focalLength: '45mm',
      aperture: 'ƒ/11.0',
      shutterSpeed: '1/15s',
      iso: '80',
      year: '2023'
    }
  ],
  street: [
    {
      title: 'Evening Chants at Manikarnika',
      location: 'Varanasi Ghats, Uttar Pradesh',
      camera: 'Leica M11',
      lens: 'Summilux-M 35mm f/1.4 ASPH',
      focalLength: '35mm',
      aperture: 'ƒ/1.4',
      shutterSpeed: '1/160s',
      iso: '800',
      year: '2024'
    },
    {
      title: 'Neon Geometry & Monsoon Reflections',
      location: 'Fort Kochi, India',
      camera: 'Sony Alpha 7R V',
      lens: 'FE 50mm F1.2 GM',
      focalLength: '50mm',
      aperture: 'ƒ/1.8',
      shutterSpeed: '1/200s',
      iso: '400',
      year: '2024'
    },
    {
      title: 'Echoes of the Morning Chai Cart',
      location: 'Old Delhi Byways',
      camera: 'Fujifilm X-T5',
      lens: 'XF 23mm F1.4 R LM WR',
      focalLength: '23mm',
      aperture: 'ƒ/2.0',
      shutterSpeed: '1/250s',
      iso: '320',
      year: '2023'
    }
  ],
  portrait: [
    {
      title: 'The Indigo Artisan of Bagru',
      location: 'Jaipur, Rajasthan',
      camera: 'Sony Alpha 7R V',
      lens: 'FE 85mm F1.4 GM II',
      focalLength: '85mm',
      aperture: 'ƒ/1.4',
      shutterSpeed: '1/500s',
      iso: '100',
      year: '2024'
    },
    {
      title: 'Gaze of the Kathakali Dancer',
      location: 'Thrissur, Kerala',
      camera: 'Sony Alpha 7R V',
      lens: 'FE 135mm F1.8 GM',
      focalLength: '135mm',
      aperture: 'ƒ/2.0',
      shutterSpeed: '1/400s',
      iso: '200',
      year: '2023'
    },
    {
      title: 'Elder of the High Valley',
      location: 'Spiti Valley, Himachal',
      camera: 'Leica SL2',
      lens: 'APO-Summicron-SL 75mm f/2 ASPH',
      focalLength: '75mm',
      aperture: 'ƒ/2.0',
      shutterSpeed: '1/320s',
      iso: '160',
      year: '2024'
    }
  ],
  wildlife: [
    {
      title: 'Shadow in the Sal Forest',
      location: 'Ranthambore National Park',
      camera: 'Sony Alpha 1',
      lens: 'FE 600mm F4 GM OSS',
      focalLength: '600mm',
      aperture: 'ƒ/4.0',
      shutterSpeed: '1/1600s',
      iso: '500',
      year: '2024'
    },
    {
      title: 'Flight of the Bar-Headed Goose',
      location: 'Keoladeo Ghana, Bharatpur',
      camera: 'Sony Alpha 1',
      lens: 'FE 200-600mm F5.6-6.3 G OSS',
      focalLength: '450mm',
      aperture: 'ƒ/6.3',
      shutterSpeed: '1/2500s',
      iso: '400',
      year: '2024'
    },
    {
      title: 'Monarch of the Shola Grasslands',
      location: 'Nilgiris Biosphere',
      camera: 'Nikon Z9',
      lens: 'NIKKOR Z 400mm f/2.8 TC VR S',
      focalLength: '400mm',
      aperture: 'ƒ/2.8',
      shutterSpeed: '1/1000s',
      iso: '320',
      year: '2023'
    }
  ]
};

// Helper to convert filename to readable title
function filenameToTitle(filename) {
  const nameWithoutExt = path.parse(filename).name;
  return nameWithoutExt
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

async function processPhoto(filePath, category, categoryIndex) {
  const filename = path.basename(filePath);
  const ext = path.extname(filename).toLowerCase();
  const nameWithoutExt = path.parse(filename).name;

  // Skip already generated thumbs or blur files
  if (filename.includes('.thumb.') || filename.includes('.blur.')) {
    return null;
  }

  const categoryDir = path.dirname(filePath);
  const thumbsDir = path.join(categoryDir, 'thumbs');
  await ensureDir(thumbsDir);

  const image = sharp(filePath);
  const metadata = await image.metadata();

  const width = metadata.width || 1600;
  const height = metadata.height || 1067;
  const aspectRatio = parseFloat((width / height).toFixed(3));

  // Determine optimized webp filename
  const webpFilename = `${nameWithoutExt}.webp`;
  const webpPath = path.join(categoryDir, webpFilename);

  // If not already webp, generate high-res webp
  if (ext !== '.webp' && !fs.existsSync(webpPath)) {
    await image
      .clone()
      .webp({ quality: 88, effort: 4 })
      .toFile(webpPath);
  }

  // Generate thumbnail (max width 900px)
  const thumbFilename = `${nameWithoutExt}.thumb.webp`;
  const thumbPath = path.join(thumbsDir, thumbFilename);
  if (!fs.existsSync(thumbPath)) {
    await image
      .clone()
      .resize({ width: 900, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(thumbPath);
  }

  // Generate ultra-light base64 blur-up data URL (width 24px)
  const blurBuffer = await image
    .clone()
    .resize({ width: 24, height: Math.round(24 / (aspectRatio || 1.5)) })
    .webp({ quality: 20 })
    .toBuffer();
  const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

  // Get dominant color using stats
  let dominantColor = '#121418';
  try {
    const stats = await image.stats();
    const r = Math.round(stats.channels[0].mean);
    const g = Math.round(stats.channels[1].mean);
    const b = Math.round(stats.channels[2].mean);
    dominantColor = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch (err) {
    dominantColor = '#1b1d22';
  }

  // Retrieve curated default metadata if available
  const defaultMetaList = DEFAULT_METADATA[category] || [];
  const defaultMeta = defaultMetaList[categoryIndex % defaultMetaList.length] || {
    title: filenameToTitle(nameWithoutExt),
    location: 'India',
    camera: 'Professional Mirrorless',
    lens: 'Prime Lens',
    focalLength: '50mm',
    aperture: 'ƒ/1.8',
    shutterSpeed: '1/500s',
    iso: '100',
    year: '2024'
  };

  const finalTitle = defaultMeta.title || filenameToTitle(nameWithoutExt);

  const relativePhotoPath = `assets/photos/${category}/${ext === '.webp' ? filename : webpFilename}`;
  const relativeThumbPath = `assets/photos/${category}/thumbs/${thumbFilename}`;

  return {
    id: `${category}-${nameWithoutExt}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
    title: finalTitle,
    category,
    filename: ext === '.webp' ? filename : webpFilename,
    originalFilename: filename,
    path: relativePhotoPath,
    thumbPath: relativeThumbPath,
    width,
    height,
    aspectRatio,
    blurDataUrl,
    dominantColor,
    metadata: {
      camera: defaultMeta.camera || 'Sony Alpha 7R V',
      lens: defaultMeta.lens || 'G Master Prime',
      focalLength: defaultMeta.focalLength || '50mm',
      aperture: defaultMeta.aperture || 'ƒ/1.4',
      shutterSpeed: defaultMeta.shutterSpeed || '1/250s',
      iso: defaultMeta.iso || '100',
      location: defaultMeta.location || 'India',
      year: defaultMeta.year || '2024'
    }
  };
}

async function main() {
  console.log('⚡ Generating Photo Manifest & Optimizing Assets...');
  await ensureDir(PHOTOS_DIR);
  await ensureDir(path.dirname(OUTPUT_JSON_PUBLIC));

  const allPhotos = [];

  for (const category of CATEGORIES) {
    const categoryDir = path.join(PHOTOS_DIR, category);
    await ensureDir(categoryDir);

    const files = fs.readdirSync(categoryDir).filter((f) => {
      const ext = path.extname(f).toLowerCase();
      return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) && !f.includes('.thumb.');
    });

    console.log(`📁 Category [${category}]: found ${files.length} images`);

    let index = 0;
    for (const file of files) {
      try {
        const photoData = await processPhoto(path.join(categoryDir, file), category, index);
        if (photoData) {
          allPhotos.push(photoData);
          index++;
        }
      } catch (err) {
        console.error(`⚠️ Failed to process image ${file}:`, err.message);
      }
    }
  }

  // Write manifest
  const manifestData = {
    photographer: 'Rajaguru',
    brand: 'Rajaguru | Visual Stories',
    instagram: 'raja.raw.captures',
    contactEmail: 'gururaja1701@gmail.com',
    generatedAt: new Date().toISOString(),
    totalPhotos: allPhotos.length,
    categories: CATEGORIES,
    photos: allPhotos
  };

  const jsonContent = JSON.stringify(manifestData, null, 2);
  fs.writeFileSync(OUTPUT_JSON_SRC, jsonContent);
  fs.writeFileSync(OUTPUT_JSON_PUBLIC, jsonContent);

  console.log(`✨ Generated photos.json with ${allPhotos.length} photos!`);
  console.log(`Saved to: ${OUTPUT_JSON_SRC}`);
  console.log(`Saved to: ${OUTPUT_JSON_PUBLIC}`);
}

main().catch((err) => {
  console.error('Error running manifest script:', err);
  process.exit(1);
});
