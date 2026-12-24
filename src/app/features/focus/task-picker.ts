import type { HttpResourceRef } from '@angular/common/http';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { HlmSkeleton } from '@ui/skeleton';
import { EmptyState } from '@components/empty-state';
import { LoadError } from '@components/load-error';
import type { Project, Task } from '@features/projects/projects.types';
import type { FocusTask } from './focus.types';

/** The tasks still to do, grouped by project, to choose the one of this session. */
@Component({
  selector: 'ft-task-picker',
  imports: [RouterLink, NgIcon, HlmButton, HlmInput, HlmSkeleton, EmptyState, LoadError],
  providers: [provideIcons({ lucideCheck })],
  template: `
    @if (tasks().error(); as error) {
      <ft-load-error [error]="error" (retry)="tasks().reload()" />
    } @else if (tasks().status() === 'loading') {
      <div class="grid gap-2">
        @for (row of [1, 2, 3, 4]; track row) {
          <hlm-skeleton class="h-12" />
        }
      </div>
    } @else if (!open().length) {
      <ft-empty-state
        heading="No tienes tareas pendientes"
        description="Crea una suelta, o dentro de un proyecto, y aparecerá aquí."
      >
        <a hlmBtn routerLink="/tareas">Crear una tarea</a>
      </ft-empty-state>
    } @else {
      @if (open().length > 6) {
        <input
          hlmInput
          type="search"
          class="mb-3 shrink-0"
          placeholder="Buscar tarea o proyecto"
          aria-label="Buscar tarea o proyecto"
          (input)="query.set($any($event.target).value)"
        />
      }
      @if (selectedId()) {
        <button
          hlmBtn
          type="button"
          variant="outline"
          class="mb-3 shrink-0"
          (click)="chosen.emit(null)"
        >
          Seguir sin tarea
        </button>
      }
      @for (group of groups(); track group.id) {
        <h3 class="text-muted-foreground mt-2 mb-1 px-2 text-sm">{{ group.name }}</h3>
        <ul>
          @for (task of group.tasks; track task.id) {
            <li>
              <button
                type="button"
                class="hover:bg-muted flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors"
                [class.bg-secondary]="task.id === selectedId()"
                [attr.aria-pressed]="task.id === selectedId()"
                (click)="chosen.emit(task)"
              >
                <span class="min-w-0 flex-1 break-words">{{ task.name }}</span>
                <span class="text-muted-foreground tabular shrink-0">
                  {{ task.completedPomodoros }}/{{ task.estimatedPomodoros }}
                </span>
                @if (task.id === selectedId()) {
                  <ng-icon name="lucideCheck" class="text-primary-ink shrink-0" />
                }
              </button>
            </li>
          }
        </ul>
      } @empty {
        <p class="text-muted-foreground px-2 text-sm">Ninguna tarea coincide con la búsqueda.</p>
      }
    }
  `,
  host: { class: 'flex flex-col' },
})
export class TaskPicker {
  readonly tasks = input.required<HttpResourceRef<Task[]>>();
  readonly projects = input.required<readonly Project[]>();
  readonly selectedId = input<string>();
  readonly chosen = output<FocusTask | null>();

  protected readonly query = signal('');
  protected readonly open = computed(() =>
    this.tasks().hasValue()
      ? this.tasks()
          .value()
          .filter((task) => task.status !== 'COMPLETED')
      : [],
  );
  protected readonly groups = computed(() => {
    const names = new Map(this.projects().map((project) => [project.id, project.name]));
    const nameOf = (id: string | null) => (id ? (names.get(id) ?? 'Proyecto') : 'Sin proyecto');
    const query = this.query().trim().toLowerCase();
    const matching = this.open().filter((task) =>
      `${task.name} ${nameOf(task.projectId)}`.toLowerCase().includes(query),
    );
    return Array.from(
      Map.groupBy(matching, (task) => task.projectId),
      ([id, tasks]) => ({
        id,
        name: nameOf(id),
        tasks: tasks.toSorted((a, b) => a.position - b.position),
      }),
    );
  });
}
