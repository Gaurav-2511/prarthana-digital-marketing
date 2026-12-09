import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthApi } from '../../../core/services/auth-api';
import { Login } from './login';

describe('Admin Login password visibility', () => {
  let fixture: ComponentFixture<Login>;
  let authApi: { login: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authApi = { login: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: authApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('starts with the password hidden and the eye icon', () => {
    const passwordInput = fixture.nativeElement.querySelector(
      '#password'
    ) as HTMLInputElement;
    const toggleIcon = fixture.debugElement.query(By.css('.password-toggle i'));

    expect(passwordInput.type).toBe('password');
    expect(toggleIcon.nativeElement.classList.contains('bi-eye')).toBe(true);
  });

  it('shows and hides the password without changing its value', () => {
    const passwordInput = fixture.nativeElement.querySelector(
      '#password'
    ) as HTMLInputElement;
    const toggle = fixture.nativeElement.querySelector(
      '.password-toggle'
    ) as HTMLButtonElement;

    passwordInput.value = 'Secret123';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(passwordInput.value).toBe('Secret123');

    toggle.click();
    fixture.detectChanges();

    expect(passwordInput.type).toBe('text');
    expect(passwordInput.value).toBe('Secret123');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
    expect(toggle.querySelector('i')?.classList.contains('bi-eye-slash')).toBe(
      true
    );

    toggle.click();
    fixture.detectChanges();

    expect(passwordInput.type).toBe('password');
    expect(passwordInput.value).toBe('Secret123');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
  });

  it('keeps the existing login API behavior', () => {
    authApi.login.mockReturnValue(
      of({
        token: 'token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        username: 'admin',
        role: 'ADMIN',
      })
    );
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    fixture.componentInstance.username = '  admin  ';
    fixture.componentInstance.password = 'Secret123';
    fixture.componentInstance.onLogin();

    expect(authApi.login).toHaveBeenCalledWith({
      username: 'admin',
      password: 'Secret123',
    });
    expect(sessionStorage.getItem('access_token')).toBe('token');
    expect(navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });
});
