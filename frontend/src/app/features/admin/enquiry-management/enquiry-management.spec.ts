import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EnquiryApi,
  EnquiryItem,
} from '../../../core/services/enquiry-api';
import { EnquiryManagement } from './enquiry-management';

const unreadEnquiry: EnquiryItem = {
  id: 11,
  name: 'Unread Customer',
  email: 'unread@example.test',
  phone: '+1 555 123 4567',
  subject: 'Unread subject',
  message: 'A complete private enquiry message.',
  status: 'NEW',
  readAt: null,
  createdAt: '2026-12-10T12:30:00',
  updatedAt: '2026-12-10T12:30:00',
};

const readEnquiry: EnquiryItem = {
  ...unreadEnquiry,
  id: 12,
  name: 'Read Customer',
  email: 'read@example.test',
  message: 'This enquiry was already read.',
  readAt: '2026-12-10T13:00:00',
};

function createEnquiryApiMock() {
  return {
    getAllEnquiries: vi.fn().mockReturnValue(of([unreadEnquiry, readEnquiry])),
    markEnquiryAsRead: vi
      .fn()
      .mockReturnValue(of({ ...unreadEnquiry, readAt: '2026-12-10T14:00:00' })),
    updateEnquiryStatus: vi.fn(),
    deleteEnquiry: vi.fn(),
  };
}

describe('EnquiryManagement unread details', () => {
  let fixture: ComponentFixture<EnquiryManagement>;
  let enquiryApi: ReturnType<typeof createEnquiryApiMock>;

  beforeEach(async () => {
    enquiryApi = createEnquiryApiMock();

    await TestBed.configureTestingModule({
      imports: [EnquiryManagement],
      providers: [
        provideRouter([]),
        { provide: EnquiryApi, useValue: enquiryApi },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createFixture(): void {
    fixture = TestBed.createComponent(EnquiryManagement);
    fixture.detectChanges();
  }

  function getViewDetailsButtons(): HTMLButtonElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('.btn-view-details')
    ) as HTMLButtonElement[];
  }

  it('keeps messages out of the list and displays all details in the modal', () => {
    createFixture();

    const enquiryCard = fixture.nativeElement.querySelector('.enquiry-card');
    expect(enquiryCard.textContent).not.toContain(unreadEnquiry.message);
    expect(enquiryCard.querySelector('.btn-delete')).not.toBeNull();
    expect(enquiryCard.querySelector('select')).not.toBeNull();

    getViewDetailsButtons()[0].click();
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(modal).not.toBeNull();
    expect(modal.getAttribute('aria-modal')).toBe('true');
    expect(modal.textContent).toContain(unreadEnquiry.name);
    expect(modal.textContent).toContain(unreadEnquiry.email);
    expect(modal.textContent).toContain(unreadEnquiry.phone);
    expect(modal.textContent).toContain(unreadEnquiry.subject);
    expect(modal.textContent).toContain(unreadEnquiry.message);
    expect(modal.textContent).toContain('New');
    expect(modal.textContent).toContain('10 Dec 2026');

    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('marks an unread enquiry as read only after opening its details', () => {
    createFixture();
    expect(enquiryApi.markEnquiryAsRead).not.toHaveBeenCalled();

    getViewDetailsButtons()[0].click();
    fixture.detectChanges();

    expect(enquiryApi.markEnquiryAsRead).toHaveBeenCalledOnce();
    expect(enquiryApi.markEnquiryAsRead).toHaveBeenCalledWith(unreadEnquiry.id);
    expect(fixture.componentInstance.enquiries()[0].readAt).toBe(
      '2026-12-10T14:00:00'
    );
  });

  it('opens already-read details without issuing another read request', () => {
    createFixture();

    getViewDetailsButtons()[1].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(enquiryApi.markEnquiryAsRead).not.toHaveBeenCalled();
    expect(fixture.componentInstance.enquiries()[1].readAt).toBe(readEnquiry.readAt);
  });

  it('keeps an enquiry unread and exposes retry when marking it read fails', () => {
    enquiryApi.markEnquiryAsRead.mockReturnValue(
      throwError(() => ({
        error: { message: 'Unable to mark this enquiry as read.' },
      }))
    );
    createFixture();

    getViewDetailsButtons()[0].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.enquiries()[0].readAt).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Unable to mark this enquiry as read.'
    );
    expect(fixture.nativeElement.querySelector('.modal-body .btn-outline-danger'))
      .not.toBeNull();
  });

  it('updates status without changing read state', () => {
    enquiryApi.updateEnquiryStatus.mockReturnValue(
      of({ ...unreadEnquiry, status: 'IN_PROGRESS' })
    );
    createFixture();

    fixture.componentInstance.updateStatus(unreadEnquiry, 'IN_PROGRESS');
    fixture.detectChanges();

    expect(fixture.componentInstance.enquiries()[0].status).toBe('IN_PROGRESS');
    expect(fixture.componentInstance.enquiries()[0].readAt).toBeNull();
    expect(enquiryApi.markEnquiryAsRead).not.toHaveBeenCalled();
  });
});
