import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Iniciar sesión — INNOVA Admin',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        title: 'Dashboard — INNOVA Admin',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'reportes',
        title: 'Reportes — INNOVA Admin',
        loadComponent: () =>
          import('./features/reportes/reportes.component').then((m) => m.ReportesComponent),
      },
      {
        path: 'emprendimientos',
        title: 'Emprendimientos — INNOVA Admin',
        loadComponent: () =>
          import('./features/emprendimientos/emprendimientos.component').then(
            (m) => m.EmprendimientosComponent,
          ),
      },
      {
        path: 'resenas',
        title: 'Reseñas — INNOVA Admin',
        loadComponent: () =>
          import('./features/resenas/resenas.component').then((m) => m.ResenasComponent),
      },
      {
        path: 'categorias',
        title: 'Categorías — INNOVA Admin',
        loadComponent: () =>
          import('./features/categorias/categorias.component').then((m) => m.CategoriasComponent),
      },
      {
        path: 'documentos-legales',
        title: 'Documentos Legales — INNOVA Admin',
        loadComponent: () =>
          import('./features/documentos-legales/documentos-legales.component').then(
            (m) => m.DocumentosLegalesComponent,
          ),
      },
      {
        path: 'usuarios',
        title: 'Usuarios — INNOVA Admin',
        loadComponent: () =>
          import('./features/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
