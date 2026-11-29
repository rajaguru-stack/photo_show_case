import {
  Component,
  HostListener,
  inject,
  signal,
  effect,
  ElementRef,
  ViewChild,
  OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PhotoService } from '../../core/services/photo.service';
import { CursorService } from '../../core/services/cursor.service';
import { CAMERA_DARKROOM_CONFIG } from '../../core/config/camera-darkroom.config';

interface HistogramBuckets {
  r: number[];
  g: number[];
  b: number[];
}

@Component({
  selector: 'app-lightbox',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lightbox.component.html',
  styleUrls: ['./lightbox.component.scss']
})
export class LightboxComponent implements OnDestroy {
  protected photoService = inject(PhotoService);
  protected cursorService = inject(CursorService);

  readonly config = CAMERA_DARKROOM_CONFIG;
  readonly isZoomed = signal<boolean>(false);
  readonly isInfoOpen = signal<boolean>(false);
  readonly imageLoaded = signal<boolean>(false);
  readonly isShutterFiring = signal<boolean>(false);
  readonly isMuted = signal<boolean>(true); // Sound off by default

  // Ambient Color Glow extracted from photo
  readonly ambientGlow = signal<string>('rgba(229, 169, 59, 0.25)');

  // RGB Histogram data (32 bins each)
  readonly histogramData = signal<HistogramBuckets | null>(null);

  // Sun Arc Position
  readonly sunPosition = signal<{ x: number; y: number; label: string; isDay: boolean }>({
    x: 50,
    y: 15,
    label: 'NOON',
    isDay: true
  });

  @ViewChild('lightboxImg') lightboxImgRef?: ElementRef<HTMLImageElement>;

  private touchStartX = 0;
  private touchEndX = 0;
  private shutterTimer: any = null;

  constructor() {
    // Whenever active photo changes, trigger shutter transition & calculate sun position
    effect(() => {
      const photo = this.photoService.activePhoto();
      if (photo) {
        this.triggerShutter();
        this.calculateSunPosition(photo.timeTaken || '12:00');
        if (photo.dominantColor) {
          this.ambientGlow.set(this.hexToRgba(photo.dominantColor, 0.3));
        }
      }
    });
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (!this.photoService.activePhoto()) return;

    switch (event.key) {
      case 'Escape':
        this.close();
        break;
      case 'ArrowRight':
        this.next();
        break;
      case 'ArrowLeft':
        this.prev();
        break;
      case 'z':
      case 'Z':
        this.toggleZoom();
        break;
      case 'i':
      case 'I':
        this.toggleInfo();
        break;
      case 'm':
      case 'M':
        this.toggleMute();
        break;
    }
  }

  onTouchStart(e: TouchEvent): void {
    this.touchStartX = e.changedTouches[0].screenX;
  }

  onTouchEnd(e: TouchEvent): void {
    this.touchEndX = e.changedTouches[0].screenX;
    this.handleSwipe();
  }

  private handleSwipe(): void {
    const swipeThreshold = 50;
    const diff = this.touchStartX - this.touchEndX;
    if (Math.abs(diff) > swipeThreshold) {
      if (diff > 0) {
        this.next();
      } else {
        this.prev();
      }
    }
  }

  triggerShutter(): void {
    if (!this.config.ENABLE_SHUTTER) return;
    if (this.shutterTimer) clearTimeout(this.shutterTimer);

    this.isShutterFiring.set(true);
    this.playShutterClick();

    this.shutterTimer = setTimeout(() => {
      this.isShutterFiring.set(false);
    }, 280);
  }

  toggleMute(): void {
    this.isMuted.update((m) => !m);
  }

  private playShutterClick(): void {
    if (this.isMuted()) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 0.07);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  close(): void {
    this.isZoomed.set(false);
    this.imageLoaded.set(false);
    this.photoService.closeLightbox();
    this.cursorService.reset();
  }

  next(): void {
    this.isZoomed.set(false);
    this.imageLoaded.set(false);
    this.photoService.nextPhoto();
  }

  prev(): void {
    this.isZoomed.set(false);
    this.imageLoaded.set(false);
    this.photoService.prevPhoto();
  }

  toggleZoom(): void {
    this.isZoomed.update((z) => !z);
  }

  toggleInfo(): void {
    this.isInfoOpen.update((v) => !v);
  }

  onImageLoaded(img: HTMLImageElement): void {
    this.imageLoaded.set(true);
    if (this.config.ENABLE_HISTOGRAM || this.config.ENABLE_AMBIENT_LIGHTBOX) {
      this.extractPixelsData(img);
    }
  }

