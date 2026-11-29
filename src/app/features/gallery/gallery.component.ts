import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  HostListener,
  inject,
  signal,
  effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PhotoService } from '../../core/services/photo.service';
import { CursorService } from '../../core/services/cursor.service';
import { Photo } from '../../core/models/photo.model';
import { CAMERA_DARKROOM_CONFIG } from '../../core/config/camera-darkroom.config';
import { KolamAccentComponent } from '../../shared/components/kolam/kolam-accent.component';
import { TitleRevealDirective } from '../../shared/directives/title-reveal.directive';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, KolamAccentComponent, TitleRevealDirective],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.scss']
})
export class GalleryComponent implements OnInit, AfterViewInit, OnDestroy {
  protected photoService = inject(PhotoService);
  protected cursorService = inject(CursorService);
  private el = inject(ElementRef);

  readonly config = CAMERA_DARKROOM_CONFIG;
  readonly loadedImages = signal<Record<string, boolean>>({});
  readonly developedPhotos = signal<Record<string, boolean>>({});

  private observer: IntersectionObserver | null = null;

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (!this.config.ENABLE_PARALLAX) return;
    const section = this.el.nativeElement as HTMLElement;
    const rect = section.getBoundingClientRect();
    const windowH = window.innerHeight || 800;
    if (rect.top < windowH && rect.bottom > 0) {
      const offset = (windowH - rect.top) * 0.08;
      section.style.setProperty('--parallax-offset', `${offset}px`);
    }
  }

  constructor() {
    // Whenever category changes, re-observe newly rendered cards
    effect(() => {
      this.photoService.selectedCategory();
      setTimeout(() => this.observeCards(), 100);
    });
  }

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.observeCards();
  }

  private observeCards(): void {
    if (!this.config.ENABLE_DARKROOM_DEVELOP) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    if (!this.observer) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('data-id');
              if (id) {
                this.developedPhotos.update((map) => ({ ...map, [id]: true }));
                this.observer?.unobserve(entry.target);
              }
            }
          });
        },
        { rootMargin: '60px 0px', threshold: 0.15 }
      );
    }

    const cards = this.el.nativeElement.querySelectorAll('.photo-card:not([data-observed="true"])');
    cards.forEach((card: HTMLElement) => {
      card.setAttribute('data-observed', 'true');
      this.observer?.observe(card);
    });
  }

  onPhotoClick(photo: Photo): void {
    this.photoService.openLightbox(photo);
  }

  onPhotoHover(enter: boolean, photo?: Photo): void {
    if (enter && photo) {
      this.cursorService.setMode('photo', 'VIEW', photo);
    } else {
      this.cursorService.reset();
    }
  }

  onChipHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }

  onImageLoad(id: string): void {
    this.loadedImages.update((map) => ({ ...map, [id]: true }));
  }

  getCategoryCount(category: string): number {
    const all = this.photoService.allPhotos();
    if (category === 'all') return all.length;
    const cat = category.toLowerCase();
    return all.filter((p) => {
      const matchCat = p.category?.toLowerCase() === cat;
      const matchOrient = p.orientation?.toLowerCase() === cat;
      const matchMood = p.timeMood?.toLowerCase() === cat;
      const matchTags = p.tags?.some((t) => t.toLowerCase() === cat);
      return matchCat || matchOrient || matchMood || matchTags;
    }).length;
  }

  getCategoryLabel(category: string): string {
    switch (category.toLowerCase()) {
      case 'all':
        return 'ALL ARCHIVES';
      case 'landscape':
        return 'LANDSCAPES';
      case 'portrait':
        return 'PORTRAITS';
      case 'golden-hour':
        return 'GOLDEN HOUR';
      case 'dusk-night':
        return 'DUSK & NIGHT';
      default:
        return category.toUpperCase();
    }
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
