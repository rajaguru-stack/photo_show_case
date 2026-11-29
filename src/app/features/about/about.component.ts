import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CursorService } from '../../core/services/cursor.service';
import { ScrollService } from '../../core/services/scroll.service';
import { PhotoService } from '../../core/services/photo.service';
import { KolamAccentComponent } from '../../shared/components/kolam/kolam-accent.component';
import { TitleRevealDirective } from '../../shared/directives/title-reveal.directive';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, KolamAccentComponent, TitleRevealDirective],
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent {
  protected cursorService = inject(CursorService);
  private scrollService = inject(ScrollService);
  protected photoService = inject(PhotoService);

  readonly portraitPhoto = computed(() => {
    const photos = this.photoService.allPhotos();
    return (
      photos.find((p) => p.filename === 'img_20261004_194934472.webp') ||
      photos.find((p) => p.orientation === 'portrait') ||
      photos[0] ||
      null
    );
  });

  readonly gearList = [
    { name: 'Nothing Phone (4a)', role: '50MP OIS Primary Sensor / Mobile Street' },
    { name: 'Sony Alpha 7R V', role: '61MP Studio & High-Res Landscape Body' },
    { name: 'Leica M11', role: 'Street & Documentary Rangefinder' },
    { name: 'FE 85mm F1.4 GM II', role: 'Fine-Art Portrait Prime' },
    { name: 'FE 16-35mm F2.8 GM', role: 'Ultra-Wide Landscape Glass' },
    { name: 'Ultra-Fast RAW Pipeline', role: 'Lightroom & Sharp WebP Engine' }
  ];

  readonly milestones = [
    { number: '08+', label: 'Years of Visual Storytelling' },
    { number: '16+', label: 'Expeditions & Regions' },
    { number: '45+', label: 'Collector Print Editions' },
    { number: '100%', label: 'Raw Passion & Authentic Vision' }
  ];

  scrollTo(target: string): void {
    this.scrollService.scrollTo(target);
  }

  openPortrait(): void {
    const photo = this.portraitPhoto();
    if (photo) {
      this.photoService.openLightbox(photo);
    }
  }

  onHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }
}
