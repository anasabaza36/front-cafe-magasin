import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReservationService, Reservation } from '../../services/reservation.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-reservations-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="reservations-container">
      <div class="page-header">
        <h1>Reservations Management</h1>
        <button (click)="openAddForm()" class="btn-add">+ New Reservation</button>
      </div>

      <!-- Date Filter -->
      <div class="controls-section">
        <input 
          type="date" 
          [(ngModel)]="selectedDate"
          (change)="filterByDate()"
          class="date-input"
        />
        <select [(ngModel)]="filterStatus" (change)="filterReservations()" class="filter-select">
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      <!-- Reservations Table -->
      <div class="table-wrapper">
        <table class="reservations-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Guest Name</th>
              <th>Phone</th>
              <th>Guests</th>
              <th>Table</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let reservation of displayedReservations">
              <td>{{ reservation.reservationDate | date:'short' }}</td>
              <td>{{ reservation.reservationTime }}</td>
              <td>{{ reservation.guestName }}</td>
              <td>{{ reservation.guestPhone }}</td>
              <td>{{ reservation.numberOfGuests }}</td>
              <td>#{{ reservation.tableId || '-' }}</td>
              <td>
                <span class="status-badge" [class]="'status-' + reservation.status.toLowerCase()">
                  {{ reservation.status }}
                </span>
              </td>
              <td class="actions">
                <button (click)="editReservation(reservation)" class="btn-edit" title="Edit">✎</button>
                <button 
                  *ngIf="reservation.status !== 'CONFIRMED'"
                  (click)="confirmReservation(reservation.id)"
                  class="btn-confirm"
                  title="Confirm"
                >
                  ✓
                </button>
                <button 
                  *ngIf="reservation.status !== 'CANCELLED'"
                  (click)="cancelReservation(reservation)"
                  class="btn-cancel"
                  title="Cancel"
                >
                  ✕
                </button>
              </td>
            </tr>
            <tr *ngIf="displayedReservations.length === 0">
              <td colspan="8" class="no-data">No reservations found</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Reservation Form Modal -->
      <div *ngIf="showForm" class="modal-overlay" (click)="closeForm()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingReservation ? 'Edit Reservation' : 'New Reservation' }}</h2>
            <button (click)="closeForm()" class="btn-close">✕</button>
          </div>

          <form [formGroup]="reservationForm" (ngSubmit)="saveReservation()">
            <div class="form-row">
              <div class="form-group">
                <label>Guest Name *</label>
                <input type="text" formControlName="guestName" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Email *</label>
                <input type="email" formControlName="guestEmail" class="form-input" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Phone *</label>
                <input type="tel" formControlName="guestPhone" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Number of Guests *</label>
                <input type="number" formControlName="numberOfGuests" class="form-input" min="1" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Reservation Date *</label>
                <input type="date" formControlName="reservationDate" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Reservation Time *</label>
                <input type="time" formControlName="reservationTime" class="form-input" required />
              </div>
            </div>

            <div class="form-group">
              <label>Special Requests</label>
              <textarea formControlName="specialRequests" class="form-input" rows="3"></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" (click)="closeForm()" class="btn-cancel-btn">Cancel</button>
              <button type="submit" [disabled]="reservationForm.invalid" class="btn-save">
                {{ editingReservation ? 'Update' : 'Create' }} Reservation
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reservations-container {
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

    .btn-add {
      padding: 0.75rem 1.5rem;
      background: #667eea;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-add:hover {
      background: #5568d3;
      transform: translateY(-2px);
    }

    .controls-section {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
    }

    .date-input, .filter-select {
      padding: 0.75rem 1rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: all 0.3s;
    }

    .date-input:focus, .filter-select:focus {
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

    .reservations-table {
      width: 100%;
      border-collapse: collapse;
    }

    .reservations-table thead {
      background: #f5f5f5;
    }

    .reservations-table th {
      padding: 1rem;
      text-align: left;
      font-weight: 600;
      color: #333;
      border-bottom: 2px solid #e0e0e0;
    }

    .reservations-table td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f0f0f0;
      color: #666;
    }

    .reservations-table tbody tr:hover {
      background: #f9f9f9;
    }

    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .status-pending {
      background: #fef3c7;
      color: #92400e;
    }

    .status-confirmed {
      background: #d1fae5;
      color: #059669;
    }

    .status-cancelled {
      background: #fee2e2;
      color: #dc2626;
    }

    .status-completed {
      background: #dbeafe;
      color: #0c4a6e;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn-edit, .btn-confirm, .btn-cancel {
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

    .btn-confirm {
      background: #10b981;
      color: white;
    }

    .btn-cancel {
      background: #ef4444;
      color: white;
    }

    .no-data {
      text-align: center;
      padding: 2rem !important;
      color: #999;
    }

    /* Modal */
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
    }

    .modal-content {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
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
      font-family: inherit;
      transition: all 0.3s;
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

    .modal-footer {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      border-top: 1px solid #e0e0e0;
      justify-content: flex-end;
    }

    .btn-cancel-btn, .btn-save {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-cancel-btn {
      background: #f0f0f0;
      color: #333;
    }

    .btn-save {
      background: #667eea;
      color: white;
    }

    .btn-save:hover:not(:disabled) {
      background: #5568d3;
    }

    .btn-save:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @media (max-width: 768px) {
      .reservations-container {
        padding: 1rem;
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
export class ReservationsAdminPageComponent implements OnInit, OnDestroy {
  reservations: Reservation[] = [];
  displayedReservations: Reservation[] = [];
  showForm = false;
  editingReservation: Reservation | null = null;
  selectedDate: string;
  filterStatus = '';
  reservationForm: FormGroup;
  private destroy$ = new Subject<void>();

  constructor(
    private reservationService: ReservationService,
    private fb: FormBuilder
  ) {
    const today = new Date().toISOString().split('T')[0];
    this.selectedDate = today;
    this.reservationForm = this.fb.group({
      guestName: ['', Validators.required],
      guestEmail: ['', [Validators.required, Validators.email]],
      guestPhone: ['', Validators.required],
      numberOfGuests: [2, [Validators.required, Validators.min(1)]],
      reservationDate: ['', Validators.required],
      reservationTime: ['', Validators.required],
      specialRequests: ['']
    });
  }

  ngOnInit(): void {
    this.loadReservations();
  }

  loadReservations(): void {
    this.reservationService.getAllReservations()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.reservations = data.content || data;
          this.filterReservations();
        },
        error: (err) => console.error('Failed to load reservations', err)
      });
  }

  filterByDate(): void {
    this.filterReservations();
  }

  filterReservations(): void {
    let filtered = this.reservations;

    if (this.selectedDate) {
      const dateStr = new Date(this.selectedDate).toDateString();
      filtered = filtered.filter(r =>
        new Date(r.reservationDate).toDateString() === dateStr
      );
    }

    if (this.filterStatus) {
      filtered = filtered.filter(r => r.status === this.filterStatus);
    }

    this.displayedReservations = filtered.sort((a, b) =>
      new Date(a.reservationDate).getTime() - new Date(b.reservationDate).getTime()
    );
  }

  openAddForm(): void {
    this.editingReservation = null;
    this.reservationForm.reset({
      numberOfGuests: 2,
      reservationDate: this.selectedDate
    });
    this.showForm = true;
  }

  editReservation(reservation: Reservation): void {
    this.editingReservation = reservation;
    const dateStr = new Date(reservation.reservationDate).toISOString().split('T')[0];
    this.reservationForm.patchValue({
      ...reservation,
      reservationDate: dateStr
    });
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingReservation = null;
    this.reservationForm.reset();
  }

  saveReservation(): void {
    if (!this.reservationForm.valid) return;

    const data = this.reservationForm.value;

    if (this.editingReservation) {
      this.reservationService.updateReservation(this.editingReservation.id, data)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadReservations();
            this.closeForm();
          },
          error: (err) => console.error('Failed to update reservation', err)
        });
    } else {
      this.reservationService.createReservation(data as any)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadReservations();
            this.closeForm();
          },
          error: (err) => console.error('Failed to create reservation', err)
        });
    }
  }

  confirmReservation(id: number): void {
    this.reservationService.updateReservationStatus(id, 'CONFIRMED')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.loadReservations(),
        error: (err) => console.error('Failed to confirm reservation', err)
      });
  }

  cancelReservation(reservation: Reservation): void {
    const reason = prompt('Reason for cancellation:');
    if (!reason) return;

    this.reservationService.cancelReservation(reservation.id, reason)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.loadReservations(),
        error: (err) => console.error('Failed to cancel reservation', err)
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
