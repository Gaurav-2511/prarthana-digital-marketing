
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EnquiryItem {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type EnquirySubmissionResponse = Omit<EnquiryItem, 'readAt'>;

export interface EnquiryRequest {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface EnquiryStatusRequest {
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
}

@Injectable({
  providedIn: 'root',
})
export class EnquiryApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/enquiries`;

  createEnquiry(request: EnquiryRequest): Observable<EnquirySubmissionResponse> {
    return this.http.post<EnquirySubmissionResponse>(this.apiUrl, request);
  }

  getAllEnquiries(): Observable<EnquiryItem[]> {
    return this.http.get<EnquiryItem[]>(this.apiUrl);
  }

  getEnquiryById(id: number): Observable<EnquiryItem> {
    return this.http.get<EnquiryItem>(`${this.apiUrl}/${id}`);
  }

  markEnquiryAsRead(id: number): Observable<EnquiryItem> {
    return this.http.put<EnquiryItem>(`${this.apiUrl}/${id}/read`, null);
  }

  updateEnquiryStatus(
    id: number,
    request: EnquiryStatusRequest
  ): Observable<EnquiryItem> {
    return this.http.put<EnquiryItem>(
      `${this.apiUrl}/${id}/status`,
      request
    );
  }

  deleteEnquiry(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
