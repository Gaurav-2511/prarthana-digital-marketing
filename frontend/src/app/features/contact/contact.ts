
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  ContactPageContentApi,
  ContactPageContentResponse,
} from '../../core/services/contact-page-content-api';
import { EnquiryApi, EnquiryRequest } from '../../core/services/enquiry-api';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact implements OnInit {
  private readonly contactPageContentApi = inject(ContactPageContentApi);
  private readonly enquiryApi = inject(EnquiryApi);

  contactContent = signal<ContactPageContentResponse | null>(null);
  contentState = signal<'loading' | 'loaded' | 'unavailable' | 'error'>('loading');
  contentLoadErrorMessage = signal('');
  isSubmitting = signal(false);
  successMessage = signal('');
  errorMessage = signal('');
  private contentRequestInFlight = false;

  whatsappUrl = computed(() => {
    const content = this.contactContent();
    const number = content?.whatsappNumber?.trim() ?? '';
    const buttonText = content?.whatsappButtonText?.trim() ?? '';
    const message = content?.whatsappDefaultMessage?.trim() ?? '';

    if (
      !content?.whatsappEnabled ||
      !/^[0-9]{7,15}$/.test(number) ||
      !buttonText ||
      !message
    ) {
      return null;
    }

    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  });

  form: EnquiryRequest = {
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  };

  ngOnInit(): void {
    this.loadContactContent();
  }

  retryContentLoad(): void {
    this.loadContactContent();
  }

  hasText(value: string | null | undefined): boolean {
    return !!value?.trim();
  }

  phoneHref(value: string | null): string | null {
    const phone = value?.trim().replace(/[^0-9+]/g, '') ?? '';
    return /\d/.test(phone) ? `tel:${phone}` : null;
  }

  emailHref(value: string | null): string | null {
    const email = value?.trim();
    return email ? `mailto:${email}` : null;
  }

  onSubmit(enquiryForm: NgForm): void {
    if (this.isSubmitting()) {
      return;
    }

    this.successMessage.set('');
    this.errorMessage.set('');

    const request: EnquiryRequest = {
      name: this.form.name.trim(),
      email: this.form.email.trim(),
      phone: this.form.phone.trim(),
      subject: this.form.subject.trim(),
      message: this.form.message.trim(),
    };

    if (
      !request.name ||
      !request.email ||
      !request.phone ||
      !request.subject ||
      !request.message
    ) {
      this.errorMessage.set('Please fill in all required fields.');
      return;
    }

    this.isSubmitting.set(true);

    this.enquiryApi.createEnquiry(request).subscribe({
      next: () => {
        this.successMessage.set(
          'Thank you! Your enquiry has been submitted successfully. We will get back to you soon.'
        );

        this.form = {
          name: '',
          email: '',
          phone: '',
          subject: '',
          message: '',
        };

        enquiryForm.resetForm(this.form);
        this.isSubmitting.set(false);
      },
      error: (error) => {
        this.errorMessage.set(
          error?.error?.message ||
            'Something went wrong. Please try again or contact us on WhatsApp.'
        );
        this.isSubmitting.set(false);
      },
    });
  }

  private loadContactContent(): void {
    if (this.contentRequestInFlight) {
      return;
    }

    this.contentRequestInFlight = true;
    this.contentState.set('loading');
    this.contentLoadErrorMessage.set('');
    this.contactPageContentApi.getPublishedContent().subscribe({
      next: (content) => {
        this.contactContent.set(content);
        this.contentState.set('loaded');
        this.contentRequestInFlight = false;
      },
      error: (error) => {
        this.contactContent.set(null);
        this.contentRequestInFlight = false;

        if (error.status === 404) {
          this.contentState.set('unavailable');
          return;
        }

        console.error('Failed to load Contact page content:', error);
        this.contentLoadErrorMessage.set(
          'We could not load the contact page. Please try again.'
        );
        this.contentState.set('error');
      },
    });
  }
}
