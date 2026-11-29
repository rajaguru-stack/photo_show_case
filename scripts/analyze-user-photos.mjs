import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import exifr from 'exifr';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const inputFolder = path.join(rootDir, 'src', 'assets', 'photos', 'Captured By Me');

async function analyze() {
  if (!fs.existsSync(inputFolder)) {
    console.error(`Folder not found: ${inputFolder}`);
    return;
  }

  const entries = fs.readdirSync(inputFolder);
  console.log(`🔍 Found ${entries.length} items in "${inputFolder}"\n`);

  const results = [];
  const errors = [];
  const duplicates = [];
  const hugeFiles = [];
  const tinyFiles = [];

  let totalBytes = 0;
  const orientationCounts = { landscape: 0, portrait: 0, square: 0 };
  const cameraModels = {};
  const dateCounts = {};

  for (const filename of entries) {
    const fullPath = path.join(inputFolder, filename);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) continue;

    const ext = path.extname(filename).toLowerCase();
    const sizeBytes = stat.size;
    const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);
    totalBytes += sizeBytes;

    if (sizeBytes > 8 * 1024 * 1024) {
      hugeFiles.push({ filename, sizeMB: `${sizeMB} MB` });
    }
    if (sizeBytes < 300 * 1024) {
      tinyFiles.push({ filename, sizeMB: `${sizeMB} MB` });
    }

    if (filename.includes(' (1)') || filename.includes(' (2)')) {
      duplicates.push({ filename, reason: 'Duplicate naming pattern (1)/(2)' });
    }

    // Try analyzing with sharp and exifr
    try {
      const meta = await sharp(fullPath).metadata();
      let exif = null;
      try {
        exif = await exifr.parse(fullPath, [
          'Make',
          'Model',
          'DateTimeOriginal',
          'CreateDate',
          'FNumber',
          'ExposureTime',
          'ISO',
          'FocalLength',
          'LensModel'
        ]);
      } catch (e) {
        // EXIF read error fallback
      }

      // Check if EXIF orientation swaps dimensions (5, 6, 7, 8 swap width and height)
      let w = meta.width || 0;
      let h = meta.height || 0;
      if (meta.orientation && [5, 6, 7, 8].includes(meta.orientation)) {
        [w, h] = [h, w];
      }

      let orientation = 'landscape';
      if (h > w) orientation = 'portrait';
      else if (h === w) orientation = 'square';

      orientationCounts[orientation]++;

      const camera = exif?.Model ? `${exif.Make || ''} ${exif.Model}`.trim() : (meta.format?.toUpperCase() || 'Digital Camera');
      cameraModels[camera] = (cameraModels[camera] || 0) + 1;

      // Extract date
      let dateTaken = exif?.DateTimeOriginal || exif?.CreateDate;
      if (dateTaken instanceof Date) {
        dateTaken = dateTaken.toISOString().split('T')[0];
      } else if (typeof dateTaken === 'string') {
        dateTaken = dateTaken.substring(0, 10).replace(/:/g, '-');
      } else {
        // Fallback: extract date from filename if format is IMG_YYYYMMDD_...
        const match = filename.match(/IMG_(\d{4})(\d{2})(\d{2})/);
        if (match) {
          dateTaken = `${match[1]}-${match[2]}-${match[3]}`;
        } else {
          dateTaken = 'Undated';
        }
      }
      dateCounts[dateTaken] = (dateCounts[dateTaken] || 0) + 1;

      results.push({
        filename,
        fullPath,
        ext,
        sizeBytes,
        sizeMB: parseFloat(sizeMB),
        width: w,
        height: h,
        orientation,
        aspectRatio: parseFloat((w / h).toFixed(3)),
        camera,
        focalLength: exif?.FocalLength ? `${exif.FocalLength}mm` : null,
        aperture: exif?.FNumber ? `ƒ/${exif.FNumber}` : null,
        shutterSpeed: exif?.ExposureTime ? (exif.ExposureTime < 1 ? `1/${Math.round(1 / exif.ExposureTime)}s` : `${exif.ExposureTime}s`) : null,
        iso: exif?.ISO ? `${exif.ISO}` : null,
        dateTaken,
        exifRaw: exif
      });
    } catch (err) {
      errors.push({ filename, error: err.message, ext });
    }
  }

  // Save full JSON report
  const reportPath = path.join(rootDir, 'photos-analysis-report.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    totalFiles: entries.length,
    validImages: results.length,
    totalSizeBytes: totalBytes,
    totalSizeMB: (totalBytes / (1024 * 1024)).toFixed(2),
    orientationCounts,
    cameraModels,
    hugeFiles,
    tinyFiles,
    duplicates,
    errors,
    photos: results
  }, null, 2));

  console.log('========================================================');
  console.log('📊 PHOTO ANALYSIS REPORT');
  console.log('========================================================');
  console.log(`Total files inspected: ${entries.length}`);
  console.log(`Successfully parsed images: ${results.length}`);
  console.log(`Total storage size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Average file size: ${(totalBytes / (1024 * 1024) / results.length).toFixed(2)} MB`);
  console.log('--------------------------------------------------------');
  console.log('📐 ORIENTATION BREAKDOWN:');
  console.log(`  • Portrait:  ${orientationCounts.portrait} (${((orientationCounts.portrait / results.length) * 100).toFixed(1)}%)`);
  console.log(`  • Landscape: ${orientationCounts.landscape} (${((orientationCounts.landscape / results.length) * 100).toFixed(1)}%)`);
  console.log(`  • Square:    ${orientationCounts.square} (${((orientationCounts.square / results.length) * 100).toFixed(1)}%)`);
  console.log('--------------------------------------------------------');
  console.log('📷 CAMERAS / DEVICES DETECTED:');
  for (const [cam, count] of Object.entries(cameraModels)) {
    console.log(`  • ${cam}: ${count} photos`);
  }
  console.log('--------------------------------------------------------');
  console.log('⚠️ POTENTIAL PROBLEMS / ANOMALIES:');
  console.log(`  • Errors / Unreadable files (${errors.length}):`);
  errors.forEach(e => console.log(`     - ${e.filename}: ${e.error}`));
  console.log(`  • Huge files > 8MB (${hugeFiles.length}):`);
  hugeFiles.forEach(h => console.log(`     - ${h.filename} (${h.sizeMB})`));
  console.log(`  • Tiny files < 300KB (${tinyFiles.length}):`);
  tinyFiles.forEach(t => console.log(`     - ${t.filename} (${t.sizeMB})`));
  console.log(`  • Naming duplicates with '(1)' or '(2)' (${duplicates.length}):`);
  duplicates.forEach(d => console.log(`     - ${d.filename}`));
  console.log('========================================================\n');
  console.log(`Full analysis report saved to: ${reportPath}`);
}

analyze().catch(console.error);
