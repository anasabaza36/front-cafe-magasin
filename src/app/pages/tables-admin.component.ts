import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-tables-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>Gestion des Tables</h1>
    <section class="tables">
      <article *ngFor="let t of tables" [class]="t.status">
        <h3>{{ t.label }}</h3>
        <p>{{ t.status }}</p>
      </article>
    </section>
  `,
  styles: [
    `
      .tables {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
        gap: 0.8rem;
      }
      article {
        border-radius: 14px;
        padding: 0.9rem;
        color: #102a43;
      }
      .available {
        background: #dcfce7;
      }
      .busy {
        background: #fee2e2;
      }
      .reserved {
        background: #ffedd5;
      }
    `
  ]
})
export class TablesAdminComponent {
  tables = [
    { label: 'T1', status: 'available' },
    { label: 'T2', status: 'busy' },
    { label: 'T3', status: 'reserved' },
    { label: 'T4', status: 'available' }
  ];
}
