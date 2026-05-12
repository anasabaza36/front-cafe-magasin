import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AnalyticsService } from '../../services/analytics.service';
import { OrderService } from '../../services/order.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-analytics-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="analytics-container">
      <h1>Analytics & Reporting</h1>
      
      <!-- Date Range Filter -->
      <div class="filter-section">
        <div class="filter-group">
          <label>Start Date:</label>
          <input type="date" [(ngModel)]="startDate" (change)="loadAnalytics()" />
        </div>
        <div class="filter-group">
          <label>End Date:</label>
          <input type="date" [(ngModel)]="endDate" (change)="loadAnalytics()" />
        </div>
        <button (click)="loadAnalytics()" class="btn-primary">Load Report</button>
        <button (click)="exportPdf()" class="btn-secondary">Export PDF</button>
        <button (click)="exportExcel()" class="btn-secondary">Export Excel</button>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Total Revenue</div>
          <div class="kpi-value">{{ analytics?.totalRevenue | currency }}</div>
          <div class="kpi-change positive">+12.5%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Orders</div>
          <div class="kpi-value">{{ analytics?.totalOrders }}</div>
          <div class="kpi-change positive">+8.2%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Average Order Value</div>
          <div class="kpi-value">{{ analytics?.averageOrderValue | currency }}</div>
          <div class="kpi-change neutral">0%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Customers</div>
          <div class="kpi-value">{{ analytics?.customerMetrics?.totalCustomers }}</div>
          <div class="kpi-change positive">+5.3%</div>
        </div>
      </div>

      <!-- Charts Section -->
      <div class="charts-grid">
        <!-- Revenue by Day -->
        <div class="chart-card">
          <h3>Revenue Trend</h3>
          <div class="chart-placeholder">
            <canvas id="revenueChart"></canvas>
          </div>
        </div>

        <!-- Revenue by Category -->
        <div class="chart-card">
          <h3>Revenue by Category</h3>
          <div class="chart-placeholder">
            <canvas id="categoryChart"></canvas>
          </div>
        </div>

        <!-- Payment Methods -->
        <div class="chart-card">
          <h3>Payment Methods</h3>
          <div class="chart-placeholder">
            <canvas id="paymentChart"></canvas>
          </div>
        </div>

        <!-- Orders Status -->
        <div class="chart-card">
          <h3>Order Status Distribution</h3>
          <div class="chart-placeholder">
            <canvas id="statusChart"></canvas>
          </div>
        </div>
      </div>

      <!-- Top Products Table -->
      <div class="table-section">
        <h3>Top 10 Products</h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity Sold</th>
              <th>Revenue</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of analytics?.topProducts">
              <td>{{ product.name }}</td>
              <td>{{ product.quantity }}</td>
              <td>{{ product.revenue | currency }}</td>
              <td>{{ (product.revenue / analytics.totalRevenue * 100) | number:'1.1-1' }}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Customer Metrics -->
      <div class="metrics-section">
        <div class="metric-card">
          <h4>Customer Insights</h4>
          <p>New Customers: {{ analytics?.customerMetrics?.newCustomers }}</p>
          <p>Returning Customers: {{ analytics?.customerMetrics?.returningCustomers }}</p>
          <p>Retention Rate: {{ ((analytics?.customerMetrics?.returningCustomers || 0) / (analytics?.customerMetrics?.totalCustomers || 1) * 100) | number:'1.1-1' }}%</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .analytics-container {
      padding: 2rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
    }

    h1 {
      color: white;
      margin-bottom: 2rem;
      font-size: 2rem;
    }

    .filter-section {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      margin-bottom: 2rem;
      display: flex;
      gap: 1rem;
      align-items: flex-end;
      flex-wrap: wrap;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .filter-group label {
      font-weight: 600;
      color: #333;
      font-size: 0.9rem;
    }

    .filter-group input {
      padding: 0.75rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: all 0.3s;
    }

    .filter-group input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .btn-primary, .btn-secondary {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-primary {
      background: #667eea;
      color: white;
    }

    .btn-primary:hover {
      background: #5568d3;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102,126,234,0.4);
    }

    .btn-secondary {
      background: #f0f0f0;
      color: #333;
      margin-left: 0.5rem;
    }

    .btn-secondary:hover {
      background: #e0e0e0;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .kpi-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      transition: all 0.3s;
    }

    .kpi-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 25px rgba(0,0,0,0.15);
    }

    .kpi-label {
      color: #666;
      font-size: 0.9rem;
      font-weight: 500;
      margin-bottom: 0.5rem;
    }

    .kpi-value {
      font-size: 1.8rem;
      font-weight: bold;
      color: #333;
      margin-bottom: 0.5rem;
    }

    .kpi-change {
      font-size: 0.85rem;
      font-weight: 600;
    }

    .kpi-change.positive {
      color: #10b981;
    }

    .kpi-change.negative {
      color: #ef4444;
    }

    .kpi-change.neutral {
      color: #999;
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .chart-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .chart-card h3 {
      margin-bottom: 1rem;
      color: #333;
    }

    .chart-placeholder {
      background: #f9f9f9;
      padding: 1rem;
      border-radius: 8px;
      min-height: 250px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #999;
    }

    .table-section {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      margin-bottom: 2rem;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      overflow-x: auto;
    }

    .table-section h3 {
      margin-bottom: 1rem;
      color: #333;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
    }

    .data-table thead {
      background: #f5f5f5;
    }

    .data-table th {
      padding: 1rem;
      text-align: left;
      font-weight: 600;
      color: #333;
      border-bottom: 2px solid #e0e0e0;
    }

    .data-table td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f0f0f0;
    }

    .data-table tbody tr:hover {
      background: #f9f9f9;
    }

    .metrics-section {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
    }

    .metric-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .metric-card h4 {
      color: #333;
      margin-bottom: 1rem;
    }

    .metric-card p {
      color: #666;
      margin-bottom: 0.5rem;
      display: flex;
      justify-content: space-between;
    }

    @media (max-width: 768px) {
      .analytics-container {
        padding: 1rem;
      }

      h1 {
        font-size: 1.5rem;
      }

      .filter-section {
        flex-direction: column;
        align-items: stretch;
      }

      .btn-secondary {
        margin-left: 0;
      }

      .charts-grid {
        grid-template-columns: 1fr;
      }

      .kpi-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AnalyticsPageComponent implements OnInit, OnDestroy {
  analytics: any;
  startDate: string;
  endDate: string;
  private destroy$ = new Subject<void>();

  constructor(
    private analyticsService: AnalyticsService,
    private orderService: OrderService
  ) {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    this.endDate = today.toISOString().split('T')[0];
    this.startDate = thirtyDaysAgo.toISOString().split('T')[0];
  }

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.analyticsService.getCustomDateRangeAnalytics(this.startDate, this.endDate)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.analytics = data;
          this.initCharts();
        },
        error: (err) => console.error('Failed to load analytics', err)
      });
  }

  private initCharts(): void {
    // Charts will be initialized here with Chart.js
    // This is a placeholder for now
  }

  exportPdf(): void {
    this.analyticsService.exportAnalyticsPdf(this.startDate, this.endDate)
      .pipe(takeUntil(this.destroy$))
      .subscribe(blob => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-${this.startDate}-${this.endDate}.pdf`;
        link.click();
      });
  }

  exportExcel(): void {
    this.analyticsService.exportAnalyticsExcel(this.startDate, this.endDate)
      .pipe(takeUntil(this.destroy$))
      .subscribe(blob => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `analytics-${this.startDate}-${this.endDate}.xlsx`;
        link.click();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
