import { Injectable, signal } from '@angular/core';
import { Photo } from '../models/photo.model';

export type CursorMode = 'default' | 'pointer' | 'photo' | 'close' | 'drag';

@Injectable({
  providedIn: 'root'
})
export class CursorService {
  readonly position = signal<{ x: number; y: number }>({ x: -100, y: -100 });
  readonly mode = signal<CursorMode>('default');
  readonly label = signal<string>('');
  readonly activePhoto = signal<Photo | null>(null);
  readonly isVisible = signal<boolean>(false);
  readonly isTouchDevice = signal<boolean>(false);

  constructor() {
    if (typeof window !== 'undefined') {
      const isCoarse = window.matchMedia('(pointer: coarse)').matches;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      this.isTouchDevice.set(isCoarse || hasTouch);
    }
  }

  updatePosition(x: number, y: number): void {
    if (this.isTouchDevice()) return;
    this.position.set({ x, y });
    if (!this.isVisible()) {
      this.isVisible.set(true);
    }
  }

  setMode(mode: CursorMode, label: string = '', photo: Photo | null = null): void {
    if (this.isTouchDevice()) return;
    this.mode.set(mode);
    this.label.set(label);
    this.activePhoto.set(photo);
  }

  reset(): void {
    if (this.isTouchDevice()) return;
    this.mode.set('default');
    this.label.set('');
    this.activePhoto.set(null);
  }

  hide(): void {
    this.isVisible.set(false);
  }

  show(): void {
    if (!this.isTouchDevice()) {
      this.isVisible.set(true);
    }
  }
}
