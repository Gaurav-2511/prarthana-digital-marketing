
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { EnquiryApi, EnquiryItem } from '../../../core/services/enquiry-api';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-enquiry-management',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './enquiry-management.html',
  styleUrl: './enquiry-management.scss',
})
export class EnquiryManagement implements OnInit {
  private readonly enquiryApi = inject(EnquiryApi);
  private readonly injector = inject(Injector);

  enquiries = signal<EnquiryItem[]>([]);
  hasLoadError = signal(false);
  isLoading = signal(true);
  errorMessage = signal('');
  successMessage = signal('');
  updatingId = signal<number | null>(null);
  deletingId = signal<number | null>(null);
  selectedEnquiry = signal<EnquiryItem | null>(null);
  pendingReadIds = signal<ReadonlySet<number>>(new Set());
  readError = signal('');

  @ViewChild('detailsDialog') private detailsDialog?: ElementRef<HTMLElement>;

  private returnFocusTo: HTMLElement | null = null;

  ngOnInit(): void {
    this.loadEnquiries();
  }

  loadEnquiries(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.hasLoadError.set(false);

    this.enquiryApi.getAllEnquiries().subscribe({
      next: (data) => {
        this.enquiries.set(data);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(
          error?.error?.message || 'Unable to load enquiries. Please try again.'
        );
        this.hasLoadError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  openDetails(enquiry: EnquiryItem, trigger: HTMLElement): void {
    this.returnFocusTo = trigger;
    this.selectedEnquiry.set(enquiry);
    this.readError.set('');
    afterNextRender(
      () => this.detailsDialog?.nativeElement.focus(),
      { injector: this.injector }
    );

    if (enquiry.readAt === null) {
      this.markEnquiryAsRead(enquiry);
    }
  }

  closeDetails(): void {
    this.selectedEnquiry.set(null);
    this.readError.set('');
    const trigger = this.returnFocusTo;
    afterNextRender(
      () => {
        if (trigger?.isConnected) {
          trigger.focus();
        }
      },
      { injector: this.injector }
    );
  }

  handleModalKeydown(event: KeyboardEvent): void {
    const modal = event.currentTarget;
    if (!(modal instanceof HTMLElement)) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeDetails();
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    const focusableElements = modal.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    const first = focusableElements.item(0);
    const last = focusableElements.item(focusableElements.length - 1);

    if (!first || !last) {
      event.preventDefault();
      modal.focus();
    } else if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === modal)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  retryMarkAsRead(): void {
    const enquiry = this.selectedEnquiry();
    if (enquiry) {
      this.markEnquiryAsRead(enquiry);
    }
  }

  isMarkingRead(enquiryId: number): boolean {
    return this.pendingReadIds().has(enquiryId);
  }

  private markEnquiryAsRead(enquiry: EnquiryItem): void {
    if (enquiry.readAt !== null || this.pendingReadIds().has(enquiry.id)) {
      return;
    }

    this.pendingReadIds.update((ids) => new Set(ids).add(enquiry.id));
    this.readError.set('');

    this.enquiryApi.markEnquiryAsRead(enquiry.id).subscribe({
      next: (updatedEnquiry) => {
        this.enquiries.update((items) =>
          items.map((item) =>
            item.id === updatedEnquiry.id ? updatedEnquiry : item
          )
        );
        if (this.selectedEnquiry()?.id === updatedEnquiry.id) {
          this.selectedEnquiry.set(updatedEnquiry);
        }
        this.pendingReadIds.update((ids) => {
          const next = new Set(ids);
          next.delete(updatedEnquiry.id);
          return next;
        });
      },
      error: (error) => {
        this.pendingReadIds.update((ids) => {
          const next = new Set(ids);
          next.delete(enquiry.id);
          return next;
        });
        if (this.selectedEnquiry()?.id === enquiry.id) {
          this.readError.set(
            error?.error?.message || 'Unable to mark this enquiry as read. Please retry.'
          );
        }
      },
    });
  }

  updateStatus(enquiry: EnquiryItem, status: EnquiryItem['status']): void {
    if (enquiry.status === status || this.updatingId() !== null) {
      return;
    }

    this.successMessage.set('');
    this.errorMessage.set('');
    this.updatingId.set(enquiry.id);

    this.enquiryApi.updateEnquiryStatus(enquiry.id, { status }).subscribe({
      next: (updatedEnquiry) => {
        this.enquiries.update((items) =>
          items.map((item) =>
            item.id === updatedEnquiry.id ? updatedEnquiry : item
          )
        );
        this.successMessage.set('Enquiry status updated successfully.');
        this.updatingId.set(null);
      },
      error: (error) => {
        this.errorMessage.set(
          error?.error?.message || 'Unable to update enquiry status.'
        );
        this.updatingId.set(null);
      },
    });
  }

  deleteEnquiry(enquiry: EnquiryItem): void {
    const confirmed = window.confirm(
      `Are you sure you want to delete the enquiry from ${enquiry.name}?`
    );

    if (!confirmed || this.deletingId() !== null) {
      return;
    }

    this.successMessage.set('');
    this.errorMessage.set('');
    this.deletingId.set(enquiry.id);

    this.enquiryApi.deleteEnquiry(enquiry.id).subscribe({
      next: () => {
        this.enquiries.update((items) =>
          items.filter((item) => item.id !== enquiry.id)
        );
        this.successMessage.set('Enquiry deleted successfully.');
        this.deletingId.set(null);
      },
      error: (error) => {
        this.errorMessage.set(
          error?.error?.message || 'Unable to delete enquiry.'
        );
        this.deletingId.set(null);
      },
    });
  }

  getStatusLabel(status: EnquiryItem['status']): string {
    switch (status) {
      case 'NEW':
        return 'New';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'RESOLVED':
        return 'Resolved';
      default:
        return status;
    }
  }
}
