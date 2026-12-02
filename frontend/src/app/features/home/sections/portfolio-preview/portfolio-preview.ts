import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  PortfolioApi,
  PortfolioItem,
} from '../../../../core/services/portfolio-api';

@Component({
  selector: 'app-portfolio-preview',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './portfolio-preview.html',
  styleUrl: './portfolio-preview.scss',
})
export class PortfolioPreview implements OnInit {
  private readonly portfolioApi = inject(PortfolioApi);

  readonly portfolios = signal<PortfolioItem[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadPortfolios();
  }

  loadPortfolios(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.portfolioApi.getFeaturedPortfolios().subscribe({
      next: (data) => {
        this.portfolios.set(data.slice(0, 3));
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load featured portfolios:', error);
        this.errorMessage.set(
          'Unable to load portfolio projects right now. Please try again.'
        );
        this.isLoading.set(false);
      },
    });
  }
}