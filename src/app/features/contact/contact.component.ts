import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CursorService } from '../../core/services/cursor.service';
import { KolamAccentComponent } from '../../shared/components/kolam/kolam-accent.component';
import { TitleRevealDirective } from '../../shared/directives/title-reveal.directive';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, KolamAccentComponent, TitleRevealDirective],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.scss']
})
export class ContactComponent {
  protected cursorService = inject(CursorService);

  readonly email = 'gururaja1701@gmail.com';
  readonly instagram = 'raja.raw.captures';
  readonly copied = signal<boolean>(false);

  formData = {
    name: '',
    email: '',
    projectType: 'Fine Art Print / Assignment',
    message: ''
  };

  copyEmail(): void {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(this.email).then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2500);
      });
    }
  }

  onSubmit(): void {
    const subject = encodeURIComponent(`[Inquiry] ${this.formData.projectType} — from ${this.formData.name || 'Client'}`);
    const body = encodeURIComponent(
      `Hello Rajaguru,\n\nName: ${this.formData.name}\nEmail: ${this.formData.email}\nProject Type: ${this.formData.projectType}\n\nMessage:\n${this.formData.message}\n`
    );
    window.location.href = `mailto:${this.email}?subject=${subject}&body=${body}`;
  }

  onHover(enter: boolean): void {
    if (enter) {
      this.cursorService.setMode('pointer');
    } else {
      this.cursorService.reset();
    }
  }
}
