import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  inject,
  signal,
  computed,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PhotoService } from '../../core/services/photo.service';
import { CursorService } from '../../core/services/cursor.service';
import { Photo } from '../../core/models/photo.model';
import { CAMERA_DARKROOM_CONFIG } from '../../core/config/camera-darkroom.config';
import { TitleRevealDirective } from '../../shared/directives/title-reveal.directive';

export type FilmViewMode = 'filmstrip' | 'contact-sheet';

@Component({
  selector: 'app-filmstrip',
  standalone: true,
  imports: [CommonModule, TitleRevealDirective],
  templateUrl: './filmstrip.component.html',
  styleUrls: ['./filmstrip.component.scss']
})
export class FilmstripComponent implements OnInit, OnDestroy {
  protected photoService = inject(PhotoService);
  protected cursorService = inject(CursorService);
  private el = inject(ElementRef);

  readonly config = CAMERA_DARKROOM_CONFIG;
  readonly viewMode = signal<FilmViewMode>('filmstrip');
  readonly scrollProgress = signal<number>(0);

  // Favourite photos to receive hand-drawn grease pencil selection circles on the contact sheet
  readonly favouritePhotoIds = computed(() => {
    const photos = this.photoService.allPhotos();
    // Top landscape candidates, golden hour shots, and select portraits
    const faves = new Set<string>();
    // Add heroes
    this.photoService.heroPhotos().forEach(p => faves.add(p.id));
    // Add golden hour and dusk selections
    photos.filter(p => p.timeMood === 'golden-hour' || p.category === 'portrait').slice(0, 5).forEach(p => faves.add(p.id));
    return faves;
  });

  @ViewChild('filmTrack') filmTrackRef?: ElementRef<HTMLDivElement>;

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.viewMode() !== 'filmstrip') return;
    this.calculateScrollPosition();
  }

  ngOnInit(): void {}

  private calculateScrollPosition(): void {
    const section = this.el.nativeElement as HTMLElement;
    const rect = section.getBoundingClientRect();
    const windowHeight = window.innerHeight || 800;

    // When section enters the viewport to when it leaves
    const totalDist = rect.height + windowHeight;
    const currentDist = windowHeight - rect.top;
    const progress = Math.max(0, Math.min(1, currentDist / totalDist));
    this.scrollProgress.set(progress);
  }

  setViewMode(mode: FilmViewMode): void {
    this.viewMode.set(mode);
    if (mode === 'filmstrip') {
      setTimeout(() => this.calculateScrollPosition(), 50);
    }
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

  onHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }

  ngOnDestroy(): void {}
}