  private extractPixelsData(img: HTMLImageElement): void {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const size = 64;
      canvas.width = size;
      canvas.height = size;
      ctx.drawImage(img, 0, 0, size, size);

      const imgData = ctx.getImageData(0, 0, size, size).data;
      const rBins = new Array(32).fill(0);
      const gBins = new Array(32).fill(0);
      const bBins = new Array(32).fill(0);

      let totalR = 0;
      let totalG = 0;
      let totalB = 0;
      const totalPixels = imgData.length / 4;

      for (let i = 0; i < imgData.length; i += 4) {
        const r = imgData[i];
        const g = imgData[i + 1];
        const b = imgData[i + 2];

        totalR += r;
        totalG += g;
        totalB += b;

        const binR = Math.min(31, Math.floor(r / 8));
        const binG = Math.min(31, Math.floor(g / 8));
        const binB = Math.min(31, Math.floor(b / 8));

        rBins[binR]++;
        gBins[binG]++;
        bBins[binB]++;
      }

      // Compute ambient glow from actual sampled image pixels
      if (this.config.ENABLE_AMBIENT_LIGHTBOX) {
        const avgR = Math.round(totalR / totalPixels);
        const avgG = Math.round(totalG / totalPixels);
        const avgB = Math.round(totalB / totalPixels);
        this.ambientGlow.set(`rgba(${avgR}, ${avgG}, ${avgB}, 0.32)`);
      }

      // Compute normalized RGB histogram
      if (this.config.ENABLE_HISTOGRAM) {
        const maxVal = Math.max(...rBins, ...gBins, ...bBins, 1);
        this.histogramData.set({
          r: rBins.map((v) => Math.round((v / maxVal) * 100)),
          g: gBins.map((v) => Math.round((v / maxVal) * 100)),
          b: bBins.map((v) => Math.round((v / maxVal) * 100))
        });
      }
    } catch (e) {
      // Graceful fallback for cross-origin or canvas read restriction
    }
  }

  private calculateSunPosition(timeStr: string): void {
    const parts = timeStr.split(':');
    const hours = parseInt(parts[0], 10) || 12;
    const minutes = parseInt(parts[1], 10) || 0;
    const totalMinutes = hours * 60 + minutes;

    // Day: 06:00 (360m) to 18:00 (1080m)
    // Semicircle: angle 0 at left (06:00), 90 deg at top (12:00), 180 deg at right (18:00)
    let isDay = hours >= 6 && hours < 18;
    let fraction = 0.5;

    if (isDay) {
      fraction = (totalMinutes - 360) / 720; // 0 to 1
    } else {
      const nightMinutes = hours >= 18 ? totalMinutes - 1080 : totalMinutes + 360;
      fraction = nightMinutes / 720;
    }

    fraction = Math.max(0, Math.min(1, fraction));

    // Arc radius R=36, center (50, 45)
    const angleRad = Math.PI * (1 - fraction); // from PI (left) down to 0 (right)
    const cx = 50;
    const cy = 46;
    const r = 36;
    const x = Math.round(cx + r * Math.cos(angleRad));
    const y = Math.round(cy - r * Math.sin(angleRad));

    let label = 'DAYLIGHT';
    if (hours >= 5 && hours < 8) label = 'GOLDEN DAWN';
    else if (hours >= 8 && hours < 16) label = 'MIDDAY SUN';
    else if (hours >= 16 && hours < 19) label = 'GOLDEN HOUR';
    else if (hours >= 19 && hours < 22) label = 'DUSK TWILIGHT';
    else label = 'NIGHT SKY';

    this.sunPosition.set({ x, y, label, isDay });
  }

  private hexToRgba(hex: string, alpha: number): string {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length === 6) {
      const r = parseInt(cleanHex.substring(0, 2), 16);
      const g = parseInt(cleanHex.substring(2, 4), 16);
      const b = parseInt(cleanHex.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return `rgba(229, 169, 59, ${alpha})`;
  }

  onHover(enter: boolean, mode: 'pointer' | 'close' = 'pointer'): void {
    if (enter) {
      this.cursorService.setMode(mode, mode === 'close' ? 'CLOSE' : '');
    } else {
      this.cursorService.reset();
    }
  }

  ngOnDestroy(): void {
    if (this.shutterTimer) clearTimeout(this.shutterTimer);
  }
}
