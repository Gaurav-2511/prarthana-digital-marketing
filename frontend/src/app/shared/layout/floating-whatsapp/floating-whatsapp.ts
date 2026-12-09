
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ContactPageContentApi,
  ContactPageContentResponse,
} from '../../../core/services/contact-page-content-api';

@Component({
  selector: 'app-floating-whatsapp',
  standalone: true,
  imports: [],
  templateUrl: './floating-whatsapp.html',
  styleUrl: './floating-whatsapp.scss',
})
export class FloatingWhatsapp implements OnInit {
  private readonly contactPageContentApi = inject(ContactPageContentApi);
  private readonly destroyRef = inject(DestroyRef);

  private readonly contactContent =
    signal<ContactPageContentResponse | null>(null);

  readonly whatsappLink = computed(() => {
    const content = this.contactContent();
    const number = content?.whatsappNumber?.trim() ?? '';
    const message = content?.whatsappDefaultMessage?.trim() ?? '';

    if (
      content?.whatsappEnabled !== true ||
      !/^[0-9]{7,15}$/.test(number) ||
      !message
    ) {
      return null;
    }

    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  });

  ngOnInit(): void {
    this.contactPageContentApi
      .getPublishedContent()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (content) => this.contactContent.set(content),
        error: (error) => {
          this.contactContent.set(null);

          if (error?.status !== 404) {
            console.error(
              'Failed to load Contact page content for WhatsApp:',
              error,
            );
          }
        },
      });
  }
}
