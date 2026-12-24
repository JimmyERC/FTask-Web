import type { Routes } from '@angular/router';
import { signedIn, signedOut } from '@features/auth/auth.guards';
import { Landing } from '@features/landing/landing';

export const routes: Routes = [
  // The landing is what a visitor sees first, so it travels in the main bundle.
  { path: '', pathMatch: 'full', component: Landing },
  {
    path: '',
    canActivate: [signedOut],
    loadComponent: () => import('@features/auth/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: 'acceso',
        title: 'Entrar',
        loadComponent: () => import('@features/auth/pages/login-page').then((m) => m.LoginPage),
      },
      {
        path: 'acceso/codigo',
        title: 'Entrar con un código',
        loadComponent: () =>
          import('@features/auth/pages/code-login-page').then((m) => m.CodeLoginPage),
      },
      {
        path: 'registro',
        title: 'Crear cuenta',
        loadComponent: () =>
          import('@features/auth/pages/register-page').then((m) => m.RegisterPage),
      },
      {
        path: 'verificar-correo',
        title: 'Verificar correo',
        loadComponent: () =>
          import('@features/auth/pages/verify-email-page').then((m) => m.VerifyEmailPage),
      },
    ],
  },
  {
    path: 'enfoque',
    title: 'Enfoque',
    canActivate: [signedIn],
    loadComponent: () => import('@features/focus/focus-page').then((m) => m.FocusPage),
  },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('@components/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'proyectos',
        title: 'Proyectos',
        loadComponent: () => import('@features/projects/projects-page').then((m) => m.ProjectsPage),
      },
      {
        path: 'proyectos/:projectId',
        title: 'Proyecto',
        loadComponent: () => import('@features/projects/project-page').then((m) => m.ProjectPage),
      },
      {
        path: 'tareas',
        title: 'Tareas sueltas',
        loadComponent: () =>
          import('@features/projects/loose-tasks-page').then((m) => m.LooseTasksPage),
      },
      {
        path: 'semana',
        title: 'Semana',
        loadComponent: () => import('@features/week/week-page').then((m) => m.WeekPage),
      },
      {
        path: 'metas',
        title: 'Metas del año',
        loadComponent: () => import('@features/goals/goals-page').then((m) => m.GoalsPage),
      },
      {
        path: 'metricas',
        title: 'Métricas',
        loadComponent: () => import('@features/metrics/metrics-page').then((m) => m.MetricsPage),
      },
      {
        path: 'perfil',
        title: 'Perfil',
        loadComponent: () => import('@features/profile/profile-page').then((m) => m.ProfilePage),
      },
      {
        path: 'ajustes',
        title: 'Ajustes de Pomodoro',
        loadComponent: () => import('@features/focus/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () => import('./pages/not-found-page').then((m) => m.NotFoundPage),
  },
];
