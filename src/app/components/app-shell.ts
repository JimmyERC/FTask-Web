import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendarDays,
  lucideChartColumn,
  lucideChevronsUpDown,
  lucideFolderKanban,
  lucideListChecks,
  lucideLogOut,
  lucideSettings2,
  lucideTarget,
  lucideTimer,
  lucideUserRound,
} from '@ng-icons/lucide';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { HlmSidebarImports } from '@ui/sidebar';
import { SessionStore } from '@features/auth/session-store';
import { TimerPill } from '@features/focus/timer-pill';
import { UserStore } from '@features/profile/user-store';
import { Brand } from './brand';
import { ThemeToggle } from './theme-toggle';
import { UserAvatar } from './user-avatar';

/** Frame of the signed-in pages: floating sidebar, top bar and content. */
@Component({
  selector: 'ft-app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NgIcon,
    HlmDropdownMenuImports,
    HlmSidebarImports,
    Brand,
    ThemeToggle,
    TimerPill,
    UserAvatar,
  ],
  providers: [
    provideIcons({
      lucideCalendarDays,
      lucideChartColumn,
      lucideChevronsUpDown,
      lucideFolderKanban,
      lucideListChecks,
      lucideLogOut,
      lucideSettings2,
      lucideTarget,
      lucideTimer,
      lucideUserRound,
    }),
  ],
  templateUrl: './app-shell.html',
})
export class AppShell {
  protected readonly session = inject(SessionStore);
  protected readonly user = inject(UserStore).user;

  protected readonly groups = [
    {
      label: 'Trabajo',
      links: [
        { path: '/enfoque', label: 'Enfoque', icon: 'lucideTimer' },
        { path: '/proyectos', label: 'Proyectos', icon: 'lucideFolderKanban' },
        { path: '/tareas', label: 'Tareas sueltas', icon: 'lucideListChecks' },
      ],
    },
    {
      label: 'Planes',
      links: [
        { path: '/semana', label: 'Semana', icon: 'lucideCalendarDays' },
        { path: '/metas', label: 'Metas del año', icon: 'lucideTarget' },
      ],
    },
    {
      label: 'Progreso',
      links: [{ path: '/metricas', label: 'Métricas', icon: 'lucideChartColumn' }],
    },
  ];
}
