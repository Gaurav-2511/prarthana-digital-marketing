import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ContactPageContentApi,
  ContactPageContentResponse,
} from '../../../core/services/contact-page-content-api';
import { FloatingWhatsapp } from './floating-whatsapp';

const publishedContent: ContactPageContentResponse = {
  heroTag: 'GET IN TOUCH',
  heroHeading: 'Contact heading',
  heroHeadingAccent: 'Contact accent',
  heroDescription: 'Contact description',
  phoneNumber: null,
  email: null,
  address: null,
  workingHours: null,
  contactInfoVisible: true,
  whatsappNumber: '919999000000',
  whatsappButtonText: 'Message our team',
  whatsappDefaultMessage: 'Hello & welcome!',
  whatsappEnabled: true,
  supportingHeading: 'Supporting heading',
  supportingDescription: 'Supporting description',
  bottomCtaHeading: 'CTA heading',
  bottomCtaDescription: 'CTA description',
  bottomCtaButtonText: 'Explore Services',
  bottomCtaVisible: true,
};

describe('FloatingWhatsapp', () => {
  let fixture: ComponentFixture<FloatingWhatsapp>;
  let contactApi: { getPublishedContent: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    contactApi = {
      getPublishedContent: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [FloatingWhatsapp],
      providers: [{ provide: ContactPageContentApi, useValue: contactApi }],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createFixture(): void {
    fixture = TestBed.createComponent(FloatingWhatsapp);
    fixture.detectChanges();
  }

  it('shows the icon after enabled published content loads and builds its URL from the API values', () => {
    const response = new Subject<ContactPageContentResponse>();
    contactApi.getPublishedContent.mockReturnValue(response);
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
    expect(contactApi.getPublishedContent).toHaveBeenCalledTimes(1);

    response.next(publishedContent);
    response.complete();
    fixture.detectChanges();

    const link: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('.whatsapp-float');
    expect(link).not.toBeNull();
    expect(link?.getAttribute('href')).toBe(
      'https://wa.me/919999000000?text=Hello%20%26%20welcome!',
    );
    expect(link?.getAttribute('aria-label')).toBe('Chat with us on WhatsApp');
  });

  it('hides the icon when WhatsApp is disabled', () => {
    contactApi.getPublishedContent.mockReturnValue(
      of({ ...publishedContent, whatsappEnabled: false }),
    );
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
  });

  it('hides the icon when the public Contact content is unpublished', () => {
    contactApi.getPublishedContent.mockReturnValue(
      throwError(() => ({ status: 404 })),
    );
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
  });

  it('hides the icon when the API request fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    contactApi.getPublishedContent.mockReturnValue(
      throwError(() => ({ status: 500 })),
    );
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
  });

  it.each([
    ['a missing number', null],
    ['an empty number', ''],
    ['a formatted number', '+919999000000'],
    ['a number that is too short', '123456'],
    ['a number that is too long', '1234567890123456'],
  ])('hides the icon for %s', (_description, whatsappNumber) => {
    contactApi.getPublishedContent.mockReturnValue(
      of({ ...publishedContent, whatsappNumber }),
    );
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
  });

  it('hides the icon when the default message is missing', () => {
    contactApi.getPublishedContent.mockReturnValue(
      of({ ...publishedContent, whatsappDefaultMessage: null }),
    );
    createFixture();

    expect(fixture.nativeElement.querySelector('.whatsapp-float')).toBeNull();
  });
});
