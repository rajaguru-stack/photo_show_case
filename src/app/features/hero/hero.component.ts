import {
  Component,
  inject,
  input,
  signal,
  computed,
  effect,
  untracked,
  NgZone,
  ChangeDetectorRef,
  OnInit,
  OnDestroy,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PhotoService } from '../../core/services/photo.service';
import { ScrollService } from '../../core/services/scroll.service';
import { CursorService } from '../../core/services/cursor.service';
import { CAMERA_DARKROOM_CONFIG } from '../../core/config/camera-darkroom.config';
import { Photo } from '../../core/models/photo.model';

export type HeroIntroPhase = 'intro' | 'revealed';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.scss']
})
export class HeroComponent implements OnInit, OnDestroy {
  protected photoService = inject(PhotoService);
  private scrollService = inject(ScrollService);
  protected cursorService = inject(CursorService);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  /** Wait until aperture preloader finishes (defaults true if used standalone) */
  readonly isAppReady = input<boolean>(true);

  readonly config = CAMERA_DARKROOM_CONFIG;
  readonly introLetters = 'RAJAGURU'.split('');

  readonly introPhase = signal<HeroIntroPhase>('intro');
  readonly isFocusHunting = signal<boolean>(false);
  readonly isFocusLocked = signal<boolean>(false);
  readonly slideProgress = signal<number>(0); // 0 to 1
  readonly loadedSlideIndices = signal<Set<number>>(new Set());
  readonly prefetchedIndices = signal<Set<number>>(new Set([0]));
  readonly dragDeltaX = signal<number>(0);
  readonly isDragging = signal<boolean>(false);
  readonly isHovered = signal<boolean>(false);
  readonly isTabHidden = signal<boolean>(false);
  readonly isUserPaused = signal<boolean>(false);
  readonly prefersReducedMotion = signal<boolean>(false);

  /** Key increments on each slide transition so Ken Burns zoom restarts cleanly */
  readonly slideGeneration = signal<number>(0);

  readonly heroes = computed(() => this.photoService.heroPhotos());
  readonly currentIndex = computed(() => {
    const list = this.heroes();
    if (list.length === 0) return 0;
    return this.photoService.activeHeroIndex() % list.length;
  });

  readonly currentSlide = computed<Photo | null>(() => {
    const list = this.heroes();
    if (list.length === 0) return null;
    return list[this.currentIndex()] ?? list[0];
  });

  readonly hasSlideExif = computed<boolean>(() => {
    const meta = this.currentSlide()?.metadata;
    if (!meta) return false;
    return !!(meta.camera || meta.focalLength || meta.aperture || meta.shutterSpeed || meta.iso);
  });

  readonly formattedCounter = computed<string>(() => {
    const total = this.heroes().length;
    if (total === 0) return '00 / 00';
    const cur = this.currentIndex() + 1;
    return `${cur < 10 ? '0' + cur : cur} / ${total < 10 ? '0' + total : total}`;
  });

  /** Ken Burns zoom only when slide duration >= 3000ms and reduced motion is off */
  readonly enableKenBurns = computed<boolean>(() => {
    return !this.prefersReducedMotion() && (this.config.HERO_AUTOPLAY_MS || 0) >= 3000;
  });

  /** Autoplay pauses ONLY on intro, hover, drag, hidden tab, manual pause, lightbox, or <= 1 slide */
  readonly isPaused = computed<boolean>(() => {
    return (
      this.introPhase() !== 'revealed' ||
      this.isHovered() ||
      this.isDragging() ||
      this.isTabHidden() ||
      this.isUserPaused() ||
      this.photoService.activePhoto() !== null ||
      this.heroes().length <= 1
    );
  });

  private introStarted = false;
  private introTimer: ReturnType<typeof setTimeout> | null = null;
  private focusTimer: ReturnType<typeof setTimeout> | null = null;
  private autoplayTimer: ReturnType<typeof setTimeout> | null = null;
  private progressRafId: number | null = null;
  private slideStartTime = 0;
  private swipeStartX = 0;
  private swipeStartY = 0;
  private activePointerId: number | null = null;
  private preloadedUrls = new Set<string>();
  private visibilityHandler = () => this.onVisibilityChange();

