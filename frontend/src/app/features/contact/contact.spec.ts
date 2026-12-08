import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { NgForm } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ContactPageContentApi,
  ContactPageContentResponse,
} from '../../core/services/contact-page-content-api';
import { EnquiryApi } from '../../core/services/enquiry-api';
import { Contact } from './contact';

const publishedContent: ContactPageContentResponse = {
  heroTag: 'GET IN TOUCH',
  heroHeading: 'Managed hero heading',
  heroHeadingAccent: 'Managed accent',
  heroDescription: 'Managed hero description',
  phoneNumber: '+1 555 123 4567',
  email: 'hello@example.test',
  address: 'Example address',
  workingHours: 'Weekdays',
  contactInfoVisible: true,
  whatsappNumber: '919999000000',
  whatsappButtonText: 'Message our team',
  whatsappDefaultMessage: 'Hello & welcome!',
  whatsappEnabled: true,
  supportingHeading: 'Managed supporting heading',
  supportingDescription: 'Managed supporting description',
  bottomCtaHeading: 'Managed CTA heading',
  bottomCtaDescription: 'Managed CTA description',
  bottomCtaButtonText: 'Explore Services',
  bottomCtaVisible: true,
};

describe('Contact', () => {
  let fixture: ComponentFixture<Contact>;
  let contactApi: { getPublishedContent: ReturnType<typeof vi.fn> };
  let enquiryApi: { createEnquiry: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    contactApi = {
      getPublishedContent: vi.fn(),
    };
    enquiryApi = {
      createEnquiry: vi.fn().mockReturnValue(of({})),
    };

    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [
        provideRouter([]),
        { provide: ContactPageContentApi, useValue: contactApi },
        { provide: EnquiryApi, useValue: enquiryApi },
      ],
    }).compileComponents();
  });

  function createFixture(): void {
    fixture = TestBed.createComponent(Contact);
    fixture.detectChanges();
  }

  it('shows loading before content arrives and binds the public response', () => {
    const response = new Subject<ContactPageContentResponse>();
    contactApi.getPublishedContent.mockReturnValue(response);
    createFixture();

    expect(fixture.nativeElement.textContent).toContain('Loading contact page...');
    expect(fixture.nativeElement.querySelector('.contact-page')).toBeNull();
    expect(contactApi.getPublishedContent).toHaveBeenCalledTimes(1);

    response.next(publishedContent);
    response.complete();
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('h1')?.textContent).toContain(
      publishedContent.heroHeading
    );
    expect(page.textContent).toContain(publishedContent.supportingHeading);
    expect(page.textContent).toContain(publishedContent.bottomCtaHeading);
    expect(page.querySelector('form')).not.toBeNull();
    expect(
      page.querySelectorAll('a[href="https://wa.me/919999000000?text=Hello%20%26%20welcome!"]')
    ).toHaveLength(2);
  });

  it('shows only the unavailable state on a 404 response', () => {
    contactApi.getPublishedContent.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );
    createFixture();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.textContent).toContain(
      'Our contact page is currently unavailable. Please check back later.'
    );
    expect(page.querySelector('.contact-page')).toBeNull();
    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('a')).toBeNull();
  });

  it('shows an error and retries without exposing page content', () => {
    contactApi.getPublishedContent
      .mockReturnValueOnce(throwError(() => ({ status: 500 })))
      .mockReturnValueOnce(of(publishedContent));
    createFixture();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.textContent).toContain('We could not load the contact page.');
    expect(page.querySelector('.contact-page')).toBeNull();
    expect(page.querySelector('form')).toBeNull();

    fixture.componentInstance.retryContentLoad();
    fixture.detectChanges();

    expect(contactApi.getPublishedContent).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('.contact-page')).not.toBeNull();
  });

  it('gates contact details and WhatsApp independently and hides the CTA when disabled', () => {
    contactApi.getPublishedContent.mockReturnValue(
      of({
        ...publishedContent,
        phoneNumber: ' ',
        email: null,
        address: '',
        workingHours: null,
        contactInfoVisible: false,
        whatsappEnabled: true,
        bottomCtaVisible: false,
      })
    );
    createFixture();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.contact-details')).toBeNull();
    expect(page.querySelector('.contact-bottom')).toBeNull();
    expect(page.querySelector('a[href^="https://wa.me/"]')).not.toBeNull();
    expect(page.querySelector('a[href^="tel:"]')).toBeNull();
    expect(page.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it('preserves enquiry submission fields, trimming, success and reset behavior', () => {
    contactApi.getPublishedContent.mockReturnValue(of(publishedContent));
    createFixture();

    fixture.componentInstance.form = {
      name: '  Test User  ',
      email: '  test@example.test ',
      phone: '  +1 555 123 4567 ',
      subject: '  Project enquiry  ',
      message: '  Please contact me.  ',
    };
    const enquiryForm = fixture.debugElement
      .query(By.directive(NgForm))
      .injector.get(NgForm);

    fixture.componentInstance.onSubmit(enquiryForm);

    expect(enquiryApi.createEnquiry).toHaveBeenCalledWith({
      name: 'Test User',
      email: 'test@example.test',
      phone: '+1 555 123 4567',
      subject: 'Project enquiry',
      message: 'Please contact me.',
    });
    expect(fixture.componentInstance.successMessage()).toContain(
      'submitted successfully'
    );
    expect(fixture.componentInstance.form).toEqual({
      name: '',
      email: '',
      phone: '',
      subject: '',
      message: '',
    });
  });

  it('prevents duplicate enquiry submissions while the first request is pending', () => {
    contactApi.getPublishedContent.mockReturnValue(of(publishedContent));
    const pendingSubmission = new Subject<void>();
    enquiryApi.createEnquiry.mockReturnValue(pendingSubmission);
    fixture = TestBed.createComponent(Contact);
    fixture.componentInstance.form = {
      name: 'Test User',
      email: 'test@example.test',
      phone: '+1 555 123 4567',
      subject: 'Project enquiry',
      message: 'Please contact me.',
    };
    fixture.detectChanges();
    const enquiryForm = fixture.debugElement
      .query(By.directive(NgForm))
      .injector.get(NgForm);
    expect(enquiryForm.valid).toBe(true);

    fixture.componentInstance.onSubmit(enquiryForm);
    fixture.componentInstance.onSubmit(enquiryForm);

    expect(enquiryApi.createEnquiry).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.isSubmitting()).toBe(true);

    pendingSubmission.next();
    pendingSubmission.complete();

    expect(fixture.componentInstance.isSubmitting()).toBe(false);
    expect(fixture.componentInstance.successMessage()).toContain(
      'submitted successfully'
    );
  });
});
