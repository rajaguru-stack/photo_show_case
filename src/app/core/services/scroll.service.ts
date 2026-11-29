import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Lenis from 'lenis';

@Injectable({
  providedIn: 'root'
})
export class ScrollService {
  private platformId = inject(PLATFORM_ID);
  private lenis: Lenis | null = null;
  private animationFrameId: number | null = null;

  init(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    this.lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.5
    });

    const raf = (time: number) => {
      this.lenis?.raf(time);
      this.animationFrameId = requestAnimationFrame(raf);
    };

    this.animationFrameId = requestAnimationFrame(raf);
  }

  scrollTo(target: string | HTMLElement, options?: { offset?: number; immediate?: boolean }): void {
    if (this.lenis) {
      this.lenis.scrollTo(target, {
        offset: options?.offset ?? -80,
        immediate: options?.immediate ?? false
      });
    } else if (typeof window !== 'undefined') {
      if (typeof target === 'string') {
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: 'smooth' });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  stop(): void {
    this.lenis?.stop();
  }

  start(): void {
    this.lenis?.start();
  }

  destroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.lenis?.destroy();
    this.lenis = null;
  }
}