  constructor() {
    if (typeof window !== 'undefined') {
      const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (mq) {
        this.prefersReducedMotion.set(mq.matches);
      }
    }

    // Start intro once app preloader finishes
    effect(() => {
      const ready = this.isAppReady();
      if (ready && !this.introStarted) {
        this.introStarted = true;
        untracked(() => this.startIntroSequence());
      }
    });

    // Preload and decode ALL hero images as soon as manifest loads
    effect(() => {
      const list = this.heroes();
      if (list.length > 0) {
        untracked(() => {
          this.preloadAllHeroes(list);
          if (this.introPhase() === 'revealed' && this.autoplayTimer === null && !this.isPaused()) {
            this.scheduleNextSlide();
          }
        });
      }
    });

    // Pause when lightbox opens, resume cleanly when lightbox closes
    effect(() => {
      const activeLightbox = this.photoService.activePhoto();
      untracked(() => {
        if (this.introPhase() === 'revealed') {
          if (activeLightbox !== null) {
            this.clearAutoplayTimer();
          } else {
            this.scheduleNextSlide();
          }
        }
      });
    });

    // Trigger optical autofocus-hunt when active slide changes
    effect(() => {
      this.currentIndex();
      const list = this.heroes();
      const phase = this.introPhase();
      if (list.length > 0 && phase === 'revealed') {
        untracked(() => this.triggerFocusPull());
      }
    });
  }

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      this.isTabHidden.set(document.visibilityState === 'hidden');
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private startIntroSequence(): void {
    if (!this.config.HERO_INTRO_NAME || this.prefersReducedMotion()) {
      this.revealHero();
      return;
    }

    this.introPhase.set('intro');
    this.introTimer = setTimeout(() => {
      this.ngZone.run(() => {
        this.revealHero();
      });
    }, 2500);
  }

  private revealHero(): void {
    this.introPhase.set('revealed');
    this.isHovered.set(false);
    this.isDragging.set(false);
    this.slideProgress.set(0);
    this.triggerFocusPull();
    this.cdr.markForCheck();
    this.scheduleNextSlide();
  }

