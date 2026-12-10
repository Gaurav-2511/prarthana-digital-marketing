import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AdminApi,
  AdminDashboardResponse,
} from '../../../core/services/admin-api';
import { Dashboard } from './dashboard';

const dashboardResponse: AdminDashboardResponse = {
  status: 'SUCCESS',
  message: 'Dashboard ready',
  access: 'ADMIN',
  totalServices: 2,
  totalPortfolios: 3,
  totalEnquiries: 4,
  newEnquiries: 2,
  inProgressEnquiries: 1,
  resolvedEnquiries: 1,
  unreadEnquiries: 3,
};

describe('Dashboard unread enquiry badge', () => {
  let fixture: ComponentFixture<Dashboard>;
  let adminApi: { getDashboard: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    adminApi = {
      getDashboard: vi.fn().mockReturnValue(of(dashboardResponse)),
    };

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: AdminApi, useValue: adminApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
  });

  it('shows the red badge when the dashboard reports unread enquiries', () => {
    const badge = fixture.nativeElement.querySelector('.unread-enquiry-badge');

    expect(badge).not.toBeNull();
    expect(badge.textContent.trim()).toBe('3');
    expect(badge.getAttribute('aria-label')).toBe('3 unread enquiries');
  });

  it('hides the badge when the unread count is zero', () => {
    adminApi.getDashboard.mockReturnValue(
      of({ ...dashboardResponse, unreadEnquiries: 0 })
    );
    fixture.destroy();
    fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.unread-enquiry-badge')
    ).toBeNull();
  });
});
