// import { Routes } from '@angular/router';

// export const routes: Routes = [];



import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
   {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login')
        .then(m => m.Login)
  },
  {
    path: '',
      canActivate: [authGuard],
    loadComponent: () =>
      import('./core/layout/main-layout/main-layout')
        .then(m => m.MainLayout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard/dashboard')
            .then(m => m.Dashboard)
      },
      {
        path: 'calculators',
        loadComponent: () =>
          import('./features/calculators/calculators/calculators')
            .then(m => m.Calculators)
      },
      {
        path: 'workouts',
        loadComponent: () =>
          import('./features/workouts/workouts/workouts')
            .then(m => m.Workouts)
      },
      {
        path: 'nutrition',
        loadComponent: () =>
          import('./features/nutrition/nutrition/nutrition')
            .then(m => m.Nutrition)
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./features/progress/progress/progress')
            .then(m => m.Progress)
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings/settings')
            .then(m => m.Settings)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  }
];
