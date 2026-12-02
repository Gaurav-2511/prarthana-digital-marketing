
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ServiceApi, ServiceItem } from '../../../../core/services/service-api';

@Component({
  selector: 'app-services-preview',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './services-preview.html',
  styleUrl: './services-preview.scss',
})
export class ServicesPreview implements OnInit {
  private readonly serviceApi = inject(ServiceApi);

  readonly services = signal<ServiceItem[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.serviceApi.getActiveServices().subscribe({
      next: (services) => {
        this.services.set(services.slice(0, 3));
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load home page services:', error);
        this.errorMessage.set(
          'Unable to load services right now. Please try again.'
        );
        this.isLoading.set(false);
      },
    });
  }
}
