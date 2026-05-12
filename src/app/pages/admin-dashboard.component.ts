import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>Dashboard Admin</h1>
    <section class="kpis">
      <article class="card" *ngFor="let k of kpis">
        <p>{{ k.label }}</p>
        <h2>{{ k.value }}</h2>
      </article>
    </section>
  `,
  styles: [
    `
      .kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
      }
      .card {
        background: #fff;
        border-radius: 14px;
        padding: 1rem;
        border: 1px solid rgba(16, 42, 67, 0.1);
      }
      h2 {
        margin: 0;
      }
    `
  ]
})
export class AdminDashboardComponent {
  kpis = [
    { label: 'CA du jour', value: '2 940 EUR' },
    { label: 'Commandes', value: '126' },
    { label: 'Ticket moyen', value: '23.3 EUR' },
    { label: 'Produits top', value: 'Latte Noisette' }
  ];
}
