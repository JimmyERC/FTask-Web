import {
  CdkDrag,
  type CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideEllipsis,
  lucideFolderPlus,
  lucideGripVertical,
  lucideLock,
  lucidePencil,
  lucidePlus,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { EmptyState } from '@components/empty-state';
import { FilterTabs } from '@components/filter-tabs';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { ProgressRing } from '@components/progress-ring';
import { ConvertDialog, type ConvertDialogContext } from '@features/plans/convert-dialog';
import { PlanRow } from '@features/plans/plan-row';
import { UserStore } from '@features/profile/user-store';
import { todayIn } from '@lib/dates';
import { attempt } from '@lib/feedback';
import { withPreviousValue } from '@lib/resource';
import { isRecord, readStored, writeStored } from '@lib/storage';
import { formatNumber, plural } from '@lib/text';
import { GoalItemDialog, type GoalItemDialogContext } from './goal-item-dialog';
import { goalListResource, GoalsApi, goalYearsResource } from './goals-api';
import type { GoalItem, GoalList, GoalSection } from './goals.types';
import { SectionDialog, type SectionDialogContext } from './section-dialog';
import {
  columnsById,
  placeSection,
  positionOf,
  type SectionColumns,
  splitSections,
} from './section-columns';

const TWO_COLUMNS = '(min-width: 64rem)';
const THREE_COLUMNS = '(min-width: 96rem)';

const isColumns = (value: unknown): value is SectionColumns =>
  isRecord(value) && Object.values(value).every(Number.isInteger);

@Component({
  selector: 'ft-goals-page',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CdkDropListGroup,
    NgTemplateOutlet,
    NgIcon,
    HlmButton,
    HlmDropdownMenuImports,
    HlmSkeleton,
    EmptyState,
    FilterTabs,
    LoadError,
    PageHeader,
    PlanRow,
    ProgressRing,
  ],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideEllipsis,
      lucideFolderPlus,
      lucideGripVertical,
      lucideLock,
      lucidePencil,
      lucidePlus,
      lucideTrash2,
    }),
  ],
  templateUrl: './goals-page.html',
})
export class GoalsPage {
  /** Query param: the year on screen. */
  readonly anio = input(undefined, {
    transform: (value: unknown) => numberAttribute(value, 0) || undefined,
  });

  private readonly api = inject(GoalsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);
  private readonly user = inject(UserStore);

  protected readonly plural = plural;
  protected readonly today = computed(() => todayIn(this.user.timezone()));
  protected readonly thisYear = computed(() => Number(this.today().slice(0, 4)));

  protected readonly years = goalYearsResource();
  private readonly known = computed(() =>
    this.years.hasValue() ? this.years.value().map(({ year }) => year) : [],
  );
  /** The one in the URL, else the current one, else the most recent. */
  protected readonly year = computed(() => {
    const known = this.known();
    const asked = this.anio();
    if (asked && known.includes(asked)) return asked;
    return known.includes(this.thisYear()) ? this.thisYear() : known[0];
  });
  protected readonly source = goalListResource(this.year);
  protected readonly list = withPreviousValue(this.source);

  private readonly screen = toSignal(
    inject(BreakpointObserver).observe([TWO_COLUMNS, THREE_COLUMNS]),
  );
  private readonly columnCount = computed(() => {
    const matches = this.screen()?.breakpoints;
    return matches?.[THREE_COLUMNS] ? 3 : matches?.[TWO_COLUMNS] ? 2 : 1;
  });
  /** The API keeps the order of the sections; their columns stay in this browser. */
  private readonly columnsKey = computed(
    () => `ftask.goal-columns.${this.year()}.${this.columnCount()}`,
  );
  private readonly placed = linkedSignal(() => readStored(this.columnsKey(), isColumns));
  private readonly sections = computed(() =>
    this.list.hasValue() ? (this.list.value()?.sections ?? []) : [],
  );
  protected readonly columns = computed(() =>
    splitSections(this.sections(), this.columnCount(), this.placed()),
  );

  protected readonly tabs = computed(() =>
    this.known().map((year) => ({ value: year, label: String(year) })),
  );
  protected readonly missing = computed(() =>
    [this.thisYear(), this.thisYear() + 1].filter((year) => !this.known().includes(year)),
  );
  protected readonly heading = computed(() => {
    const list = this.list.hasValue() ? this.list.value() : undefined;
    if (!list) return 'Metas del año';
    return `${list.total === 1 ? 'Una cosa' : `${formatNumber(list.total)} cosas`} que quiero hacer en ${list.year}`;
  });
  private readonly choices = computed(() =>
    this.sections().flatMap((section) => [
      { id: section.id, label: section.name },
      ...section.subsections.map((sub) => ({ id: sub.id, label: `${section.name} / ${sub.name}` })),
    ]),
  );

  protected show(year: number): void {
    void this.router.navigate([], { queryParams: { anio: year } });
  }

  protected async createYear(year: number): Promise<void> {
    if (!(await attempt(() => this.api.createList(year), `Lista de ${year} creada.`))) return;
    this.years.reload();
    this.show(year);
  }

