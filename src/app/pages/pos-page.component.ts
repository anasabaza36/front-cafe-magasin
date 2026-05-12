import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { OrderService } from '../../services/order.service';
import { PaymentService } from '../../services/payment.service';
import { NotificationService } from '../../services/notification.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface CartItem {
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

type PaymentMethod = 'CASH' | 'CARD' | 'QR_CODE';

@Component({
  selector: 'app-pos-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="pos-container">
      <!-- Left: Product Search & Catalog -->
      <div class="products-section">
        <div class="search-bar">
          <input 
            type="text" 
            placeholder="Search products or barcode..."
            [(ngModel)]="searchTerm"
            (keyup)="searchProducts()"
            class="search-input"
          />
          <button (click)="scanBarcode()" class="btn-scan">📱 Scan</button>
        </div>

        <!-- Products Grid -->
        <div class="products-grid">
          <div 
            *ngFor="let product of filteredProducts"
            class="product-card"
            (click)="addToCart(product)"
          >
            <div class="product-image">
              <img [src]="product.imageUrl || 'https://via.placeholder.com/100'" alt="{{ product.name }}" />
            </div>
            <div class="product-info">
              <h4>{{ product.name }}</h4>
              <p class="price">{{ product.price | currency }}</p>
              <span class="stock" [class.low-stock]="product.stockQuantity < 5">
                Stock: {{ product.stockQuantity }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Cart & Payment -->
      <div class="cart-section">
        <!-- Cart Items -->
        <div class="cart-items">
          <h3>Shopping Cart</h3>
          <div *ngIf="cart.length === 0" class="empty-cart">
            <p>Cart is empty</p>
          </div>
          <div *ngFor="let item of cart; let i = index" class="cart-item">
            <div class="item-info">
              <h5>{{ item.productName }}</h5>
              <p>{{ item.price | currency }} × {{ item.quantity }}</p>
            </div>
            <div class="item-actions">
              <button (click)="decreaseQuantity(i)" class="btn-qty">−</button>
              <span>{{ item.quantity }}</span>
              <button (click)="increaseQuantity(i)" class="btn-qty">+</button>
              <button (click)="removeFromCart(i)" class="btn-remove">✕</button>
            </div>
            <div class="item-subtotal">{{ item.subtotal | currency }}</div>
          </div>
        </div>

        <!-- Discount Section -->
        <div class="discount-section">
          <h4>Discount</h4>
          <div class="discount-options">
            <input 
              type="number" 
              [(ngModel)]="discountPercent" 
              placeholder="%" 
              min="0" 
              max="100"
              (change)="calculateTotals()"
              class="discount-input"
            />
            <input 
              type="number" 
              [(ngModel)]="discountAmount" 
              placeholder="Amount"
              (change)="calculateTotals()"
              class="discount-input"
            />
          </div>
          <p class="discount-label">Discount: {{ (discountAmount + (subtotal * discountPercent / 100)) | currency }}</p>
        </div>

        <!-- Totals -->
        <div class="totals-section">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>{{ subtotal | currency }}</span>
          </div>
          <div class="total-row">
            <span>Tax (20%):</span>
            <span>{{ taxAmount | currency }}</span>
          </div>
          <div class="total-row total">
            <span>TOTAL:</span>
            <span>{{ total | currency }}</span>
          </div>
        </div>

        <!-- Payment Section -->
        <div class="payment-section">
          <h4>Payment Method</h4>
          <div class="payment-buttons">
            <button 
              *ngFor="let method of paymentMethods"
              (click)="selectPaymentMethod(method)"
              class="btn-payment"
              [class.active]="selectedPaymentMethod === method"
            >
              {{ getPaymentMethodLabel(method) }}
            </button>
          </div>

          <!-- Cash Payment -->
          <div *ngIf="selectedPaymentMethod === 'CASH'" class="cash-input">
            <input 
              type="number" 
              [(ngModel)]="cashReceived" 
              placeholder="Amount Received"
              class="amount-input"
            />
            <div *ngIf="cashReceived >= total" class="change-info">
              Change: {{ (cashReceived - total) | currency }}
            </div>
          </div>

          <!-- Card Payment -->
          <div *ngIf="selectedPaymentMethod === 'CARD'" class="card-input">
            <button class="btn-card-reader" (click)="processCardPayment()">
              💳 Tap Card Reader
            </button>
          </div>

          <!-- QR Payment -->
          <div *ngIf="selectedPaymentMethod === 'QR_CODE'" class="qr-input">
            <button class="btn-qr-reader" (click)="processQRPayment()">
              📲 Scan QR Code
            </button>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="action-buttons">
          <button (click)="clearCart()" class="btn-clear">Clear Cart</button>
          <button 
            (click)="checkout()" 
            class="btn-checkout"
            [disabled]="cart.length === 0 || !selectedPaymentMethod"
          >
            Complete Payment
          </button>
        </div>

        <!-- Recent Transactions -->
        <div class="recent-transactions">
          <h4>Recent Transactions</h4>
          <div *ngFor="let transaction of recentTransactions | slice:0:5" class="transaction-item">
            <span>Order #{{ transaction.orderId }}</span>
            <span>{{ transaction.amount | currency }}</span>
            <span class="time">{{ transaction.timestamp | date:'short' }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pos-container {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 1rem;
      padding: 1rem;
      background: #f5f7fa;
      min-height: 100vh;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .products-section {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .search-bar {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }

    .search-input {
      flex: 1;
      padding: 0.75rem 1rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: all 0.3s;
    }

    .search-input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .btn-scan {
      padding: 0.75rem 1.5rem;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-scan:hover {
      background: #5568d3;
      transform: translateY(-2px);
    }

    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 1rem;
      overflow-y: auto;
      padding-right: 0.5rem;
    }

    .products-grid::-webkit-scrollbar {
      width: 6px;
    }

    .products-grid::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 3px;
    }

    .products-grid::-webkit-scrollbar-thumb {
      background: #ccc;
      border-radius: 3px;
    }

    .product-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 0.75rem;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s;
      color: white;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .product-card:hover {
      transform: scale(1.05);
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    }

    .product-image {
      width: 100%;
      height: 80px;
      border-radius: 6px;
      overflow: hidden;
      background: rgba(255,255,255,0.1);
    }

    .product-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .product-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .product-info h4 {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .price {
      margin: 0;
      font-size: 0.9rem;
      font-weight: bold;
    }

    .stock {
      font-size: 0.75rem;
      opacity: 0.9;
    }

    .stock.low-stock {
      color: #fecaca;
      font-weight: 600;
    }

    .cart-section {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      display: flex;
      flex-direction: column;
      gap: 1rem;
      overflow-y: auto;
    }

    .cart-section h3 {
      margin: 0;
      color: #333;
      font-size: 1.2rem;
    }

    .cart-items {
      flex: 1;
      overflow-y: auto;
      padding-right: 0.5rem;
    }

    .empty-cart {
      text-align: center;
      color: #999;
      padding: 2rem 0;
    }

    .cart-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem;
      background: #f9f9f9;
      border-radius: 8px;
      margin-bottom: 0.75rem;
      gap: 0.75rem;
    }

    .item-info {
      flex: 1;
    }

    .item-info h5 {
      margin: 0 0 0.25rem 0;
      color: #333;
      font-size: 0.9rem;
    }

    .item-info p {
      margin: 0;
      color: #999;
      font-size: 0.85rem;
    }

    .item-actions {
      display: flex;
      gap: 0.25rem;
      align-items: center;
    }

    .btn-qty {
      padding: 0.25rem 0.5rem;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-weight: bold;
      font-size: 0.85rem;
      transition: all 0.2s;
    }

    .btn-qty:hover {
      background: #5568d3;
    }

    .btn-remove {
      padding: 0.25rem 0.5rem;
      background: #ef4444;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.85rem;
      transition: all 0.2s;
    }

    .btn-remove:hover {
      background: #dc2626;
    }

    .item-subtotal {
      font-weight: 600;
      color: #333;
      min-width: 70px;
      text-align: right;
    }

    .discount-section {
      background: #f0f4ff;
      padding: 0.75rem;
      border-radius: 8px;
    }

    .discount-section h4 {
      margin: 0 0 0.5rem 0;
      color: #667eea;
      font-size: 0.9rem;
    }

    .discount-options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }

    .discount-input {
      padding: 0.5rem;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 0.9rem;
    }

    .discount-label {
      margin: 0.5rem 0 0 0;
      color: #667eea;
      font-weight: 600;
      font-size: 0.9rem;
    }

    .totals-section {
      background: #f0f4ff;
      padding: 0.75rem;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }

    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: #666;
      font-size: 0.9rem;
      margin-bottom: 0.5rem;
    }

    .total-row.total {
      border-top: 2px solid #ccc;
      padding-top: 0.5rem;
      margin-top: 0.5rem;
      font-size: 1.1rem;
      font-weight: bold;
      color: #333;
    }

    .payment-section {
      background: #f0f4ff;
      padding: 0.75rem;
      border-radius: 8px;
    }

    .payment-section h4 {
      margin: 0 0 0.5rem 0;
      color: #667eea;
      font-size: 0.9rem;
    }

    .payment-buttons {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }

    .btn-payment {
      padding: 0.5rem;
      background: white;
      border: 2px solid #e0e0e0;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      font-size: 0.85rem;
      transition: all 0.3s;
    }

    .btn-payment:hover {
      border-color: #667eea;
    }

    .btn-payment.active {
      background: #667eea;
      color: white;
      border-color: #667eea;
    }

    .cash-input, .card-input, .qr-input {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .amount-input {
      padding: 0.5rem;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 0.9rem;
    }

    .change-info {
      text-align: center;
      color: #10b981;
      font-weight: 600;
      font-size: 0.9rem;
    }

    .btn-card-reader, .btn-qr-reader {
      padding: 0.75rem;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 6px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-card-reader:hover, .btn-qr-reader:hover {
      background: #5568d3;
    }

    .action-buttons {
      display: grid;
      grid-template-columns: 1fr 2fr;
      gap: 0.5rem;
    }

    .btn-clear, .btn-checkout {
      padding: 0.75rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-clear {
      background: #f0f0f0;
      color: #333;
    }

    .btn-clear:hover {
      background: #e0e0e0;
    }

    .btn-checkout {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      font-size: 1rem;
    }

    .btn-checkout:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    }

    .btn-checkout:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .recent-transactions {
      background: #f9f9f9;
      padding: 0.75rem;
      border-radius: 8px;
      max-height: 150px;
      overflow-y: auto;
    }

    .recent-transactions h4 {
      margin: 0 0 0.5rem 0;
      color: #666;
      font-size: 0.9rem;
    }

    .transaction-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0;
      font-size: 0.85rem;
      color: #666;
      border-bottom: 1px solid #e0e0e0;
    }

    .transaction-item .time {
      color: #999;
      font-size: 0.75rem;
    }

    @media (max-width: 1024px) {
      .pos-container {
        grid-template-columns: 1fr;
      }

      .products-grid {
        grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      }

      .payment-buttons {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media (max-width: 768px) {
      .pos-container {
        padding: 0.5rem;
      }

      .products-section, .cart-section {
        padding: 1rem;
      }

      .products-grid {
        grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
      }

      .action-buttons {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class PosPageComponent implements OnInit, OnDestroy {
  products: any[] = [];
  filteredProducts: any[] = [];
  cart: CartItem[] = [];
  searchTerm = '';
  subtotal = 0;
  taxAmount = 0;
  total = 0;
  discountPercent = 0;
  discountAmount = 0;
  selectedPaymentMethod: PaymentMethod | null = null;
  cashReceived = 0;
  paymentMethods: PaymentMethod[] = ['CASH', 'CARD', 'QR_CODE'];
  recentTransactions: any[] = [];
  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private orderService: OrderService,
    private paymentService: PaymentService,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.loadProducts();
    this.loadRecentTransactions();
  }

  loadProducts(): void {
    this.productService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.products = data;
          this.filteredProducts = data;
        },
        error: (err) => console.error('Failed to load products', err)
      });
  }

  loadRecentTransactions(): void {
    this.paymentService.getPaymentHistory(5)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.recentTransactions = data;
        },
        error: (err) => console.error('Failed to load recent transactions', err)
      });
  }

  searchProducts(): void {
    if (!this.searchTerm.trim()) {
      this.filteredProducts = this.products;
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredProducts = this.products.filter(p =>
      p.name.toLowerCase().includes(term) ||
      p.barcode?.includes(this.searchTerm)
    );
  }

  scanBarcode(): void {
    const barcode = prompt('Enter barcode:');
    if (barcode) {
      const product = this.products.find(p => p.barcode === barcode);
      if (product) {
        this.addToCart(product);
        this.notificationService.showSuccessNotification(`${product.name} added to cart`);
      } else {
        this.notificationService.showErrorNotification('Product not found');
      }
    }
  }

  addToCart(product: any): void {
    const existingItem = this.cart.find(item => item.productId === product.id);

    if (existingItem) {
      existingItem.quantity++;
      existingItem.subtotal = existingItem.price * existingItem.quantity;
    } else {
      this.cart.push({
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: 1,
        subtotal: product.price
      });
    }

    this.calculateTotals();
  }

  increaseQuantity(index: number): void {
    this.cart[index].quantity++;
    this.cart[index].subtotal = this.cart[index].price * this.cart[index].quantity;
    this.calculateTotals();
  }

  decreaseQuantity(index: number): void {
    if (this.cart[index].quantity > 1) {
      this.cart[index].quantity--;
      this.cart[index].subtotal = this.cart[index].price * this.cart[index].quantity;
    } else {
      this.removeFromCart(index);
    }
    this.calculateTotals();
  }

  removeFromCart(index: number): void {
    this.cart.splice(index, 1);
    this.calculateTotals();
  }

  clearCart(): void {
    if (confirm('Clear entire cart?')) {
      this.cart = [];
      this.discountPercent = 0;
      this.discountAmount = 0;
      this.selectedPaymentMethod = null;
      this.cashReceived = 0;
      this.calculateTotals();
    }
  }

  calculateTotals(): void {
    this.subtotal = this.cart.reduce((sum, item) => sum + item.subtotal, 0);
    const discount = this.discountAmount + (this.subtotal * this.discountPercent / 100);
    const afterDiscount = this.subtotal - discount;
    this.taxAmount = afterDiscount * 0.20; // 20% tax
    this.total = afterDiscount + this.taxAmount;
  }

  selectPaymentMethod(method: PaymentMethod): void {
    this.selectedPaymentMethod = method;
  }

  getPaymentMethodLabel(method: PaymentMethod): string {
    const labels: Record<PaymentMethod, string> = {
      'CASH': '💵 Cash',
      'CARD': '💳 Card',
      'QR_CODE': '📲 QR Code'
    };
    return labels[method];
  }

  processCardPayment(): void {
    this.notificationService.showSuccessNotification('Card payment processed');
  }

  processQRPayment(): void {
    this.notificationService.showSuccessNotification('QR payment processed');
  }

  checkout(): void {
    if (this.cart.length === 0) {
      this.notificationService.showErrorNotification('Cart is empty');
      return;
    }

    if (this.selectedPaymentMethod === 'CASH' && this.cashReceived < this.total) {
      this.notificationService.showErrorNotification('Insufficient cash received');
      return;
    }

    // Create order
    const orderData = {
      subtotal: this.subtotal,
      taxAmount: this.taxAmount,
      discountAmount: this.discountAmount + (this.subtotal * this.discountPercent / 100),
      total: this.total
    };

    this.orderService.create(orderData as any)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (order) => {
          // Process payment
          this.paymentService.processPayment({
            orderId: order.id,
            amount: this.total,
            method: this.selectedPaymentMethod!
          })
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (payment) => {
                // Generate invoice
                this.paymentService.generateInvoice(order.id)
                  .pipe(takeUntil(this.destroy$))
                  .subscribe({
                    next: (invoice) => {
                      this.notificationService.showSuccessNotification('Order completed successfully!');
                      this.clearCart();
                      this.loadRecentTransactions();
                    },
                    error: (err) => console.error('Failed to generate invoice', err)
                  });
              },
              error: (err) => this.notificationService.showErrorNotification('Payment failed')
            });
        },
        error: (err) => this.notificationService.showErrorNotification('Failed to create order')
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
