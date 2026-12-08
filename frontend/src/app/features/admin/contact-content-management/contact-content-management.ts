import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AdminContactPageContentResponse,
  ContactPageContentApi,
  ContactPageContentResponse,
  UpdateContactPageContentRequest,
} from '../../../core/services/contact-page-content-api';

interface ContactContentDraft {
  heroTag: string;
  heroHeading: string;
  heroHeadingAccent: string;
  heroDescription: string;
  phoneNumber: string;
  email: string;
  address: string;
  workingHours: string;
  contactInfoVisible: boolean;
  whatsappNumber: string;
  whatsappButtonText: string;
  whatsappDefaultMessage: string;
  whatsappEnabled: boolean;
  supportingHeading: string;
  supportingDescription: string;
  bottomCtaHeading: string;
  bottomCtaDescription: string;
  bottomCtaButtonText: string;
  bottomCtaVisible: boolean;
  published: boolean;
}

@Component({
  selector: 'app-contact-content-management',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './contact-content-management.html',
  styleUrl: './contact-content-management.scss',
})
export class ContactContentManagement implements OnInit {
  private readonly contactPageContentApi = inject(ContactPageContentApi);
  private readonly router = inject(Router);
  private savedSnapshot: ContactContentDraft | null = null;

  draft = this.emptyDraft();
  isLoading = signal(true);
  isSaving = signal(false);
  isResetting = signal(false);
  hasLoadedContent = signal(false);
  showPreview = signal(false);
  updatedAt = signal<string | null>(null);
  loadErrorMessage = signal('');
  errorMessage = signal('');
  successMessage = signal('');

  ngOnInit(): void {
    this.loadAdminContent();
  }

  isDirty(): boolean {
    return (
      this.savedSnapshot !== null &&
      JSON.stringify(this.draft) !== JSON.stringify(this.savedSnapshot)
    );
  }

  loadAdminContent(): void {
    if (this.isSaving() || this.isResetting()) {
      return;
    }

    this.isLoading.set(true);
    this.loadErrorMessage.set('');
    this.errorMessage.set('');

    this.contactPageContentApi.getAdminContent().subscribe({
      next: (response) => {
        if (!this.applyResponse(response)) {
          this.hasLoadedContent.set(false);
          this.loadErrorMessage.set(
            'Contact page content is missing or incomplete. Please try again.'
          );
        }
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        if (this.handleAuthorizationError(error)) {
          return;
        }
        this.loadErrorMessage.set(
          error.status === 404
            ? 'Contact page content could not be found. Please try again later.'
            : this.serverMessage(error) ||
                'Unable to load Contact page content. Please try again.'
        );
      },
    });
  }

  saveContent(form: NgForm): void {
    if (
      this.isSaving() ||
      this.isResetting() ||
      !this.hasLoadedContent()
    ) {
      return;
    }

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.contactPageContentApi.updateContent(this.toUpdateRequest()).subscribe({
      next: (response) => {
        if (this.applyResponse(response)) {
          this.successMessage.set('Contact page content saved successfully.');
        } else {
          this.errorMessage.set(
            'The server response was incomplete. Your changes remain unsaved.'
          );
        }
        this.isSaving.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.setMutationError(error, 'Unable to save Contact page content.');
      },
    });
  }

  backToDashboard(): void {
    if (this.isSaving() || this.isResetting()) {
      return;
    }

    if (
      this.isDirty() &&
      !window.confirm('Discard your unsaved Contact page changes and leave?')
    ) {
      return;
    }

    void this.router.navigate(['/admin/dashboard']);
  }

  resetToDefaults(): void {
    if (this.isSaving() || this.isResetting()) {
      return;
    }

    const confirmed = window.confirm(
      'Resetting restores all Contact page defaults and sets the page to Published. This will make the Contact page publicly visible.'
    );
    if (!confirmed) {
      return;
    }

    this.isResetting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.contactPageContentApi.resetToDefaults().subscribe({
      next: (response) => {
        if (this.applyResponse(response)) {
          this.successMessage.set(
            'Contact page defaults restored. The page is now published.'
          );
        } else {
          this.errorMessage.set(
            'The server response was incomplete. Reload Contact content before continuing.'
          );
        }
        this.isResetting.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.isResetting.set(false);
        this.setMutationError(error, 'Unable to reset Contact page content.');
      },
    });
  }

  isBusy(): boolean {
    return this.isLoading() || this.isSaving() || this.isResetting();
  }

  togglePreview(): void {
    this.showPreview.update((visible) => !visible);
  }

  private emptyDraft(): ContactContentDraft {
    return {
      heroTag: '',
      heroHeading: '',
      heroHeadingAccent: '',
      heroDescription: '',
      phoneNumber: '',
      email: '',
      address: '',
      workingHours: '',
      contactInfoVisible: false,
      whatsappNumber: '',
      whatsappButtonText: '',
      whatsappDefaultMessage: '',
      whatsappEnabled: false,
      supportingHeading: '',
      supportingDescription: '',
      bottomCtaHeading: '',
      bottomCtaDescription: '',
      bottomCtaButtonText: '',
      bottomCtaVisible: false,
      published: false,
    };
  }

