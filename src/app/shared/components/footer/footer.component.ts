import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollService } from '../../../core/services/scroll.service';
import { CursorService } from '../../../core/services/cursor.service';
import { KolamAccentComponent } from '../kolam/kolam-accent.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, KolamAccentComponent],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  private scrollService = inject(ScrollService);
  protected cursorService = inject(CursorService);

  readonly currentYear = new Date().getFullYear();

  scrollToTop(): void {
    this.scrollService.scrollTo('#hero');
  }

  onHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }
}
