import { Component, inject, OnInit, AfterViewInit, OnDestroy, ElementRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';
import { CursorService } from '../../../core/services/cursor.service';
import { ScrollService } from '../../../core/services/scroll.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, AfterViewInit, OnDestroy {
  protected themeService = inject(ThemeService);
  protected cursorService = inject(CursorService);
  private scrollService = inject(ScrollService);
  private el = inject(ElementRef);

  readonly isScrolled = signal<boolean>(false);
  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly currentTime = signal<string>('');

  private timeInterval: any = null;

  ngOnInit(): void {
    this.updateIstTime();
    this.timeInterval = setInterval(() => this.updateIstTime(), 1000);

    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.handleScroll, { passive: true });
      window.addEventListener('resize', this.syncHeaderHeight, { passive: true });
    }
  }

  ngAfterViewInit(): void {
    this.syncHeaderHeight();
  }

  private syncHeaderHeight = (): void => {
    if (typeof document === 'undefined') return;
    const headerEl = this.el.nativeElement.querySelector('.site-header') as HTMLElement | null;
    if (headerEl) {
      const h = Math.ceil(headerEl.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--header-h', `${h}px`);
      }
    }
  };

  private handleScroll = (): void => {
    this.isScrolled.set(window.scrollY > 40);
    this.syncHeaderHeight();
  };

  private updateIstTime(): void {
    const now = new Date();
    // India Standard Time format (UTC+5:30)
    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    };
    try {
      this.currentTime.set(new Intl.DateTimeFormat('en-US', options).format(now));
    } catch {
      this.currentTime.set(now.toLocaleTimeString());
    }
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((v) => !v);
  }

  navigateTo(target: string): void {
    this.isMobileMenuOpen.set(false);
    this.scrollService.scrollTo(target);
  }

  onHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }

  ngOnDestroy(): void {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.handleScroll);
      window.removeEventListener('resize', this.syncHeaderHeight);
    }
  }
}
