import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Photo, PhotosManifest } from '../models/photo.model';
import { catchError, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PhotoService {
  private http = inject(HttpClient);

  readonly allPhotos = signal<Photo[]>([]);
  readonly heroPhotos = signal<Photo[]>([]);
  readonly categories = signal<string[]>(['all', 'landscape', 'portrait', 'golden-hour', 'dusk-night']);
  readonly selectedCategory = signal<string>('all');
  readonly activePhoto = signal<Photo | null>(null);
  readonly isLoading = signal<boolean>(true);

  // Active Hero Slide Index (cycles through hero slides)
  readonly activeHeroIndex = signal<number>(0);

  readonly filteredPhotos = computed(() => {
    const category = this.selectedCategory().toLowerCase();
    const photos = this.allPhotos();
    if (category === 'all') {
      return photos;
    }
    return photos.filter((p) => {
      const matchCat = p.category?.toLowerCase() === category;
      const matchOrient = p.orientation?.toLowerCase() === category;
      const matchMood = p.timeMood?.toLowerCase() === category;
      const matchTags = p.tags?.some((t) => t.toLowerCase() === category);
      return matchCat || matchOrient || matchMood || matchTags;
    });
  });

  readonly featuredPhoto = computed(() => {
    const heroes = this.heroPhotos();
    if (heroes.length > 0) {
      const idx = this.activeHeroIndex() % heroes.length;
      return heroes[idx];
    }
    const photos = this.allPhotos();
    return photos.find((p) => p.orientation === 'landscape') || photos[0] || null;
  });

  /** List currently navigated by the Lightbox (filtered gallery photos, or heroes if a hero-only frame is active) */
  readonly lightboxList = computed(() => {
    const active = this.activePhoto();
    const filtered = this.filteredPhotos();
    if (!active) return filtered;
    if (filtered.some((p) => p.id === active.id)) return filtered;
    const heroes = this.heroPhotos();
    if (heroes.some((p) => p.id === active.id)) return heroes;
    return filtered;
  });

  readonly currentIndex = computed(() => {
    const active = this.activePhoto();
    if (!active) return -1;
    const list = this.lightboxList();
    return list.findIndex((p) => p.id === active.id);
  });

  constructor() {
    this.loadManifest();
  }

  loadManifest(): void {
    this.isLoading.set(true);
    this.http.get<PhotosManifest>('photos.json').pipe(
      catchError(() => this.http.get<PhotosManifest>('assets/photos.json')),
      catchError((err) => {
        console.error('Could not load photos manifest:', err);
        return of(null);
      })
    ).subscribe((manifest) => {
      if (manifest && manifest.photos) {
        const cleanCamera = (cam: string | undefined): string => {
          if (!cam) return '';
          return cam
            .replace(/^Nothing\s+Nothing\s+/i, 'Nothing ')
            .replace(/^([a-zA-Z0-9]+)\s+\1\s+/i, '$1 ')
            .trim();
        };

        const cleanTitle = (title: string | undefined, idx: number, prefix = 'Visual Frame'): string => {
          if (!title || /img[-_]?\d+/i.test(title)) {
            return `${prefix} ${String(idx + 1).padStart(2, '0')}`;
          }
          return title.replace(/img[-_]?\d+/gi, '').trim();
        };

        manifest.photos.forEach((p, idx) => {
          p.title = cleanTitle(p.title, idx, 'Visual Frame');
          if (p.metadata?.camera) {
            p.metadata.camera = cleanCamera(p.metadata.camera);
          }
        });

        this.allPhotos.set(manifest.photos);

        const rawHeroes = manifest.heroes && manifest.heroes.length > 0
          ? manifest.heroes
          : (manifest.heroPhotos && manifest.heroPhotos.length > 0 ? manifest.heroPhotos : []);

        if (rawHeroes.length > 0) {
          rawHeroes.forEach((p, idx) => {
            p.title = cleanTitle(p.title, idx, 'Hero Frame');
            if (p.metadata?.camera) {
              p.metadata.camera = cleanCamera(p.metadata.camera);
            }
          });
          this.heroPhotos.set(rawHeroes);
        } else {
          this.heroPhotos.set(
            manifest.photos.filter((p) => p.isHeroFeatured || p.orientation === 'landscape').slice(0, 5)
          );
        }

        if (manifest.categories && manifest.categories.length > 0) {
          this.categories.set(manifest.categories);
        }
      }
      this.isLoading.set(false);
    });
  }

  setCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  setHeroIndex(index: number): void {
    const heroes = this.heroPhotos();
    if (heroes.length === 0) {
      this.activeHeroIndex.set(0);
      return;
    }
    const normalized = ((index % heroes.length) + heroes.length) % heroes.length;
    this.activeHeroIndex.set(normalized);
  }

  nextHero(): void {
    const heroes = this.heroPhotos();
    if (heroes.length > 0) {
      this.activeHeroIndex.update((i) => (i + 1) % heroes.length);
    }
  }

  prevHero(): void {
    const heroes = this.heroPhotos();
    if (heroes.length > 0) {
      this.activeHeroIndex.update((i) => (i - 1 + heroes.length) % heroes.length);
    }
  }

  openLightbox(photo: Photo): void {
    this.activePhoto.set(photo);
    document.body.style.overflow = 'hidden';
  }

  closeLightbox(): void {
    this.activePhoto.set(null);
    document.body.style.overflow = '';
  }

  nextPhoto(): void {
    const list = this.lightboxList();
    const idx = this.currentIndex();
    if (idx !== -1 && list.length > 0) {
      const nextIdx = (idx + 1) % list.length;
      this.activePhoto.set(list[nextIdx]);
    }
  }

  prevPhoto(): void {
    const list = this.lightboxList();
    const idx = this.currentIndex();
    if (idx !== -1 && list.length > 0) {
      const prevIdx = (idx - 1 + list.length) % list.length;
      this.activePhoto.set(list[prevIdx]);
    }
  }
}
