import { HttpErrorResponse } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AdminContactPageContentResponse,
  ContactPageContentApi,
  ContactPageContentResponse,
} from '../../../core/services/contact-page-content-api';
import { ContactContentManagement } from './contact-content-management';

const contactContent: ContactPageContentResponse = {
  heroTag: 'GET IN TOUCH',
  heroHeading: 'Contact heading',
  heroHeadingAccent: 'Contact accent',
  heroDescription: 'Contact description',
  phoneNumber: '+1 555 123 4567',
  email: 'hello@example.test',
  address: 'Example address',
  workingHours: 'Weekdays',
  contactInfoVisible: true,
  whatsappNumber: '919999000000',
  whatsappButtonText: 'Message our team',
  whatsappDefaultMessage: 'Hello!',
  whatsappEnabled: true,
  supportingHeading: 'Supporting heading',
  supportingDescription: 'Supporting description',
  bottomCtaHeading: 'CTA heading',
  bottomCtaDescription: 'CTA description',
  bottomCtaButtonText: 'Explore Services',
  bottomCtaVisible: true,
};

const adminResponse: AdminContactPageContentResponse = {
  content: contactContent,
  published: false,
  updatedAt: '2026-06-01T10:30:00',
};

function createApiMock() {
  return {
    getPublishedContent: vi.fn(),
    getAdminContent: vi.fn(),
    updateContent: vi.fn(),
    resetToDefaults: vi.fn(),
  };
}

