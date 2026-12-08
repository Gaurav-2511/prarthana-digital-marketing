import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  AdminContactPageContentResponse,
  ContactPageContentApi,
  ContactPageContentResponse,
  UpdateContactPageContentRequest,
} from './contact-page-content-api';

const contactContent: ContactPageContentResponse = {
  heroTag: 'GET IN TOUCH',
  heroHeading: 'Contact heading',
  heroHeadingAccent: 'Contact accent',
  heroDescription: 'Contact description',
  phoneNumber: null,
  email: 'hello@example.test',
  address: null,
  workingHours: null,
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

const updateRequest: UpdateContactPageContentRequest = {
  ...contactContent,
  published: true,
};

describe('ContactPageContentApi', () => {
  let api: ContactPageContentApi;
  let httpTestingController: HttpTestingController;
  const publicUrl = `${environment.apiUrl}/content/contact`;
  const adminUrl = `${environment.apiUrl}/admin/content/contact`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    api = TestBed.inject(ContactPageContentApi);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('gets public Contact content from the configured API URL', () => {
    let response: unknown;
    api.getPublishedContent().subscribe((content) => {
      response = content;
    });

    const request = httpTestingController.expectOne(publicUrl);
    expect(request.request.method).toBe('GET');
    request.flush({ heroHeading: 'Managed heading' });

    expect(response).toEqual({ heroHeading: 'Managed heading' });
  });

  it('preserves HTTP error status for the component to handle', () => {
    let status: number | undefined;
    api.getPublishedContent().subscribe({
      error: (error) => {
        status = error.status;
      },
    });

    httpTestingController
      .expectOne(publicUrl)
      .flush({}, { status: 404, statusText: 'Not Found' });

    expect(status).toBe(404);
  });

  it('gets admin Contact content from the configured API URL', () => {
    let response: AdminContactPageContentResponse | undefined;
    api.getAdminContent().subscribe((content) => {
      response = content;
    });

    const request = httpTestingController.expectOne(adminUrl);
    expect(request.request.method).toBe('GET');
    request.flush(adminResponse);

    expect(response).toEqual(adminResponse);
  });

  it('updates admin Contact content with a flat request including publish state', () => {
    let response: AdminContactPageContentResponse | undefined;
    api.updateContent(updateRequest).subscribe((content) => {
      response = content;
    });

    const request = httpTestingController.expectOne(adminUrl);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(updateRequest);
    expect(request.request.body).not.toHaveProperty('content');
    request.flush(adminResponse);

    expect(response).toEqual(adminResponse);
  });

  it('resets admin Contact content with explicit confirmation', () => {
    let response: AdminContactPageContentResponse | undefined;
    api.resetToDefaults().subscribe((content) => {
      response = content;
    });

    const request = httpTestingController.expectOne(`${adminUrl}/reset`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ confirmReset: true });
    request.flush(adminResponse);

    expect(response).toEqual(adminResponse);
  });

  it('preserves admin HTTP error status for the caller to handle', () => {
    let status: number | undefined;
    api.getAdminContent().subscribe({
      error: (error) => {
        status = error.status;
      },
    });

    httpTestingController
      .expectOne(adminUrl)
      .flush({}, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);
  });
});
