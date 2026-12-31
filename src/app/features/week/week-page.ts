import { CdkDrag, type CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { FilterTabs } from '@components/filter-tabs';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { ConvertDialog, type ConvertDialogContext } from '@features/plans/convert-dialog';
import { PlanRow } from '@features/plans/plan-row';
import { UserStore } from '@features/profile/user-store';
import { formatDay, todayIn } from '@lib/dates';
import { attempt } from '@lib/feedback';
import { withPreviousValue } from '@lib/resource';
import { WeekApi, weekResource } from './week-api';
import { WeekItemDialog, type WeekItemDialogContext } from './week-item-dialog';
import { CATEGORIES, type Category, type WeekItem, type WeekSide } from './week.types';

@Component({
  selector: 'ft-week-page',
  imports: [
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    NgIcon,
    HlmButton,
    HlmSkeleton,
    FilterTabs,
    LoadError,
    PageHeader,
    PlanRow,
  ],
  providers: [provideIcons({ lucidePlus })],
  templateUrl: './week-page.html',
})
export class WeekPage {
  private readonly api = inject(WeekApi);
  private readonly dialogs = inject(Dialogs);
  private readonly user = inject(UserStore);

  protected readonly side = signal<WeekSide>('CURRENT');
  protected readonly sides = [
    { value: 'CURRENT' as const, label: 'Esta semana' },
    { value: 'PREVIOUS' as const, label: 'La anterior' },
  ];
  protected readonly source = weekResource(this.side);
  protected readonly week = withPreviousValue(this.source);

  protected readonly readonly = computed(() => this.side() === 'PREVIOUS');
  protected readonly today = computed(() => todayIn(this.user.timezone()));
  protected readonly range = computed(() => {
    if (!this.week.hasValue()) return '';
    const { from, to } = this.week.value();
    const day = { day: 'numeric', month: 'long' } as const;
    return `Del ${formatDay(from, day)} al ${formatDay(to, day)}.`;
  });
  protected readonly description = computed(() =>
    this.readonly()
      ? `${this.range()} Así terminó: lo hecho se borra al acabar esta semana.`
      : `${this.range()} El domingo a medianoche lo hecho sale de la lista y lo pendiente sigue.`,
  );
  protected readonly groups = computed(() => {
    const items = this.week.hasValue() ? (this.week.value()?.items ?? []) : [];
    return CATEGORIES.map((category) => {
      const own = items.filter((item) => item.category === category.id);
      return { ...category, items: own, done: own.filter(({ done }) => done).length };
    });
  });

  protected async edit(context: WeekItemDialogContext): Promise<void> {
    const saved = await this.dialogs.open<WeekItem, WeekItemDialogContext>(WeekItemDialog, context);
    if (saved) this.source.reload();
  }

  protected toggle(item: WeekItem): Promise<void> {
    this.replace(item.id, { done: !item.done });
    return this.save(
      () => this.api.update(item.id, { done: !item.done }),
      item.done ? 'Tarea reabierta.' : 'Tarea completada.',
    );
  }

  protected drop({
    item,
    container,
    currentIndex,
    previousContainer,
    previousIndex,
  }: CdkDragDrop<Category>): void {
    if (container === previousContainer && currentIndex === previousIndex) return;
    void this.move(item.data as WeekItem, container.data, currentIndex);
  }

  /** Shown at once, so the row stays where it was dropped while the API answers. */
  protected move(item: WeekItem, category: Category, position: number): Promise<void> {
    this.source.update((week) => {
      if (!week) return week;
      const others = week.items.filter(({ id }) => id !== item.id);
      const group = others
        .filter((other) => other.category === category)
        .toSpliced(position, 0, { ...item, category });
      return {
        ...week,
        items: [...others.filter((other) => other.category !== category), ...group],
      };
    });
    return this.save(() => this.api.update(item.id, { category, position }));
  }

  protected async convert(item: WeekItem): Promise<void> {
    const converted = await this.dialogs.open<boolean, ConvertDialogContext>(ConvertDialog, {
      kind: 'week',
      item,
    });
    if (converted) this.source.reload();
  }

  protected async remove(item: WeekItem): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: 'Eliminar de la semana',
      description: `«${item.title}» se eliminará para siempre.`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (confirmed) await this.save(() => this.api.remove(item.id), 'Tarea eliminada de la semana.');
  }

  private replace(id: string, changes: Partial<WeekItem>): void {
    this.source.update(
      (week) =>
        week && {
          ...week,
          items: week.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
        },
    );
  }

  /** Without a message, for the changes of order: the row is already where it was dropped. */
  private async save(work: () => Promise<unknown>, success?: string): Promise<void> {
    await attempt(work, success);
    this.source.reload();
  }
}