describe('ContactContentManagement', () => {
  let fixture: ComponentFixture<ContactContentManagement>;
  let contactApi: ReturnType<typeof createApiMock>;
  let router: Router;

  beforeEach(async () => {
    contactApi = createApiMock();
    contactApi.getAdminContent.mockReturnValue(of(adminResponse));
    contactApi.updateContent.mockReturnValue(of(adminResponse));
    contactApi.resetToDefaults.mockReturnValue(of(adminResponse));

    await TestBed.configureTestingModule({
      imports: [ContactContentManagement],
      providers: [
        provideRouter([]),
        { provide: ContactPageContentApi, useValue: contactApi },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  function createFixture(): void {
    fixture = TestBed.createComponent(ContactContentManagement);
    fixture.detectChanges();
  }

  function getEditorForm(): NgForm {
    return fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
  }

  it('creates the editor and loads admin content', () => {
    createFixture();

    expect(fixture.componentInstance).toBeInstanceOf(ContactContentManagement);
    expect(contactApi.getAdminContent).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.hasLoadedContent()).toBe(true);
  });

  it('populates the form from nested content and top-level page settings', () => {
    createFixture();

    expect(fixture.componentInstance.draft.heroHeading).toBe('Contact heading');
    expect(fixture.componentInstance.draft.phoneNumber).toBe('+1 555 123 4567');
    expect(fixture.componentInstance.draft.published).toBe(false);
    expect(fixture.componentInstance.updatedAt()).toBe('2026-06-01T10:30:00');
    expect(fixture.nativeElement.textContent).toContain('Unpublished');
  });

  it('shows loading while the Admin GET request is pending', () => {
    const response = new Subject<AdminContactPageContentResponse>();
    contactApi.getAdminContent.mockReturnValue(response);
    createFixture();

    expect(fixture.nativeElement.textContent).toContain(
      'Loading Contact page content...'
    );
    expect(fixture.componentInstance.hasLoadedContent()).toBe(false);

    response.next(adminResponse);
    response.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('saves trimmed values using the complete flat update request', () => {
    const savedResponse: AdminContactPageContentResponse = {
      ...adminResponse,
      content: { ...contactContent, heroHeading: 'Updated heading' },
      published: true,
      updatedAt: '2026-06-02T11:45:00',
    };
    contactApi.updateContent.mockReturnValue(of(savedResponse));
    createFixture();

    fixture.componentInstance.draft.heroHeading = '  Updated heading  ';
    fixture.componentInstance.draft.email = '  editor@example.test  ';
    fixture.componentInstance.draft.published = true;

    fixture.componentInstance.saveContent(getEditorForm());

    expect(contactApi.updateContent).toHaveBeenCalledWith({
      ...contactContent,
      heroHeading: 'Updated heading',
      email: 'editor@example.test',
      published: true,
    });
    expect(fixture.componentInstance.updatedAt()).toBe('2026-06-02T11:45:00');
    expect(fixture.componentInstance.isDirty()).toBe(false);
    expect(fixture.componentInstance.successMessage()).toContain('saved successfully');
  });

  it('detects changes against the last-saved snapshot', () => {
    createFixture();

    expect(fixture.componentInstance.isDirty()).toBe(false);
    fixture.componentInstance.draft.heroHeading = 'Unsaved heading';
    expect(fixture.componentInstance.isDirty()).toBe(true);
    fixture.componentInstance.draft.heroHeading = contactContent.heroHeading;
    expect(fixture.componentInstance.isDirty()).toBe(false);
  });

  it('confirms navigation when dirty and navigates without confirmation when clean', () => {
    createFixture();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.backToDashboard();
    expect(navigate).toHaveBeenCalledWith(['/admin/dashboard']);

    navigate.mockClear();
    fixture.componentInstance.draft.heroHeading = 'Unsaved heading';
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fixture.componentInstance.backToDashboard();
    expect(confirm).toHaveBeenCalledWith(
      'Discard your unsaved Contact page changes and leave?'
    );
    expect(navigate).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fixture.componentInstance.backToDashboard();
    expect(navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('requires explicit confirmation before calling reset', () => {
    createFixture();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    fixture.componentInstance.resetToDefaults();
    expect(contactApi.resetToDefaults).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fixture.componentInstance.resetToDefaults();
    expect(confirm).toHaveBeenLastCalledWith(
      'Resetting restores all Contact page defaults and sets the page to Published. This will make the Contact page publicly visible.'
    );
    expect(contactApi.resetToDefaults).toHaveBeenCalledTimes(1);
  });

  it('applies reset response to the draft, snapshot, published state and timestamp', () => {
    const resetResponse: AdminContactPageContentResponse = {
      ...adminResponse,
      content: { ...contactContent, heroHeading: 'Restored heading' },
      published: true,
      updatedAt: '2026-06-03T08:15:00',
    };
    contactApi.resetToDefaults.mockReturnValue(of(resetResponse));
    createFixture();
    fixture.componentInstance.draft.heroHeading = 'Unsaved heading';
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    fixture.componentInstance.resetToDefaults();

    expect(fixture.componentInstance.draft.heroHeading).toBe('Restored heading');
    expect(fixture.componentInstance.draft.published).toBe(true);
    expect(fixture.componentInstance.updatedAt()).toBe('2026-06-03T08:15:00');
    expect(fixture.componentInstance.isDirty()).toBe(false);
    expect(fixture.componentInstance.successMessage()).toContain('now published');
  });

  it('shows a useful missing-content message for a 404 response', () => {
    contactApi.getAdminContent.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 }))
    );
    createFixture();

    expect(fixture.componentInstance.hasLoadedContent()).toBe(false);
    expect(fixture.componentInstance.loadErrorMessage()).toContain(
      'could not be found'
    );
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('shows the server validation message and unlocks Save after a 400 response', () => {
    contactApi.updateContent.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'heroHeading: must not be blank' },
          })
      )
    );
    createFixture();

    fixture.componentInstance.saveContent(getEditorForm());

    expect(fixture.componentInstance.errorMessage()).toBe(
      'heroHeading: must not be blank'
    );
    expect(fixture.componentInstance.isSaving()).toBe(false);
  });

  it.each([
    {
      status: 500,
      error: { message: 'An unexpected error occurred' },
      expected: 'An unexpected error occurred',
    },
    { status: 0, error: null, expected: 'Unable to load Contact page content.' },
  ])('handles server and network load failures ($status)', ({ status, error, expected }) => {
    contactApi.getAdminContent.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status, error }))
    );
    createFixture();

    expect(fixture.componentInstance.loadErrorMessage()).toContain(expected);
  });

  it.each([401, 403])('clears Admin credentials and redirects on HTTP %s', (status) => {
    sessionStorage.setItem('access_token', 'test-token');
    sessionStorage.setItem('admin_username', 'Admin');
    sessionStorage.setItem('admin_role', 'ADMIN');
    contactApi.getAdminContent.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status }))
    );
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    createFixture();

    expect(sessionStorage.getItem('access_token')).toBeNull();
    expect(sessionStorage.getItem('admin_username')).toBeNull();
    expect(sessionStorage.getItem('admin_role')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('previews local draft values without saving or calling the public API', () => {
    createFixture();
    fixture.componentInstance.draft.heroHeading = 'Local preview heading';
    fixture.componentInstance.togglePreview();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Admin Preview — Unsaved Changes'
    );
    expect(
      fixture.nativeElement.querySelector('.preview-hero h3')?.textContent
    ).toContain('Local preview heading');
    expect(contactApi.getPublishedContent).not.toHaveBeenCalled();
    expect(contactApi.updateContent).not.toHaveBeenCalled();
    expect(contactApi.resetToDefaults).not.toHaveBeenCalled();
  });
});
