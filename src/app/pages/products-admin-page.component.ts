import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  barcode: string;
  categoryId: number;
  imageUrl?: string;
  active: boolean;
}

@Component({
  selector: 'app-products-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="products-admin-container">
      <div class="page-header">
        <h1>Products Management</h1>
        <button (click)="openCreateForm()" class="btn-create">+ Add Product</button>
      </div>

      <!-- Search & Filter -->
      <div class="controls-section">
        <input 
          type="text" 
          placeholder="Search products..." 
          [(ngModel)]="searchTerm"
          (input)="filterProducts()"
          class="search-input"
        />
        <select [(ngModel)]="filterCategory" (change)="filterProducts()" class="filter-select">
          <option value="">All Categories</option>
          <option value="coffee">Coffee</option>
          <option value="pastries">Pastries</option>
          <option value="drinks">Drinks</option>
        </select>
        <select [(ngModel)]="sortBy" (change)="sortProducts()" class="filter-select">
          <option value="name">Sort by Name</option>
          <option value="price">Sort by Price</option>
          <option value="stock">Sort by Stock</option>
        </select>
      </div>

      <!-- Products Table -->
      <div class="table-wrapper">
        <table class="products-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Barcode</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of displayedProducts">
              <td>{{ product.name }}</td>
              <td>{{ product.categoryId }}</td>
              <td>{{ product.price | currency }}</td>
              <td [class.low-stock]="product.stockQuantity < 5">
                {{ product.stockQuantity }}
              </td>
              <td class="barcode">{{ product.barcode }}</td>
              <td>
                <span class="status-badge" [class.active]="product.active" [class.inactive]="!product.active">
                  {{ product.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="actions">
                <button (click)="editProduct(product)" class="btn-edit" title="Edit">✎</button>
                <button (click)="toggleStatus(product)" class="btn-toggle" title="Toggle">◐</button>
                <button (click)="deleteProduct(product.id)" class="btn-delete" title="Delete">✕</button>
              </td>
            </tr>
            <tr *ngIf="displayedProducts.length === 0">
              <td colspan="7" class="no-data">No products found</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Product Form Modal -->
      <div *ngIf="showForm" class="modal-overlay" (click)="closeForm()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingProduct ? 'Edit Product' : 'Add New Product' }}</h2>
            <button (click)="closeForm()" class="btn-close">✕</button>
          </div>

          <form [formGroup]="productForm" (ngSubmit)="saveProduct()">
            <div class="form-group">
              <label>Product Name *</label>
              <input 
                type="text" 
                formControlName="name" 
                class="form-input"
                required
              />
              <span *ngIf="productForm.get('name')?.invalid" class="error">Name is required</span>
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea 
                formControlName="description" 
                class="form-input"
                rows="3"
              ></textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Price *</label>
                <input 
                  type="number" 
                  formControlName="price" 
                  class="form-input"
                  step="0.01"
                  required
                />
              </div>

              <div class="form-group">
                <label>Stock Quantity *</label>
                <input 
                  type="number" 
                  formControlName="stockQuantity" 
                  class="form-input"
                  required
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Barcode *</label>
                <input 
                  type="text" 
                  formControlName="barcode" 
                  class="form-input"
                  required
                />
              </div>

              <div class="form-group">
                <label>Category</label>
                <select formControlName="categoryId" class="form-input">
                  <option value="">Select Category</option>
                  <option value="1">Coffee</option>
                  <option value="2">Pastries</option>
                  <option value="3">Drinks</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Image URL</label>
              <input 
                type="text" 
                formControlName="imageUrl" 
                class="form-input"
                placeholder="https://..."
              />
            </div>

            <div class="form-group checkbox">
              <input 
                type="checkbox" 
                formControlName="active" 
                id="active-checkbox"
              />
              <label for="active-checkbox">Active</label>
            </div>

            <div class="modal-footer">
              <button type="button" (click)="closeForm()" class="btn-cancel">Cancel</button>
              <button type="submit" [disabled]="productForm.invalid" class="btn-save">
                {{ editingProduct ? 'Update Product' : 'Add Product' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .products-admin-container {
      padding: 2rem;
      background: #f5f7fa;
      min-height: 100vh;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      gap: 1rem;
    }

    h1 {
      font-size: 2rem;
      color: #333;
      margin: 0;
    }

    .btn-create {
      padding: 0.75rem 1.5rem;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-create:hover {
      background: #5568d3;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102,126,234,0.4);
    }

    .controls-section {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
    }

    .search-input, .filter-select {
      padding: 0.75rem 1rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: all 0.3s;
      flex: 1;
      min-width: 200px;
    }

    .search-input:focus, .filter-select:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .table-wrapper {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      overflow-x: auto;
    }

    .products-table {
      width: 100%;
      border-collapse: collapse;
    }

    .products-table thead {
      background: #f5f5f5;
    }

    .products-table th {
      padding: 1rem;
      text-align: left;
      font-weight: 600;
      color: #333;
      border-bottom: 2px solid #e0e0e0;
    }

    .products-table td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f0f0f0;
      color: #666;
    }

    .products-table tbody tr:hover {
      background: #f9f9f9;
    }

    .low-stock {
      color: #ef4444;
      font-weight: 600;
    }

    .barcode {
      font-family: monospace;
      font-size: 0.85rem;
      color: #999;
    }

    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .status-badge.active {
      background: #d1fae5;
      color: #059669;
    }

    .status-badge.inactive {
      background: #fee2e2;
      color: #dc2626;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn-edit, .btn-toggle, .btn-delete {
      padding: 0.4rem 0.6rem;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      transition: all 0.3s;
    }

    .btn-edit {
      background: #3b82f6;
      color: white;
    }

    .btn-edit:hover {
      background: #2563eb;
      transform: scale(1.1);
    }

    .btn-toggle {
      background: #f59e0b;
      color: white;
    }

    .btn-toggle:hover {
      background: #d97706;
      transform: scale(1.1);
    }

    .btn-delete {
      background: #ef4444;
      color: white;
    }

    .btn-delete:hover {
      background: #dc2626;
      transform: scale(1.1);
    }

    .no-data {
      text-align: center;
      padding: 2rem !important;
      color: #999;
    }

    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.3s;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .modal-content {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      animation: slideUp 0.3s;
    }

    @keyframes slideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid #e0e0e0;
    }

    .modal-header h2 {
      margin: 0;
      color: #333;
    }

    .btn-close {
      background: none;
      border: none;
      font-size: 1.5rem;
      color: #999;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-close:hover {
      color: #333;
      transform: scale(1.2);
    }

    form {
      padding: 1.5rem;
    }

    .form-group {
      margin-bottom: 1rem;
      display: flex;
      flex-direction: column;
    }

    .form-group label {
      font-weight: 600;
      color: #333;
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
    }

    .form-input {
      padding: 0.75rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: all 0.3s;
      font-family: inherit;
    }

    .form-input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .form-group.checkbox {
      flex-direction: row;
      align-items: center;
    }

    .form-group.checkbox input[type="checkbox"] {
      width: auto;
      margin-right: 0.5rem;
      cursor: pointer;
    }

    .form-group.checkbox label {
      margin-bottom: 0;
      cursor: pointer;
    }

    .error {
      color: #ef4444;
      font-size: 0.85rem;
      margin-top: 0.25rem;
    }

    .modal-footer {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      border-top: 1px solid #e0e0e0;
      justify-content: flex-end;
    }

    .btn-cancel, .btn-save {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-cancel {
      background: #f0f0f0;
      color: #333;
    }

    .btn-cancel:hover {
      background: #e0e0e0;
    }

    .btn-save {
      background: #667eea;
      color: white;
    }

    .btn-save:hover:not(:disabled) {
      background: #5568d3;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102,126,234,0.4);
    }

    .btn-save:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @media (max-width: 768px) {
      .products-admin-container {
        padding: 1rem;
      }

      .page-header {
        flex-direction: column;
        align-items: stretch;
      }

      .btn-create {
        width: 100%;
      }

      .controls-section {
        flex-direction: column;
      }

      .search-input, .filter-select {
        min-width: 100%;
      }

      .form-row {
        grid-template-columns: 1fr;
      }

      .modal-content {
        width: 95%;
      }
    }
  `]
})
export class ProductsAdminPageComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  displayedProducts: Product[] = [];
  showForm = false;
  editingProduct: Product | null = null;
  searchTerm = '';
  filterCategory = '';
  sortBy = 'name';
  productForm: FormGroup;
  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private fb: FormBuilder
  ) {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      price: [0, Validators.required],
      stockQuantity: [0, Validators.required],
      barcode: ['', Validators.required],
      categoryId: [''],
      imageUrl: [''],
      active: [true]
    });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.products = data;
          this.filterProducts();
        },
        error: (err) => console.error('Failed to load products', err)
      });
  }

  filterProducts(): void {
    let filtered = this.products;

    if (this.searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    if (this.filterCategory) {
      filtered = filtered.filter(p => p.categoryId.toString() === this.filterCategory);
    }

    this.displayedProducts = filtered;
    this.sortProducts();
  }

  sortProducts(): void {
    switch (this.sortBy) {
      case 'price':
        this.displayedProducts.sort((a, b) => a.price - b.price);
        break;
      case 'stock':
        this.displayedProducts.sort((a, b) => a.stockQuantity - b.stockQuantity);
        break;
      default:
        this.displayedProducts.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  openCreateForm(): void {
    this.editingProduct = null;
    this.productForm.reset({ active: true });
    this.showForm = true;
  }

  editProduct(product: Product): void {
    this.editingProduct = product;
    this.productForm.patchValue(product);
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingProduct = null;
    this.productForm.reset();
  }

  saveProduct(): void {
    if (!this.productForm.valid) return;

    const productData = this.productForm.value;

    if (this.editingProduct) {
      this.productService.update(this.editingProduct.id, productData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadProducts();
            this.closeForm();
          },
          error: (err) => console.error('Failed to update product', err)
        });
    } else {
      this.productService.create(productData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadProducts();
            this.closeForm();
          },
          error: (err) => console.error('Failed to create product', err)
        });
    }
  }

  toggleStatus(product: Product): void {
    this.productService.update(product.id, { ...product, active: !product.active })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.loadProducts(),
        error: (err) => console.error('Failed to toggle product status', err)
      });
  }

  deleteProduct(id: number): void {
    if (!confirm('Are you sure you want to delete this product?')) return;

    this.productService.delete(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.loadProducts(),
        error: (err) => console.error('Failed to delete product', err)
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
