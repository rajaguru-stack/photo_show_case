import { Component, Input, OnInit, ElementRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CAMERA_DARKROOM_CONFIG } from '../../../core/config/camera-darkroom.config';

@Component({
  selector: 'app-kolam-accent',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './kolam-accent.component.html',
  styleUrls: ['./kolam-accent.component.scss']
})
export class KolamAccentComponent implements OnInit {
  @Input() variant: 'title' | 'corner' | 'footer' | 'mandala' = 'title';
  @Input() size = 260;

  protected config = CAMERA_DARKROOM_CONFIG;
  readonly isDrawn = signal<boolean>(false);
  private el = inject(ElementRef);

  ngOnInit(): void {
    if (!this.config.ENABLE_KOLAM) return;

    if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              this.isDrawn.set(true);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(this.el.nativeElement);
    } else {
      this.isDrawn.set(true);
    }
  }
}

