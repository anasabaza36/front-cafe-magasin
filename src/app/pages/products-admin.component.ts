import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-products-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1>Gestion Produits</h1>
    <table>
      <thead>
        <tr>
          <th>Produit</th>
          <th>Prix</th>
          <th>Stock</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let p of products">
          <td>{{ p.name }}</td>
          <td>{{ p.price }} EUR</td>
          <td>{{ p.stock }}</td>
          <td><button>Modifier</button></td>
        </tr>
      </tbody>
    </table>
  `,
  styles: [
    `
      table {
        width: 100%;
        border-collapse: collapse;
        background: #fff;
        border-radius: 14px;
        overflow: hidden;
      }
      th,
      td {
        padding: 0.8rem;
        border-bottom: 1px solid rgba(16, 42, 67, 0.08);
        text-align: left;
      }
      button {
        border: none;
        border-radius: 8px;
        padding: 0.5rem 0.8rem;
      }
    `
  ]
})
export class ProductsAdminComponent {
  products = [
    { name: 'Latte Noisette', price: 4.8, stock: 93 },
    { name: 'Flat White', price: 4.3, stock: 77 }
  ];
}
