import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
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
  lucideCheck,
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
import { attempt, notifyError, notifySuccess, notifyWarning } from '@lib/feedback';
import { plural } from '@lib/text';
import { ProjectsApi, projectsResource, tasksResource } from '@features/projects/projects-api';
import { isOpen } from '@features/projects/task-order';
import type { Task } from '@features/projects/projects.types';
import { FocusAlerts } from './focus-alerts';
import { FocusPrefs, SCENES } from './focus-prefs';
import { FocusTimer } from './focus-timer';
import { PHASE_LABEL, type Phase } from './focus.types';
import { Scene } from './scene';
import { SessionRecorder } from './session-recorder';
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
      lucideCheck,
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

  private readonly api = inject(ProjectsApi);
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
    Array.from({ length: this.timer.cycle().interval }, (_, index) => index + 1),
  );
  protected readonly startLabel = computed(() => {
    const status = this.timer.status();
    if (status === 'running') return 'Pausar';
    if (status === 'paused') return 'Continuar';
    return this.rest() ? 'Descansar' : 'Empezar';
  });
  /** The chosen task as the API has it: the timer only keeps what it needs to count. */
  protected readonly current = computed(() => {
    const id = this.timer.task()?.id;
    return this.tasks.hasValue() ? this.tasks.value().find((task) => task.id === id) : undefined;
  });
  protected readonly taskDone = computed(() => {
    const task = this.current();
    return !!task && !isOpen(task);
  });
  protected readonly taskLine = computed(() => {
    const task = this.timer.task();
    if (!task) return '';
    const count = `${task.completedPomodoros} de ${plural(task.estimatedPomodoros, 'Pomodoro', 'Pomodoros')}`;
    return this.taskDone() ? `Completada, ${count}` : count;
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
    // Renamed or estimated again somewhere else: the timer keeps its own copy.
    effect(() => {
      const task = this.current();
      if (task) untracked(() => this.timer.refreshTask(task));
    });
    // A finished session changes the task, so the list shows its new count.
    effect(() => {
      if (this.recorder.recorded()) this.tasks.reload();
    });
    void this.timer.syncCycle();
    effect(() => this.panelElement()?.nativeElement.focus());
    inject(DestroyRef).onDestroy(() => {
      if (this.document.fullscreenElement) void this.document.exitFullscreen();
    });
  }

  protected togglePanel(panel: 'tasks' | 'scenes'): void {
    this.panel.update((open) => (open === panel ? null : panel));
  }

  protected async toggleCurrent(): Promise<void> {
    const task = this.current();
    if (task) await this.toggleTask(task);
  }

  /** The timer goes on: a Pomodoro under way still counts for a task already completed. */
  protected async toggleTask(task: Task): Promise<void> {
    const open = isOpen(task);
    this.tasks.update((tasks) =>
      tasks.map((item) =>
        item.id === task.id ? { ...item, status: open ? 'COMPLETED' : 'PENDING' } : item,
      ),
    );
    await attempt(
      () => (open ? this.api.complete('task', task.id) : this.api.reopen('task', task.id)),
      open ? 'Tarea completada.' : 'Tarea reabierta.',
    );
    this.tasks.reload();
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

  protected async resetCycle(): Promise<void> {
    await attempt(() => this.timer.resetCycle(), 'Ciclo reiniciado.');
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
    // An open menu takes the first Escape for itself.
    if (event.key === 'Escape' && !event.defaultPrevented) this.panel.set(null);
    const target = event.target as HTMLElement;
    if (event.key !== ' ' || target.closest('button, a, input, select, textarea')) return;
    event.preventDefault();
    this.timer.toggle();
  }
}
