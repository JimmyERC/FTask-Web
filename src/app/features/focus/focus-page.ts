import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBell,
  lucideBellOff,
  lucideCalendarDays,
  lucideChartColumn,
  lucideFolderKanban,
  lucideImage,
  lucideListChecks,
  lucideListTodo,
  lucideMaximize,
  lucideMinimize,
  lucidePause,
  lucidePlay,
  lucideRotateCcw,
  lucideSettings2,
  lucideSkipForward,
  lucideTarget,
  lucideVolume2,
  lucideVolumeX,
  lucideX,
} from '@ng-icons/lucide';
import { Brand } from '@components/brand';
import { notifyError, notifySuccess, notifyWarning } from '@lib/feedback';
import { plural } from '@lib/text';
import { tasksResource, projectsResource } from '@features/projects/projects-api';
import { FocusAlerts } from './focus-alerts';
import { FocusPrefs, SCENES } from './focus-prefs';
import { FocusTimer } from './focus-timer';
import { PHASE_LABEL, type Phase } from './focus.types';
import { Scene } from './scene';
import { SessionRecorder } from './session-recorder';
import { SettingsStore } from './settings-store';
import { TaskPicker } from './task-picker';

@Component({
  selector: 'ft-focus-page',
  imports: [RouterLink, NgIcon, Brand, Scene, TaskPicker],
  providers: [
    provideIcons({
      lucideBell,
      lucideBellOff,
      lucideCalendarDays,
      lucideChartColumn,
      lucideFolderKanban,
      lucideImage,
      lucideListChecks,
      lucideListTodo,
      lucideMaximize,
      lucideMinimize,
      lucidePause,
      lucidePlay,
      lucideRotateCcw,
      lucideSettings2,
      lucideSkipForward,
      lucideTarget,
      lucideVolume2,
      lucideVolumeX,
      lucideX,
    }),
  ],
  templateUrl: './focus-page.html',
  styleUrl: './focus-page.css',
  host: {
    '(document:keydown)': 'shortcut($event)',
    '(document:fullscreenchange)': 'fullscreen.set(!!document.fullscreenElement)',
  },
})
export class FocusPage {
  protected readonly document = inject(DOCUMENT);
  protected readonly timer = inject(FocusTimer);
  protected readonly prefs = inject(FocusPrefs);
  protected readonly alerts = inject(FocusAlerts);
  protected readonly recorder = inject(SessionRecorder);
  protected readonly settings = inject(SettingsStore).settings;

  protected readonly tasks = tasksResource();
  protected readonly projects = projectsResource();

  protected readonly scenes = SCENES;
  protected readonly phases: readonly Phase[] = ['focus', 'short', 'long'];
  protected readonly labels = PHASE_LABEL;
  protected readonly links = [
    { path: '/proyectos', label: 'Proyectos', icon: 'lucideFolderKanban' },
    { path: '/tareas', label: 'Tareas sueltas', icon: 'lucideListChecks' },
    { path: '/semana', label: 'Semana', icon: 'lucideCalendarDays' },
    { path: '/metas', label: 'Metas del año', icon: 'lucideTarget' },
    { path: '/metricas', label: 'Métricas', icon: 'lucideChartColumn' },
    { path: '/ajustes', label: 'Ajustes', icon: 'lucideSettings2' },
  ];

  protected readonly panel = signal<'tasks' | 'scenes' | null>(null);
  protected readonly fullscreen = signal(false);
  private readonly panelElement = viewChild<ElementRef<HTMLElement>>('panelElement');

  protected readonly ring = 2 * Math.PI * 190;
  protected readonly rest = computed(() => this.timer.phase() !== 'focus');
  protected readonly alertsOn = computed(
    () => this.prefs.notifications() && this.alerts.permission() === 'granted',
  );
  protected readonly rounds = computed(() =>
    Array.from({ length: this.settings().longBreakInterval }, (_, index) => index + 1),
  );
  protected readonly startLabel = computed(() => {
    const status = this.timer.status();
    if (status === 'running') return 'Pausar';
    if (status === 'paused') return 'Continuar';
    return this.rest() ? 'Descansar' : 'Empezar';
  });
  protected readonly taskLine = computed(() => {
    const task = this.timer.task();
    if (!task) return '';
    return `${task.completedPomodoros} de ${plural(task.estimatedPomodoros, 'Pomodoro', 'Pomodoros')}`;
  });
  /** Only said when the phase changes, not every second. */
  protected readonly announcement = computed(
    () => `${this.labels[this.timer.phase()]}. ${this.startLabel()}.`,
  );

  constructor() {
    const title = inject(Title);
    effect(() => {
      const idle = this.timer.status() === 'idle';
      title.setTitle(
        idle ? 'Enfoque · FTask' : `${this.timer.clock()} · ${this.labels[this.timer.phase()]}`,
      );
    });
    // A finished session changes the task, so the list shows its new count.
    effect(() => {
      if (this.recorder.recorded()) this.tasks.reload();
    });
    effect(() => this.panelElement()?.nativeElement.focus());
    inject(DestroyRef).onDestroy(() => {
      if (this.document.fullscreenElement) void this.document.exitFullscreen();
    });
  }

  protected togglePanel(panel: 'tasks' | 'scenes'): void {
    this.panel.update((open) => (open === panel ? null : panel));
  }

  protected async toggleNotifications(): Promise<void> {
    if (this.alertsOn()) {
      this.prefs.set({ notifications: false });
      return;
    }
    const allowed = await this.alerts.enableNotifications();
    this.prefs.set({ notifications: allowed });
    if (allowed) notifySuccess('Te avisaremos al terminar cada sesión.');
    else
      notifyWarning(
        'Tu navegador bloquea los avisos de FTask. Permítelos en el candado de la barra de direcciones.',
      );
  }

  protected toggleSound(): void {
    this.prefs.set({ sound: !this.prefs.sound() });
    if (this.prefs.sound()) this.alerts.chime();
  }

  protected toggleFullscreen(): void {
    const change = this.document.fullscreenElement
      ? this.document.exitFullscreen()
      : this.document.documentElement.requestFullscreen();
    change.catch(notifyError);
  }

  /** Space starts or pauses, except when a control has the focus. */
  protected shortcut(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.panel.set(null);
    const target = event.target as HTMLElement;
    if (event.key !== ' ' || target.closest('button, a, input, select, textarea')) return;
    event.preventDefault();
    this.timer.toggle();
  }
}
