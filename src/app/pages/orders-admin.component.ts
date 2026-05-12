import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-orders-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>Gestion Commandes</h1>
    <div class="board">
      <section>
        <h3>Nouvelles</h3>
        <article *ngFor="let o of news">#{{ o }}</article>
      </section>
      <section>
        <h3>Preparation</h3>
        <article *ngFor="let o of prep">#{{ o }}</article>
      </section>
      <section>
        <h3>Terminees</h3>
        <article *ngFor="let o of done">#{{ o }}</article>
      </section>
    </div>
  `,
  styles: [
    `
      .board {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
      }
      section {
        background: #fff;
        border-radius: 14px;
        padding: 1rem;
      }
      article {
        background: #f0f4f8;
        border-radius: 8px;
        padding: 0.6rem;
        margin-top: 0.5rem;
      }
      @media (max-width: 900px) {
        .board {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class OrdersAdminComponent {
  news = ['1208', '1209'];
  prep = ['1202', '1203', '1206'];
  done = ['1196', '1197'];
}
