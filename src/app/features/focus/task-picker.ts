import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import type { HttpResourceRef } from '@angular/common/http';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideEllipsis,
  lucideGripVertical,
  lucideTimer,
} from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmCheckbox } from '@ui/checkbox';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { HlmInput } from '@ui/input';
import { HlmSkeleton } from '@ui/skeleton';
import { EmptyState } from '@components/empty-state';
import { LoadError } from '@components/load-error';
import { ProjectsApi } from '@features/projects/projects-api';
import type { Project, Task } from '@features/projects/projects.types';
import { isOpen, moveTask, openFirst } from '@features/projects/task-order';
import { attempt } from '@lib/feedback';
import type { FocusTask } from './focus.types';

/** The tasks still to do, grouped by project: choose the one of this session, order or complete them. */
@Component({
  selector: 'ft-task-picker',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CdkScrollable,
    RouterLink,
    NgIcon,
    HlmButton,
    HlmCheckbox,
    HlmDropdownMenuImports,
    HlmInput,
    HlmSkeleton,
    EmptyState,
    LoadError,
  ],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideEllipsis,
      lucideGripVertical,
      lucideTimer,
    }),
  ],
  templateUrl: './task-picker.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
})
export class TaskPicker {
  readonly tasks = input.required<HttpResourceRef<Task[]>>();
  readonly projects = input.required<readonly Project[]>();
  readonly selectedId = input<string>();
  readonly chosen = output<FocusTask | null>();
  /** Complete it, or reopen it if it was completed. */
  readonly toggled = output<Task>();

  private readonly api = inject(ProjectsApi);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  protected readonly isOpen = isOpen;
  protected readonly query = signal('');
  /** Completed here: they stay until the panel closes, so a wrong click can be undone. */
  private readonly touched = signal<ReadonlySet<string>>(new Set());

  private readonly all = computed(() => (this.tasks().hasValue() ? this.tasks().value() : []));
  protected readonly visible = computed(() =>
    this.all().filter(
      (task) => isOpen(task) || task.id === this.selectedId() || this.touched().has(task.id),
    ),
  );
  protected readonly groups = computed(() => {
    const names = new Map(this.projects().map((project) => [project.id, project.name]));
    const nameOf = (id: string | null) => (id ? (names.get(id) ?? 'Proyecto') : 'Sin proyecto');
    const query = this.query().trim().toLowerCase();
    const matching = this.visible().filter((task) =>
      `${task.name} ${nameOf(task.projectId)}`.toLowerCase().includes(query),
    );
    return Array.from(
      Map.groupBy(matching, (task) => task.projectId),
      ([id, tasks]) => {
        const open = tasks.filter(isOpen).length;
        return {
          id,
          name: nameOf(id),
          tasks: openFirst(tasks.toSorted(byPosition)),
          open,
          // With a search, the places on screen are not the real ones.
          sortable: !query && open > 1,
        };
      },
    );
  });

  constructor() {
    let shown = false;
    // Opens on the chosen task, which may be far down the list.
    afterRenderEffect(() => {
      const scroller = this.scroller()?.nativeElement;
      if (shown || !scroller) return;
      shown = true;
      const row = scroller.querySelector('[data-selected]')?.getBoundingClientRect();
      if (!row) return;
      const view = scroller.getBoundingClientRect();
      scroller.scrollTop += row.top - view.top - (view.height - row.height) / 2;
    });
  }

  protected toggle(task: Task): void {
    this.touched.update((ids) => new Set(ids).add(task.id));
    this.toggled.emit(task);
  }

  /** Dropped below a completed task, it goes after the last open one. */
  protected drop({ item, previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    if (currentIndex !== previousIndex) void this.move(item.data as Task, currentIndex);
  }

  /** Shown at once, so the row stays where it was dropped while the API answers. */
  protected async move(task: Task, index: number): Promise<void> {
    const siblings = this.all()
      .filter(({ projectId }) => projectId === task.projectId)
      .toSorted(byPosition);
    const order = moveTask(siblings, task, index).map(({ id }) => id);
    this.tasks().update((tasks) =>
      tasks.map((item) =>
        item.projectId === task.projectId ? { ...item, position: order.indexOf(item.id) } : item,
      ),
    );
    await attempt(() => this.api.moveTask(task.id, order.indexOf(task.id)));
    this.tasks().reload();
  }
}

const byPosition = (a: Task, b: Task) => a.position - b.position;
