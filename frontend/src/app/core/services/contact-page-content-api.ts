import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ContactPageContentResponse {
  heroTag: string;
  heroHeading: string;
  heroHeadingAccent: string;
  heroDescription: string;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  workingHours: string | null;
  contactInfoVisible: boolean;
  whatsappNumber: string | null;
  whatsappButtonText: string | null;
  whatsappDefaultMessage: string | null;
  whatsappEnabled: boolean;
  supportingHeading: string;
  supportingDescription: string;
  bottomCtaHeading: string;
  bottomCtaDescription: string;
  bottomCtaButtonText: string;
  bottomCtaVisible: boolean;
}

export interface AdminContactPageContentResponse {
  content: ContactPageContentResponse;
  published: boolean;
  updatedAt: string;
}

export interface UpdateContactPageContentRequest
  extends ContactPageContentResponse {
  published: boolean;
}

export interface ResetContactPageContentRequest {
  confirmReset: true;
}

@Injectable({
  providedIn: 'root',
})
export class ContactPageContentApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/content/contact`;
  private readonly adminApiUrl = `${environment.apiUrl}/admin/content/contact`;

  getPublishedContent(): Observable<ContactPageContentResponse> {
    return this.http.get<ContactPageContentResponse>(this.apiUrl);
  }

  getAdminContent(): Observable<AdminContactPageContentResponse> {
    return this.http.get<AdminContactPageContentResponse>(this.adminApiUrl);
  }

  updateContent(
    request: UpdateContactPageContentRequest,
  ): Observable<AdminContactPageContentResponse> {
    return this.http.put<AdminContactPageContentResponse>(
      this.adminApiUrl,
      request,
    );
  }

  resetToDefaults(): Observable<AdminContactPageContentResponse> {
    const request: ResetContactPageContentRequest = { confirmReset: true };
    return this.http.post<AdminContactPageContentResponse>(
      `${this.adminApiUrl}/reset`,
      request,
    );
  }
}