  private applyResponse(
    response: AdminContactPageContentResponse | null | undefined
  ): boolean {
    if (
      !response?.content ||
      !this.hasValidContent(response.content) ||
      typeof response.published !== 'boolean' ||
      typeof response.updatedAt !== 'string' ||
      !response.updatedAt.trim()
    ) {
      return false;
    }

    const content = response.content;
    this.draft = {
      heroTag: content.heroTag ?? '',
      heroHeading: content.heroHeading ?? '',
      heroHeadingAccent: content.heroHeadingAccent ?? '',
      heroDescription: content.heroDescription ?? '',
      phoneNumber: content.phoneNumber ?? '',
      email: content.email ?? '',
      address: content.address ?? '',
      workingHours: content.workingHours ?? '',
      contactInfoVisible: content.contactInfoVisible,
      whatsappNumber: content.whatsappNumber ?? '',
      whatsappButtonText: content.whatsappButtonText ?? '',
      whatsappDefaultMessage: content.whatsappDefaultMessage ?? '',
      whatsappEnabled: content.whatsappEnabled,
      supportingHeading: content.supportingHeading ?? '',
      supportingDescription: content.supportingDescription ?? '',
      bottomCtaHeading: content.bottomCtaHeading ?? '',
      bottomCtaDescription: content.bottomCtaDescription ?? '',
      bottomCtaButtonText: content.bottomCtaButtonText ?? '',
      bottomCtaVisible: content.bottomCtaVisible,
      published: response.published,
    };
    this.savedSnapshot = { ...this.draft };
    this.updatedAt.set(response.updatedAt);
    this.hasLoadedContent.set(true);
    return true;
  }

  private hasValidContent(content: ContactPageContentResponse): boolean {
    const requiredText = [
      content.heroTag,
      content.heroHeading,
      content.heroHeadingAccent,
      content.heroDescription,
      content.supportingHeading,
      content.supportingDescription,
      content.bottomCtaHeading,
      content.bottomCtaDescription,
      content.bottomCtaButtonText,
    ];
    const optionalText = [
      content.phoneNumber,
      content.email,
      content.address,
      content.workingHours,
      content.whatsappNumber,
      content.whatsappButtonText,
      content.whatsappDefaultMessage,
    ];

    return (
      requiredText.every((value) => typeof value === 'string') &&
      optionalText.every(
        (value) => value === null || typeof value === 'string'
      ) &&
      typeof content.contactInfoVisible === 'boolean' &&
      typeof content.whatsappEnabled === 'boolean' &&
      typeof content.bottomCtaVisible === 'boolean'
    );
  }

  private toUpdateRequest(): UpdateContactPageContentRequest {
    return {
      heroTag: this.draft.heroTag.trim(),
      heroHeading: this.draft.heroHeading.trim(),
      heroHeadingAccent: this.draft.heroHeadingAccent.trim(),
      heroDescription: this.draft.heroDescription.trim(),
      phoneNumber: this.trimOptional(this.draft.phoneNumber),
      email: this.trimOptional(this.draft.email),
      address: this.trimOptional(this.draft.address),
      workingHours: this.trimOptional(this.draft.workingHours),
      contactInfoVisible: this.draft.contactInfoVisible,
      whatsappNumber: this.trimOptional(this.draft.whatsappNumber),
      whatsappButtonText: this.trimOptional(this.draft.whatsappButtonText),
      whatsappDefaultMessage: this.trimOptional(
        this.draft.whatsappDefaultMessage
      ),
      whatsappEnabled: this.draft.whatsappEnabled,
      supportingHeading: this.draft.supportingHeading.trim(),
      supportingDescription: this.draft.supportingDescription.trim(),
      bottomCtaHeading: this.draft.bottomCtaHeading.trim(),
      bottomCtaDescription: this.draft.bottomCtaDescription.trim(),
      bottomCtaButtonText: this.draft.bottomCtaButtonText.trim(),
      bottomCtaVisible: this.draft.bottomCtaVisible,
      published: this.draft.published,
    };
  }

  private trimOptional(value: string): string | null {
    return value.trim() || null;
  }

  private setMutationError(error: HttpErrorResponse, fallback: string): void {
    if (this.handleAuthorizationError(error)) {
      return;
    }

    if (error.status === 400) {
      this.errorMessage.set(
        this.serverMessage(error) ||
          'Please review the highlighted fields and try again.'
      );
      return;
    }

    if (error.status === 404) {
      this.errorMessage.set(
        'Contact page content could not be found. Reload the page and try again.'
      );
      return;
    }

    this.errorMessage.set(this.serverMessage(error) || fallback);
  }

  private serverMessage(error: HttpErrorResponse): string | null {
    const message = error.error?.message;
    return typeof message === 'string' && message.trim() ? message : null;
  }

  private handleAuthorizationError(error: HttpErrorResponse): boolean {
    if (error.status !== 401 && error.status !== 403) {
      return false;
    }

    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('admin_username');
    sessionStorage.removeItem('admin_role');
    void this.router.navigate(['/admin/login']);
    return true;
  }
}
