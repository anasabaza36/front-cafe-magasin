import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EmployeeService, Employee, UserRole } from '../../services/employee.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-employees-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="employees-container">
      <div class="page-header">
        <h1>Employees Management</h1>
        <button (click)="openAddEmployeeForm()" class="btn-add">+ Add Employee</button>
      </div>

      <!-- Search & Filter -->
      <div class="controls-section">
        <input 
          type="text" 
          placeholder="Search employees..." 
          [(ngModel)]="searchTerm"
          (input)="filterEmployees()"
          class="search-input"
        />
        <select [(ngModel)]="filterRole" (change)="filterEmployees()" class="filter-select">
          <option value="">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="MANAGER">Manager</option>
          <option value="CAISSIER">Caissier</option>
          <option value="SERVEUR">Serveur</option>
          <option value="CLIENT">Client</option>
        </select>
      </div>

      <!-- Employees Table -->
      <div class="table-wrapper">
        <table class="employees-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Hire Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let employee of displayedEmployees">
              <td>{{ employee.firstName }} {{ employee.lastName }}</td>
              <td>{{ employee.email }}</td>
              <td>{{ employee.phone }}</td>
              <td>
                <span class="role-badge" [class]="'role-' + employee.role.toLowerCase()">
                  {{ employee.role }}
                </span>
              </td>
              <td>{{ employee.department }}</td>
              <td>
                <span class="status-badge" [class.active]="employee.status === 'ACTIVE'" [class.inactive]="employee.status !== 'ACTIVE'">
                  {{ employee.status }}
                </span>
              </td>
              <td>{{ employee.hireDate | date:'short' }}</td>
              <td class="actions">
                <button (click)="editEmployee(employee)" class="btn-edit" title="Edit">✎</button>
                <button (click)="viewActivity(employee.id)" class="btn-activity" title="Activity">◉</button>
                <button (click)="deleteEmployee(employee.id)" class="btn-delete" title="Delete">✕</button>
              </td>
            </tr>
            <tr *ngIf="displayedEmployees.length === 0">
              <td colspan="8" class="no-data">No employees found</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Employee Form Modal -->
      <div *ngIf="showForm" class="modal-overlay" (click)="closeForm()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingEmployee ? 'Edit Employee' : 'Add New Employee' }}</h2>
            <button (click)="closeForm()" class="btn-close">✕</button>
          </div>

          <form [formGroup]="employeeForm" (ngSubmit)="saveEmployee()">
            <div class="form-row">
              <div class="form-group">
                <label>First Name *</label>
                <input type="text" formControlName="firstName" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Last Name *</label>
                <input type="text" formControlName="lastName" class="form-input" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Email *</label>
                <input type="email" formControlName="email" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Phone</label>
                <input type="tel" formControlName="phone" class="form-input" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Role *</label>
                <select formControlName="role" class="form-input" required>
                  <option value="">Select Role</option>
                  <option value="ADMIN">Admin</option>
                  <option value="MANAGER">Manager</option>
                  <option value="CAISSIER">Caissier</option>
                  <option value="SERVEUR">Serveur</option>
                  <option value="CLIENT">Client</option>
                </select>
              </div>
              <div class="form-group">
                <label>Department</label>
                <input type="text" formControlName="department" class="form-input" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Salary</label>
                <input type="number" formControlName="salary" class="form-input" step="0.01" />
              </div>
              <div class="form-group">
                <label>Hire Date</label>
                <input type="date" formControlName="hireDate" class="form-input" />
              </div>
            </div>

            <div class="form-group">
              <label>Status</label>
              <select formControlName="status" class="form-input">
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="ON_LEAVE">On Leave</option>
              </select>
            </div>

            <div class="modal-footer">
              <button type="button" (click)="closeForm()" class="btn-cancel">Cancel</button>
              <button type="submit" [disabled]="employeeForm.invalid" class="btn-save">
                {{ editingEmployee ? 'Update Employee' : 'Add Employee' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .employees-container {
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
      flex: 1;
      min-width: 200px;
      transition: all 0.3s;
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

    .employees-table {
      width: 100%;
      border-collapse: collapse;
    }

    .employees-table thead {
      background: #f5f5f5;
    }

    .employees-table th {
      padding: 1rem;
      text-align: left;
      font-weight: 600;
      color: #333;
      border-bottom: 2px solid #e0e0e0;
    }

    .employees-table td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f0f0f0;
      color: #666;
    }

    .employees-table tbody tr:hover {
      background: #f9f9f9;
    }

    .role-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .role-admin {
      background: #fecaca;
      color: #dc2626;
    }

    .role-manager {
      background: #fbbf24;
      color: #92400e;
    }

    .role-caissier {
      background: #a78bfa;
      color: #581c87;
    }

    .role-serveur {
      background: #67e8f9;
      color: #164e63;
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

    .btn-edit, .btn-activity, .btn-delete {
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

    .btn-activity {
      background: #8b5cf6;
      color: white;
    }

    .btn-delete {
      background: #ef4444;
      color: white;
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
      .employees-container {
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
export class EmployeesAdminPageComponent implements OnInit, OnDestroy {
  employees: Employee[] = [];
  displayedEmployees: Employee[] = [];
  showForm = false;
  editingEmployee: Employee | null = null;
  searchTerm = '';
  filterRole = '';
  employeeForm: FormGroup;
  private destroy$ = new Subject<void>();

  constructor(
    private employeeService: EmployeeService,
    private fb: FormBuilder
  ) {
    this.employeeForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      role: ['', Validators.required],
      department: [''],
      salary: [0],
      hireDate: [''],
      status: ['ACTIVE']
    });
  }

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.employeeService.getAllEmployees()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.employees = data.content || data;
          this.filterEmployees();
        },
        error: (err) => console.error('Failed to load employees', err)
      });
  }

  filterEmployees(): void {
    let filtered = this.employees;

    if (this.searchTerm) {
      filtered = filtered.filter(e =>
        e.firstName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        e.lastName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        e.email.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    if (this.filterRole) {
      filtered = filtered.filter(e => e.role === this.filterRole);
    }

    this.displayedEmployees = filtered;
  }

  openAddEmployeeForm(): void {
    this.editingEmployee = null;
    this.employeeForm.reset({ status: 'ACTIVE' });
    this.showForm = true;
  }

  editEmployee(employee: Employee): void {
    this.editingEmployee = employee;
    this.employeeForm.patchValue(employee);
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingEmployee = null;
    this.employeeForm.reset();
  }

  saveEmployee(): void {
    if (!this.employeeForm.valid) return;

    const employeeData = this.employeeForm.value;

    if (this.editingEmployee) {
      this.employeeService.updateEmployee(this.editingEmployee.id, employeeData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadEmployees();
            this.closeForm();
          },
          error: (err) => console.error('Failed to update employee', err)
        });
    } else {
      this.employeeService.createEmployee(employeeData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadEmployees();
            this.closeForm();
          },
          error: (err) => console.error('Failed to create employee', err)
        });
    }
  }

  viewActivity(employeeId: number): void {
    this.employeeService.getEmployeeActivity(employeeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (activity) => console.log('Employee activity:', activity),
        error: (err) => console.error('Failed to load activity', err)
      });
  }

  deleteEmployee(id: number): void {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    this.employeeService.deleteEmployee(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.loadEmployees(),
        error: (err) => console.error('Failed to delete employee', err)
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
