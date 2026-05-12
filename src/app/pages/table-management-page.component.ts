import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableService, Table, TableStatus } from '../../services/table.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-table-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="table-management-container">
      <div class="page-header">
        <h1>Table Management</h1>
        <div class="status-legend">
          <span class="legend-item available">Available</span>
          <span class="legend-item occupied">Occupied</span>
          <span class="legend-item reserved">Reserved</span>
          <span class="legend-item dirty">Dirty</span>
          <span class="legend-item maintenance">Maintenance</span>
        </div>
      </div>

      <!-- Location Filter -->
      <div class="location-filter">
        <select [(ngModel)]="selectedLocation" (change)="filterByLocation()" class="location-select">
          <option value="">All Locations</option>
          <option value="indoor">Indoor</option>
          <option value="terrace">Terrace</option>
          <option value="vip">VIP</option>
        </select>
        <div class="stats">
          <span>Total: {{ tables.length }}</span>
          <span>Available: {{ availableCount }}</span>
          <span>Occupied: {{ occupiedCount }}</span>
        </div>
      </div>

      <!-- Tables Grid -->
      <div class="tables-grid">
        <div 
          *ngFor="let table of displayedTables"
          class="table-card"
          [class]="'status-' + table.status.toLowerCase()"
          (click)="selectTable(table)"
          [class.selected]="selectedTable?.id === table.id"
          [draggable]="true"
          (dragstart)="onDragStart($event, table)"
          (dragover)="onDragOver($event)"
          (drop)="onDrop($event, table)"
        >
          <div class="table-number">T{{ table.tableNumber }}</div>
          <div class="table-capacity">{{ table.capacity }} Seats</div>
          <div class="table-status">{{ table.status }}</div>
          <div *ngIf="table.currentOrderId" class="table-order">Order #{{ table.currentOrderId }}</div>
        </div>
      </div>

      <!-- Table Details Panel -->
      <div *ngIf="selectedTable" class="details-panel">
        <div class="panel-header">
          <h3>Table {{ selectedTable.tableNumber }} Details</h3>
          <button (click)="selectedTable = null" class="btn-close">✕</button>
        </div>

        <div class="panel-content">
          <div class="detail-row">
            <label>Status:</label>
            <select [(ngModel)]="selectedTable.status" (change)="updateTableStatus()" class="status-select">
              <option value="AVAILABLE">Available</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="RESERVED">Reserved</option>
              <option value="DIRTY">Dirty</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </div>

          <div class="detail-row">
            <label>Location:</label>
            <span>{{ selectedTable.location }}</span>
          </div>

          <div class="detail-row">
            <label>Capacity:</label>
            <span>{{ selectedTable.capacity }} seats</span>
          </div>

          <div *ngIf="selectedTable.assignedServerId" class="detail-row">
            <label>Assigned Server:</label>
            <span>Server #{{ selectedTable.assignedServerId }}</span>
          </div>

          <div *ngIf="selectedTable.currentOrderId" class="detail-row">
            <label>Current Order:</label>
            <span>#{{ selectedTable.currentOrderId }}</span>
          </div>

          <div *ngIf="selectedTable.lastServedAt" class="detail-row">
            <label>Last Served:</label>
            <span>{{ selectedTable.lastServedAt | date:'short' }}</span>
          </div>

          <div class="detail-row">
            <label>Notes:</label>
            <textarea [(ngModel)]="selectedTable.notes" class="notes-input" placeholder="Add notes..."></textarea>
          </div>

          <div class="actions">
            <button 
              *ngIf="selectedTable.status === 'OCCUPIED'"
              (click)="printBill()"
              class="btn-action btn-bill"
            >
              Print Bill
            </button>
            <button 
              *ngIf="selectedTable.status === 'DIRTY'"
              (click)="cleanTable()"
              class="btn-action btn-clean"
            >
              Mark as Clean
            </button>
            <button 
              (click)="saveTableChanges()"
              class="btn-action btn-save"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .table-management-container {
      padding: 2rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
      color: white;
      margin: 0;
      font-size: 2rem;
    }

    .status-legend {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      align-items: center;
    }

    .legend-item {
      padding: 0.5rem 1rem;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
      color: white;
      background: rgba(255,255,255,0.2);
    }

    .legend-item.available {
      background: #10b981;
    }

    .legend-item.occupied {
      background: #f59e0b;
    }

    .legend-item.reserved {
      background: #3b82f6;
    }

    .legend-item.dirty {
      background: #ef4444;
    }

    .legend-item.maintenance {
      background: #6b7280;
    }

    .location-filter {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      margin-bottom: 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .location-select {
      padding: 0.75rem 1rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      cursor: pointer;
      transition: all 0.3s;
    }

    .location-select:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .stats {
      display: flex;
      gap: 1.5rem;
      color: #666;
      font-weight: 600;
    }

    .tables-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .table-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      text-align: center;
      cursor: move;
      transition: all 0.3s;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      border: 3px solid transparent;
      user-select: none;
    }

    .table-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 25px rgba(0,0,0,0.15);
    }

    .table-card.selected {
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.2);
    }

    .table-card.status-available {
      background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
      border-color: #10b981;
    }

    .table-card.status-occupied {
      background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%);
      border-color: #f59e0b;
    }

    .table-card.status-reserved {
      background: linear-gradient(135deg, #bfdbfe 0%, #93c5fd 100%);
      border-color: #3b82f6;
    }

    .table-card.status-dirty {
      background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
      border-color: #ef4444;
    }

    .table-card.status-maintenance {
      background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
      border-color: #6b7280;
    }

    .table-number {
      font-size: 1.5rem;
      font-weight: bold;
      color: #333;
      margin-bottom: 0.5rem;
    }

    .table-capacity {
      font-size: 0.9rem;
      color: #666;
      margin-bottom: 0.5rem;
    }

    .table-status {
      font-size: 0.85rem;
      font-weight: 600;
      color: #999;
      text-transform: uppercase;
      margin-bottom: 0.5rem;
    }

    .table-order {
      font-size: 0.85rem;
      color: #f59e0b;
      font-weight: 600;
      margin-top: 0.5rem;
    }

    .details-panel {
      position: fixed;
      right: 2rem;
      bottom: 2rem;
      width: 350px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      z-index: 100;
      max-height: 80vh;
      overflow-y: auto;
      animation: slideIn 0.3s;
    }

    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 2px solid #e0e0e0;
    }

    .panel-header h3 {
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

    .panel-content {
      padding: 1.5rem;
    }

    .detail-row {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .detail-row label {
      font-weight: 600;
      color: #333;
      font-size: 0.9rem;
    }

    .detail-row span {
      color: #666;
      padding: 0.5rem 0;
    }

    .status-select, .notes-input {
      padding: 0.75rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      font-family: inherit;
      transition: all 0.3s;
    }

    .status-select:focus, .notes-input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
    }

    .notes-input {
      resize: vertical;
      min-height: 80px;
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid #e0e0e0;
    }

    .btn-action {
      padding: 0.75rem 1rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
      color: white;
    }

    .btn-bill {
      background: #3b82f6;
    }

    .btn-bill:hover {
      background: #2563eb;
    }

    .btn-clean {
      background: #10b981;
    }

    .btn-clean:hover {
      background: #059669;
    }

    .btn-save {
      background: #667eea;
    }

    .btn-save:hover {
      background: #5568d3;
    }

    @media (max-width: 1024px) {
      .details-panel {
        width: 100%;
        right: 0;
        bottom: 0;
        border-radius: 12px 12px 0 0;
      }
    }

    @media (max-width: 768px) {
      .table-management-container {
        padding: 1rem;
      }

      .tables-grid {
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 1rem;
      }

      .page-header {
        flex-direction: column;
        align-items: stretch;
      }

      .status-legend {
        flex-direction: column;
        align-items: stretch;
      }

      .location-filter {
        flex-direction: column;
        align-items: stretch;
      }

      .status-legend {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
      }
    }
  `]
})
export class TableManagementPageComponent implements OnInit, OnDestroy {
  tables: Table[] = [];
  displayedTables: Table[] = [];
  selectedTable: Table | null = null;
  selectedLocation = '';
  availableCount = 0;
  occupiedCount = 0;
  private draggedTable: Table | null = null;
  private destroy$ = new Subject<void>();

  constructor(private tableService: TableService) { }

  ngOnInit(): void {
    this.loadTables();
  }

  loadTables(): void {
    this.tableService.getAllTables()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.tables = data;
          this.filterByLocation();
          this.updateStats();
        },
        error: (err) => console.error('Failed to load tables', err)
      });
  }

  filterByLocation(): void {
    if (this.selectedLocation) {
      this.displayedTables = this.tables.filter(t => t.location === this.selectedLocation);
    } else {
      this.displayedTables = [...this.tables];
    }
    this.updateStats();
  }

  updateStats(): void {
    this.availableCount = this.displayedTables.filter(t => t.status === 'AVAILABLE').length;
    this.occupiedCount = this.displayedTables.filter(t => t.status === 'OCCUPIED').length;
  }

  selectTable(table: Table): void {
    this.selectedTable = { ...table };
  }

  onDragStart(event: DragEvent, table: Table): void {
    this.draggedTable = table;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDrop(event: DragEvent, targetTable: Table): void {
    event.preventDefault();
    if (this.draggedTable && this.draggedTable.id !== targetTable.id) {
      this.mergeOrSwapTables();
    }
  }

  private mergeOrSwapTables(): void {
    if (this.draggedTable && this.selectedTable) {
      console.log('Merge/Swap operation would happen here');
      // Implementation for merging or swapping tables
    }
  }

  updateTableStatus(): void {
    if (!this.selectedTable) return;

    this.tableService.updateTableStatus(this.selectedTable.id, this.selectedTable.status as TableStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          const index = this.tables.findIndex(t => t.id === this.selectedTable!.id);
          if (index > -1) {
            this.tables[index] = this.selectedTable!;
          }
          this.filterByLocation();
        },
        error: (err) => console.error('Failed to update table status', err)
      });
  }

  cleanTable(): void {
    if (!this.selectedTable) return;

    this.tableService.cleanTable(this.selectedTable.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.selectedTable = updated;
          this.loadTables();
        },
        error: (err) => console.error('Failed to clean table', err)
      });
  }

  printBill(): void {
    if (!this.selectedTable) return;

    this.tableService.printTableBill(this.selectedTable.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `table-${this.selectedTable!.tableNumber}-bill.pdf`;
          link.click();
        },
        error: (err) => console.error('Failed to print bill', err)
      });
  }

  saveTableChanges(): void {
    if (!this.selectedTable) return;

    this.tableService.updateTable(this.selectedTable.id, this.selectedTable)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadTables();
          this.selectedTable = null;
        },
        error: (err) => console.error('Failed to save table changes', err)
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
