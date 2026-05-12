import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/admin-dashboard.component').then((m) => m.AdminDashboardComponent)
  },
  {
    path: 'pos',
    loadComponent: () => import('./pages/pos-cashier.component').then((m) => m.PosCashierComponent)
  },
  {
    path: 'products',
    loadComponent: () => import('./pages/products-admin.component').then((m) => m.ProductsAdminComponent)
  },
  {
    path: 'orders',
    loadComponent: () => import('./pages/orders-admin.component').then((m) => m.OrdersAdminComponent)
  },
  {
    path: 'tables',
    loadComponent: () => import('./pages/tables-admin.component').then((m) => m.TablesAdminComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
