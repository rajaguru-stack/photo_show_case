import { Directive, ElementRef, OnInit, inject } from '@angular/core';
import { CAMERA_DARKROOM_CONFIG } from '../../core/config/camera-darkroom.config';

@Directive({
  selector: '[appTitleReveal]',
  standalone: true
})
export class TitleRevealDirective implements OnInit {
  private el = inject(ElementRef);

  ngOnInit(): void {
    const el = this.el.nativeElement as HTMLElement;
    el.classList.add('section-title-reveal');

    // If feature disabled via config or prefers-reduced-motion, keep normal display
    if (!CAMERA_DARKROOM_CONFIG.ENABLE_TITLE_REVEAL) {
      return;
    }

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
      // 1.5s fallback timeout so title can never stay hidden under any circumstances
      const fallbackTimer = setTimeout(() => {
        el.classList.add('revealing');
      }, 1500);

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              clearTimeout(fallbackTimer);
              el.classList.add('revealing');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );

      observer.observe(el);
    }
  }
}