  private preloadAllHeroes(list: Photo[]): void {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth <= 768;

    this.prefetchedIndices.update(() => {
      const all = new Set<number>();
      for (let i = 0; i < list.length; i++) all.add(i);
      return all;
    });

    list.forEach((slide, idx) => {
      const url = isMobile && slide.mobilePath ? slide.mobilePath : slide.path;
      if (!url) {
        this.markSlideLoaded(idx);
        return;
      }
      if (this.preloadedUrls.has(url)) {
        this.markSlideLoaded(idx);
        return;
      }
      this.preloadedUrls.add(url);

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => this.markSlideLoaded(idx));
        } else {
          this.markSlideLoaded(idx);
        }
      };
      img.onerror = () => {
        this.markSlideLoaded(idx);
      };
      img.src = url;
      if (img.complete) {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => this.markSlideLoaded(idx));
        } else {
          this.markSlideLoaded(idx);
        }
      }
    });
  }

  private markSlideLoaded(idx: number): void {
    this.ngZone.run(() => {
      this.loadedSlideIndices.update((set) => {
        if (set.has(idx)) return set;
        const next = new Set(set);
        next.add(idx);
        return next;
      });
      this.cdr.markForCheck();
    });
  }

  onSlideLoaded(idx: number): void {
    this.markSlideLoaded(idx);
  }

  private clearAutoplayTimer(): void {
    if (this.autoplayTimer !== null) {
      clearTimeout(this.autoplayTimer);
      this.autoplayTimer = null;
    }
    if (this.progressRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.progressRafId);
      this.progressRafId = null;
    }
  }

  private scheduleNextSlide(): void {
    this.clearAutoplayTimer();
    this.slideProgress.set(0);

    if (this.isPaused()) {
      return;
    }

    const duration = this.config.HERO_AUTOPLAY_MS;
    if (!duration || duration <= 0) return;

    this.slideStartTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    this.autoplayTimer = setTimeout(() => {
      this.ngZone.run(() => {
        this.onAutoplayTick();
      });
    }, duration);

    this.startProgressLoop(duration);
  }

  private startProgressLoop(duration: number): void {
    if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return;

    const step = (now: number) => {
      if (this.isPaused() || this.autoplayTimer === null) return;
      const elapsed = Math.max(0, now - this.slideStartTime);
      this.ngZone.run(() => {
        this.slideProgress.set(Math.min(1, elapsed / duration));
      });
      if (elapsed < duration) {
        this.progressRafId = requestAnimationFrame(step);
      }
    };

    this.progressRafId = requestAnimationFrame(step);
  }

  private onAutoplayTick(): void {
    if (this.isPaused()) {
      this.clearAutoplayTimer();
      return;
    }

    const list = this.heroes();
    if (list.length <= 1) return;

    const nextIdx = (this.currentIndex() + 1) % list.length;
    if (!this.loadedSlideIndices().has(nextIdx)) {
      this.autoplayTimer = setTimeout(() => {
        this.ngZone.run(() => this.onAutoplayTick());
      }, 100);
      return;
    }

    this.advanceSlide(1);
  }

  advanceSlide(delta: number): void {
    const list = this.heroes();
    if (list.length <= 1) return;

    const nextIdx = (this.currentIndex() + delta + list.length) % list.length;
    this.isDragging.set(false);
    this.dragDeltaX.set(0);
    this.photoService.setHeroIndex(nextIdx);
    this.slideGeneration.update((g) => g + 1);
    this.cdr.markForCheck();
    this.scheduleNextSlide();
  }

  goToSlide(index: number): void {
    const list = this.heroes();
    if (list.length === 0) return;

    this.isDragging.set(false);
    this.dragDeltaX.set(0);
    this.photoService.setHeroIndex(index);
    this.slideGeneration.update((g) => g + 1);
    this.cdr.markForCheck();
    this.scheduleNextSlide();
  }

  nextSlide(): void {
    this.advanceSlide(1);
  }

  prevSlide(): void {
    this.advanceSlide(-1);
  }

  togglePlayPause(): void {
    this.isUserPaused.update((p) => !p);
    this.cdr.markForCheck();
    if (this.isUserPaused()) {
      this.clearAutoplayTimer();
      this.slideProgress.set(0);
    } else {
      this.scheduleNextSlide();
    }
  }

  private onVisibilityChange(): void {
    if (typeof document === 'undefined') return;
    const hidden = document.visibilityState === 'hidden';
    this.ngZone.run(() => {
      this.isTabHidden.set(hidden);
      if (hidden) {
        this.clearAutoplayTimer();
      } else {
        this.isDragging.set(false);
        this.scheduleNextSlide();
      }
      this.cdr.markForCheck();
    });
  }

  /* Hover Pause / Resume (mouse pointer only so mobile touch never gets stuck) */
  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse') {
      this.isHovered.set(true);
      this.clearAutoplayTimer();
      this.slideProgress.set(0);
    }
  }

  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'mouse' || this.isHovered()) {
      this.isHovered.set(false);
      this.scheduleNextSlide();
    }
  }

  /* Pointer Swipe & Mouse Drag (50px threshold) */
  onPointerDown(event: PointerEvent): void {
    if (!this.config.ENABLE_HERO_SWIPE || this.introPhase() !== 'revealed') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, .hero-specs-card, .hero-controls')) {
      return;
    }

    this.activePointerId = event.pointerId;
    this.swipeStartX = event.clientX;
    this.swipeStartY = event.clientY;
    this.isDragging.set(true);
    this.dragDeltaX.set(0);
    this.clearAutoplayTimer();
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDragging() || event.pointerId !== this.activePointerId) return;
    const dx = event.clientX - this.swipeStartX;
    const dy = event.clientY - this.swipeStartY;

    if (Math.abs(dx) > Math.abs(dy)) {
      const clamped = Math.max(-48, Math.min(48, dx * 0.18));
      this.dragDeltaX.set(clamped);
    }
  }

  @HostListener('window:pointerup', ['$event'])
  onWindowPointerUp(event: PointerEvent): void {
    if (!this.isDragging()) return;
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) return;

    const dx = event.clientX - this.swipeStartX;
    const dy = event.clientY - this.swipeStartY;

    this.isDragging.set(false);
    this.dragDeltaX.set(0);
    this.activePointerId = null;

    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        this.nextSlide();
      } else {
        this.prevSlide();
      }
    } else {
      this.scheduleNextSlide();
    }
  }

  @HostListener('window:pointercancel')
  onWindowPointerCancel(): void {
    if (!this.isDragging()) return;
    this.isDragging.set(false);
    this.dragDeltaX.set(0);
    this.activePointerId = null;
    this.scheduleNextSlide();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.introPhase() !== 'revealed') return;
    if (this.photoService.activePhoto() !== null) return;

    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName)) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.nextSlide();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prevSlide();
    }
  }

  triggerFocusPull(): void {
    if (!this.config.ENABLE_VIEWFINDER || this.prefersReducedMotion()) {
      this.isFocusHunting.set(false);
      this.isFocusLocked.set(true);
      return;
    }

    if (this.focusTimer) clearTimeout(this.focusTimer);

    this.isFocusHunting.set(true);
    this.isFocusLocked.set(false);

    this.focusTimer = setTimeout(() => {
      this.ngZone.run(() => {
        this.isFocusHunting.set(false);
        this.isFocusLocked.set(true);
        this.cdr.markForCheck();
      });
    }, 550);
  }

  scrollTo(target: string): void {
    this.scrollService.scrollTo(target);
  }

  onHover(enter: boolean, label: string = 'EXPLORE'): void {
    if (enter) {
      this.cursorService.setMode('pointer', label);
    } else {
      this.cursorService.reset();
    }
  }

  openFeatured(): void {
    const photo = this.currentSlide();
    if (photo) {
      this.photoService.openLightbox(photo);
    }
  }

  padTwo(n: number): string {
    return n < 10 ? `0${n}` : `${n}`;
  }

  ngOnDestroy(): void {
    if (this.introTimer) clearTimeout(this.introTimer);
    if (this.focusTimer) clearTimeout(this.focusTimer);
    this.clearAutoplayTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
  }
}