  protected async removeYear(list: GoalList): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: `Eliminar la lista de ${list.year}`,
      description: `Se eliminarán sus secciones y ${plural(list.total, 'meta', 'metas')} para siempre.`,
      confirmLabel: 'Eliminar lista',
      destructive: true,
    });
    if (confirmed && (await attempt(() => this.api.removeList(list.year), 'Lista eliminada.'))) {
      this.years.reload();
    }
  }

  protected async editSection(context: SectionDialogContext): Promise<void> {
    if (await this.dialogs.open<GoalSection, SectionDialogContext>(SectionDialog, context)) {
      this.source.reload();
    }
  }

  // Sections and goals share the page, so each list only takes its own kind.
  protected readonly acceptsSection = ({ data }: CdkDrag<GoalSection | GoalItem>) =>
    'items' in data;
  protected readonly acceptsItem = ({ data }: CdkDrag<GoalSection | GoalItem>) =>
    !('items' in data);

  protected dropSection({
    item,
    container,
    currentIndex,
    previousContainer,
    previousIndex,
  }: CdkDragDrop<number>): void {
    if (container === previousContainer && currentIndex === previousIndex) return;
    void this.moveSection(item.data as GoalSection, container.data, currentIndex);
  }

  /** One place up or down; past the end of its column it goes on to the next one. */
  protected stepSection(section: GoalSection, step: 1 | -1): Promise<void> {
    const parent = this.sections().find(({ id }) => id === section.parentId);
    if (parent) {
      const position = parent.subsections.findIndex(({ id }) => id === section.id) + step;
      return this.save(() => this.api.updateSection(section.id, { position }));
    }
    const columns = this.columns();
    const column = columns.findIndex((current) => current.some(({ id }) => id === section.id));
    const index = columns[column].findIndex(({ id }) => id === section.id) + step;
    if (index >= 0 && index < columns[column].length) {
      return this.moveSection(section, column, index);
    }
    const next = column + step;
    return this.moveSection(section, next, step === 1 ? 0 : columns[next].length);
  }

  private async moveSection(section: GoalSection, column: number, index: number): Promise<void> {
    const sections = this.sections();
    const columns = placeSection(this.columns(), section, column, index);
    if (columns.length > 1) {
      this.placed.set(columnsById(columns));
      writeStored(this.columnsKey(), this.placed());
    }

    const position = positionOf(sections, columns, section);
    if (sections[position]?.id === section.id) return;
    const reordered = sections
      .filter(({ id }) => id !== section.id)
      .toSpliced(position, 0, section);
    this.source.update((list) => list && { ...list, sections: reordered });
    await this.save(() => this.api.updateSection(section.id, { position }));
  }

  protected async removeSection(section: GoalSection): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: `Eliminar ${section.name}`,
      description: 'También se eliminarán para siempre sus subsecciones y sus metas.',
      confirmLabel: 'Eliminar sección',
      destructive: true,
    });
    if (confirmed) await this.save(() => this.api.removeSection(section.id), 'Sección eliminada.');
  }

  protected async editItem(sectionId: string, item?: GoalItem): Promise<void> {
    const saved = await this.dialogs.open<GoalItem, GoalItemDialogContext>(GoalItemDialog, {
      sections: this.choices(),
      sectionId,
      item,
    });
    if (saved) this.source.reload();
  }

  protected toggle(item: GoalItem): Promise<void> {
    const done = !item.done;
    this.change((items) =>
      items.map((other) => (other.id === item.id ? { ...other, done } : other)),
    );
    return this.save(
      () => this.api.updateItem(item.id, { done }),
      done ? 'Meta completada.' : 'Meta reabierta.',
    );
  }

  protected drop({
    item,
    container,
    currentIndex,
    previousContainer,
    previousIndex,
  }: CdkDragDrop<string>): void {
    if (container === previousContainer && currentIndex === previousIndex) return;
    void this.move(item.data as GoalItem, container.data, currentIndex);
  }

  /** Shown at once, so the row stays where it was dropped while the API answers. */
  protected move(item: GoalItem, sectionId: string, position: number): Promise<void> {
    this.change((items, section) => {
      const others = items.filter(({ id }) => id !== item.id);
      return section === sectionId ? others.toSpliced(position, 0, { ...item, sectionId }) : others;
    });
    return this.save(() =>
      this.api.updateItem(
        item.id,
        sectionId === item.sectionId ? { position } : { sectionId, position },
      ),
    );
  }

  protected async convert(item: GoalItem): Promise<void> {
    const converted = await this.dialogs.open<boolean, ConvertDialogContext>(ConvertDialog, {
      kind: 'goal',
      item,
    });
    if (converted) this.source.reload();
  }

  protected async removeItem(item: GoalItem): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: 'Eliminar meta',
      description: `«${item.title}» se eliminará para siempre.`,
      confirmLabel: 'Eliminar meta',
      destructive: true,
    });
    if (confirmed) await this.save(() => this.api.removeItem(item.id), 'Meta eliminada.');
  }

  private change(update: (items: GoalItem[], sectionId: string) => GoalItem[]): void {
    const apply = (section: GoalSection): GoalSection => ({
      ...section,
      items: update(section.items, section.id),
      subsections: section.subsections.map(apply),
    });
    this.source.update((list) => list && { ...list, sections: list.sections.map(apply) });
  }

  /** Without a message, for the changes of order: the row is already where it was dropped. */
  private async save(work: () => Promise<unknown>, success?: string): Promise<void> {
    await attempt(work, success);
    this.source.reload();
  }
}
