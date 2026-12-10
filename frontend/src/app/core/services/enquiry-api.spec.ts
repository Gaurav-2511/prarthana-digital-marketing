import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { EnquiryApi } from './enquiry-api';

describe('EnquiryApi mark read', () => {
  let api: EnquiryApi;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        EnquiryApi,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    api = TestBed.inject(EnquiryApi);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('sends a bodyless PUT to the enquiry read endpoint', () => {
    api.markEnquiryAsRead(11).subscribe();

    const request = httpTestingController.expectOne(
      `${environment.apiUrl}/enquiries/11/read`
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeNull();
    request.flush({
      id: 11,
      name: 'Customer',
      email: 'customer@example.test',
      phone: '+1 555 123 4567',
      subject: 'Question',
      message: 'Message',
      status: 'NEW',
      readAt: '2026-12-10T14:00:00',
      createdAt: '2026-12-10T12:00:00',
      updatedAt: '2026-12-10T14:00:00',
    });
  });
});
