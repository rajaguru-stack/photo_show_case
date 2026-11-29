import { Component, HostListener, inject, OnInit, OnDestroy, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { CursorService } from '../../../core/services/cursor.service';
import { CAMERA_DARKROOM_CONFIG } from '../../../core/config/camera-darkroom.config';

@Component({
  selector: 'app-cursor',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cursor.component.html',
  styleUrls: ['./cursor.component.scss']
})
export class CursorComponent implements OnInit, OnDestroy {
  protected cursorService = inject(CursorService);
  private platformId = inject(PLATFORM_ID);
  readonly config = CAMERA_DARKROOM_CONFIG;

  // Single truth position for mouse pointer
  private pointerX = -100;
  private pointerY = -100;

  // Target coordinates for magnetic snaps
  private targetX = -100;
  private targetY = -100;

  // Smooth lerped coordinates for the reticle
  private reticleX = -100;
  private reticleY = -100;

  private isOverTextInput = false;
  private rafId: number | null = null;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId) && !this.cursorService.isTouchDevice()) {
      const render = () => {
        // Fast lerp factor (0.30) for reticle
        this.reticleX += (this.targetX - this.reticleX) * 0.30;
        this.reticleY += (this.targetY - this.reticleY) * 0.30;

        const reticle = document.getElementById('cursor-reticle');
        if (reticle) {
          reticle.style.transform = `translate3d(${this.reticleX}px, ${this.reticleY}px, 0) translate(-50%, -50%)`;
        }

        const dot = document.getElementById('cursor-dot');
        if (dot) {
          // Dot follows pointer instantly
          dot.style.transform = `translate3d(${this.pointerX}px, ${this.pointerY}px, 0) translate(-50%, -50%)`;
        }

        this.rafId = requestAnimationFrame(render);
      };
      this.rafId = requestAnimationFrame(render);
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (this.cursorService.isTouchDevice()) return;

    this.pointerX = event.clientX;
    this.pointerY = event.clientY;

    const target = event.target as HTMLElement | null;

    // Hide custom cursor over text inputs & textareas
    const isInput = !!target?.closest('input, textarea, select, [contenteditable="true"]');
    if (isInput) {
      if (!this.isOverTextInput) {
        this.isOverTextInput = true;
        this.cursorService.hide();
      }
      return;
    } else if (this.isOverTextInput) {
      this.isOverTextInput = false;
      this.cursorService.show();
    }

    // Lock ONLY onto gallery photos, buttons, links and chips
    const interactiveEl = target?.closest('button, a, .filter-chip, .switcher-pill, .btn') as HTMLElement | null;

    if (interactiveEl) {
      const rect = interactiveEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      // 35% magnetic pull toward center of button/link
      this.targetX = centerX + (this.pointerX - centerX) * 0.45;
      this.targetY = centerY + (this.pointerY - centerY) * 0.45;
    } else {
      this.targetX = this.pointerX;
      this.targetY = this.pointerY;
    }

    this.cursorService.updatePosition(this.pointerX, this.pointerY);
  }

  @HostListener('window:mouseleave')
  onMouseLeave(): void {
    this.cursorService.hide();
  }

  ngOnDestroy(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }
  }
}
