import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PreloaderComponent } from './shared/components/preloader/preloader.component';
import { CursorComponent } from './shared/components/cursor/cursor.component';
import { HeaderComponent } from './shared/components/header/header.component';
import { HeroComponent } from './features/hero/hero.component';
import { GalleryComponent } from './features/gallery/gallery.component';
import { FilmstripComponent } from './features/filmstrip/filmstrip.component';
import { AboutComponent } from './features/about/about.component';
import { ContactComponent } from './features/contact/contact.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { LightboxComponent } from './features/lightbox/lightbox.component';
import { ScrollService } from './core/services/scroll.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    PreloaderComponent,
    CursorComponent,
    HeaderComponent,
    HeroComponent,
    GalleryComponent,
    FilmstripComponent,
    AboutComponent,
    ContactComponent,
    FooterComponent,
    LightboxComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  private scrollService = inject(ScrollService);
  protected themeService = inject(ThemeService); // Eagerly instantiate to apply theme

  readonly isPreloaded = signal<boolean>(false);

  ngOnInit(): void {
    this.scrollService.init();
  }

  onPreloaderLoaded(): void {
    this.isPreloaded.set(true);
  }

  ngOnDestroy(): void {
    this.scrollService.destroy();
  }
}
