import { Component, OnInit, OnDestroy, HostListener, signal, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CAMERA_DARKROOM_CONFIG } from '../../../core/config/camera-darkroom.config';

@Component({
  selector: 'app-preloader',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './preloader.component.html',
  styleUrls: ['./preloader.component.scss']
})
export class PreloaderComponent implements OnInit, OnDestroy {
  readonly fStops = ['f/22', 'f/16', 'f/11', 'f/8.0', 'f/5.6', 'f/4.0', 'f/2.8', 'f/2.0', 'f/1.8'];
  readonly currentFStop = signal<string>('f/22');
  readonly progress = signal<number>(0);
  readonly isComplete = signal<boolean>(false);
  readonly isHidden = signal<boolean>(false);
  readonly isOpening = signal<boolean>(false);
  readonly loaded = output<void>();

  private animationTimer: any = null;
  private readonly SESSION_STORAGE_KEY = 'rajaguru_aperture_preloader_seen';

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.skip();
  }

  ngOnInit(): void {
    // If feature disabled via config or prefers-reduced-motion, complete immediately
    if (!CAMERA_DARKROOM_CONFIG.ENABLE_APERTURE_PRELOADER) {
      this.finishImmediately();
      return;
    }

    // Check once-per-session requirement
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        if (sessionStorage.getItem(this.SESSION_STORAGE_KEY) === 'true') {
          this.finishImmediately();
          return;
        }
      }
    } catch (e) {
      // Ignore storage access restrictions if any
    }

    // Check prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.finishImmediately();
      return;
    }

    this.runApertureSequence();
  }

  private runApertureSequence(): void {
    const totalDurationMs = 2100; // Under 2.5s limit
    const intervalMs = 50;
    const steps = totalDurationMs / intervalMs;
    let step = 0;

    this.animationTimer = setInterval(() => {
      step++;
      const pct = Math.min(100, Math.round((step / steps) * 100));
      this.progress.set(pct);

      // Map progress (0-100) to f-stop stops (f/22 down to f/1.8)
      const stopIndex = Math.min(
        this.fStops.length - 1,
        Math.floor((pct / 100) * this.fStops.length)
      );
      this.currentFStop.set(this.fStops[stopIndex]);

      if (pct >= 85 && !this.isOpening()) {
        this.isOpening.set(true);
      }

      if (pct >= 100) {
        clearInterval(this.animationTimer);
        this.markComplete();
      }
    }, intervalMs);
  }

  skip(): void {
    if (this.isComplete()) return;
    if (this.animationTimer) clearInterval(this.animationTimer);
    this.progress.set(100);
    this.currentFStop.set('f/1.8');
    this.markComplete(true);
  }

  private markComplete(instant = false): void {
    try {
      sessionStorage.setItem(this.SESSION_STORAGE_KEY, 'true');
    } catch {}

    this.isOpening.set(true);
    this.isComplete.set(true);

    const delay = instant ? 150 : 500;
    setTimeout(() => {
      this.isHidden.set(true);
      this.loaded.emit();
    }, delay);
  }

  private finishImmediately(): void {
    this.isComplete.set(true);
    this.isHidden.set(true);
    this.loaded.emit();
  }

  ngOnDestroy(): void {
    if (this.animationTimer) clearInterval(this.animationTimer);
  }
}
