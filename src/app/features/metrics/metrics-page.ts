import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmSkeleton } from '@ui/skeleton';
import { EmptyState } from '@components/empty-state';
import { FilterTabs } from '@components/filter-tabs';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { ProgressRing } from '@components/progress-ring';
import { SettingsStore } from '@features/focus/settings-store';
import { goalYearsResource } from '@features/goals/goals-api';
import { UserStore } from '@features/profile/user-store';
import { allTasksResource, projectsResource } from '@features/projects/projects-api';
import { formatDay, formatInstant, formatMinutes, todayIn } from '@lib/dates';
import { estimate } from '@lib/estimate';
import { withPreviousValue } from '@lib/resource';
import { formatNumber, plural } from '@lib/text';
import { ChartCard, type ChartTable } from './chart-card';
import { MetricStat } from './metric-stat';
import { estimationResource, metricsResource, timelineResource } from './metrics-api';
import type { Period } from './metrics.types';
import { ProjectsChart } from './projects-chart';
import { type Share, ShareBar } from './share-bar';
import { TimelineChart } from './timeline-chart';

const MAX_PROJECTS = 6;

@Component({
  selector: 'ft-metrics-page',
  imports: [
    RouterLink,
    HlmButton,
    HlmSkeleton,
    ChartCard,
    EmptyState,
    FilterTabs,
    LoadError,
    MetricStat,
    PageHeader,
    ProgressRing,
    ProjectsChart,
    ShareBar,
    TimelineChart,
  ],
  templateUrl: './metrics-page.html',
})
export class MetricsPage {
  private readonly settings = inject(SettingsStore).settings;
  private readonly timezone = inject(UserStore).timezone;

  protected readonly period = signal<Period>('WEEK');
  protected readonly periods = [
    { value: 'TODAY' as const, label: 'Hoy' },
    { value: 'WEEK' as const, label: 'Semana' },
    { value: 'MONTH' as const, label: 'Mes' },
    { value: 'YEAR' as const, label: 'Año' },
  ];

  protected readonly metricsSource = metricsResource(this.period);
  protected readonly metrics = withPreviousValue(this.metricsSource);
  protected readonly timelineSource = timelineResource(this.period);
  protected readonly timeline = withPreviousValue(this.timelineSource);
  protected readonly projects = projectsResource();
  protected readonly tasks = allTasksResource();
  protected readonly estimation = estimationResource();
  protected readonly years = goalYearsResource();

  protected readonly stats = computed(() => {
    if (!this.metrics.hasValue()) return [];
    const data = this.metrics.value();
    return [
      { label: 'Tiempo de enfoque', value: formatMinutes(data.focusMinutes) },
      { label: 'Pomodoros', value: formatNumber(data.completedPomodoros) },
      { label: 'Tareas completadas', value: formatNumber(data.completedTasks) },
      {
        label: 'Proyectos completados',
        value: formatNumber(data.completedProjects),
        note: `${formatNumber(data.inProgressProjects)} en curso ahora`,
      },
    ];
  });

  protected readonly monthly = computed(
    () => this.timeline.hasValue() && this.timeline.value()?.granularity === 'MONTH',
  );
  protected readonly timelineIsEmpty = computed(
    () => this.timeline.hasValue() && !this.timeline.value()?.points.some((p) => p.focusSeconds),
  );
  protected readonly timelineTable = computed<ChartTable | undefined>(() => {
    if (!this.timeline.hasValue()) return undefined;
    const format: Intl.DateTimeFormatOptions = this.monthly()
      ? { month: 'long' }
      : { weekday: 'long', day: 'numeric', month: 'short' };
    return {
      head: [this.monthly() ? 'Mes' : 'Día', 'Enfoque', 'Pomodoros'],
      rows: this.timeline
        .value()
        .points.map((p) => [
          formatDay(p.date, format),
          formatMinutes(p.focusMinutes),
          p.completedPomodoros,
        ]),
    };
  });

  private readonly activeProjects = computed(() =>
    (this.projects.hasValue() ? this.projects.value() : [])
      .filter((p) => p.status !== 'COMPLETED' && (p.estimatedPomodoros || p.completedPomodoros))
      .toSorted((a, b) => b.estimatedPomodoros - a.estimatedPomodoros),
  );
  protected readonly topProjects = computed(() => this.activeProjects().slice(0, MAX_PROJECTS));
  protected readonly projectsNote = computed(() => {
    const hidden = this.activeProjects().length - MAX_PROJECTS;
    return hidden > 0
      ? `Los ${MAX_PROJECTS} abiertos con más Pomodoros estimados; hay ${hidden} más.`
      : 'Tus proyectos abiertos, desde que los creaste.';
  });
  protected readonly projectsTable = computed<ChartTable>(() => ({
    head: ['Proyecto', 'Hechos', 'Estimados'],
    rows: this.activeProjects().map((p) => [p.name, p.completedPomodoros, p.estimatedPomodoros]),
  }));

  protected readonly taskShares = computed<Share[]>(() => {
    const tasks = this.tasks.hasValue() ? this.tasks.value() : [];
    const count = (status: string) => tasks.filter((task) => task.status === status).length;
    return [
      { label: 'En curso', value: count('IN_PROGRESS'), color: 'var(--chart-1)' },
      { label: 'Pendientes', value: count('PENDING'), color: 'var(--chart-2)' },
      { label: 'Completadas', value: count('COMPLETED'), color: 'var(--chart-3)' },
    ].map((share) => ({ ...share, text: formatNumber(share.value) }));
  });
  protected readonly taskTotal = computed(() =>
    this.taskShares().reduce((sum, { value }) => sum + value, 0),
  );

  protected readonly left = computed(() => {
    if (!this.estimation.hasValue()) return null;
    const data = this.estimation.value();
    if (!data.remainingPomodoros) return null;
    const plan = estimate(data.remainingPomodoros, this.settings());
    const shares: Share[] = [
      { label: 'Enfoque', value: plan.focusTotal, color: 'var(--chart-1)' },
      { label: 'Descansos cortos', value: plan.shortTotal, color: 'var(--chart-2)' },
      { label: 'Descansos largos', value: plan.longTotal, color: 'var(--chart-3)' },
    ].map((share) => ({ ...share, text: formatMinutes(share.value) }));
    return {
      total: formatMinutes(data.totalMinutes),
      shares,
      note: `${plural(data.remainingPomodoros, 'Pomodoro', 'Pomodoros')} en ${plural(data.pendingTasks, 'tarea', 'tareas')}`,
      finish: formatInstant(data.finishAt, data.timezone, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  });

  protected readonly year = computed(() => {
    if (!this.years.hasValue()) return undefined;
    const current = Number(todayIn(this.timezone()).slice(0, 4));
    return this.years.value().find(({ year }) => year === current);
  });

  protected readonly plural = plural;

  protected shareTable(name: string, value: string, shares: readonly Share[]): ChartTable {
    return { head: [name, value], rows: shares.map(({ label, text }) => [label, text]) };
  }
}
