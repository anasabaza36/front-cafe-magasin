import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-pos-cashier',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>Interface POS</h1>
    <section class="wrap">
      <div class="panel">
        <input placeholder="Recherche instantanee / code barre" />
        <div class="list">
          <button *ngFor="let p of products">{{ p.name }} - {{ p.price }} EUR</button>
        </div>
      </div>

      <div class="panel cart">
        <h3>Panier caisse</h3>
        <p *ngFor="let i of cart">{{ i.name }} x{{ i.qty }} - {{ i.qty * i.price }} EUR</p>
        <hr />
        <p>Total: <strong>{{ total }} EUR</strong></p>
        <div class="actions">
          <button>Cash</button>
          <button>Carte</button>
          <button class="print">Ticket PDF</button>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .wrap {
        display: grid;
        grid-template-columns: 1.2fr 1fr;
        gap: 1rem;
      }
      .panel {
        background: #fff;
        border-radius: 14px;
        padding: 1rem;
      }
      .list {
        margin-top: 0.8rem;
        display: grid;
        gap: 0.5rem;
      }
      .list button,
      .actions button {
        border: none;
        border-radius: 10px;
        padding: 0.6rem;
      }
      .actions {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.5rem;
      }
      .print {
        background: #102a43;
        color: #fff;
      }
      @media (max-width: 900px) {
        .wrap {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class PosCashierComponent {
  products = [
    { name: 'Latte Noisette', price: 4.8 },
    { name: 'Flat White', price: 4.3 },
    { name: 'Croissant', price: 2.1 }
  ];

  cart = [
    { name: 'Latte Noisette', qty: 2, price: 4.8 },
    { name: 'Croissant', qty: 1, price: 2.1 }
  ];

  get total(): number {
    return this.cart.reduce((s, i) => s + i.qty * i.price, 0);
  }
}
