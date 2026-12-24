import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideEllipsis,
  lucideFolderKanban,
  lucideGripVertical,
  lucidePencil,
  lucideRepeat,
  lucideShuffle,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmCheckbox } from '@ui/checkbox';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { shortDay } from '@lib/dates';
import { attempt } from '@lib/feedback';
import { ConversionApi } from './conversion-api';
import { isLinked, type PlanItem } from './plans.types';

/** One line of the week or of the year: mark, title, date, link and actions. */
@Component({
  selector: 'ft-plan-row',
  imports: [CdkDragHandle, NgIcon, HlmButton, HlmCheckbox, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideEllipsis,
      lucideFolderKanban,
      lucideGripVertical,
      lucidePencil,
      lucideRepeat,
      lucideShuffle,
      lucideTrash2,
    }),
  ],
  host: { class: 'flex items-start gap-2 py-2' },
  template: `
    @if (!readonly()) {
      <span
        cdkDragHandle
        class="text-muted-foreground mt-0.5 cursor-grab touch-none max-sm:hidden"
        aria-hidden="true"
      >
        <ng-icon name="lucideGripVertical" />
      </span>
    }
    <hlm-checkbox
      class="mt-0.5"
      [checked]="item().done"
      [disabled]="readonly() || linked()"
      [aria-label]="'Marcar ' + item().title"
      (checkedChange)="toggled.emit()"
    />
    <div class="min-w-0 flex-1 text-sm">
      <p class="break-words" [class]="item().done ? 'text-muted-foreground line-through' : ''">
        {{ item().title }}
      </p>
      @if (day() || recurring() || linked()) {
        <p class="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
          @if (day()) {
            <span [class]="late() ? 'text-destructive font-medium' : ''">
              {{ day() }}{{ late() ? ', ya pasó' : '' }}
            </span>
          }
          @if (recurring()) {
            <span class="inline-flex items-center gap-1">
              <ng-icon name="lucideRepeat" /> Cada año
            </span>
          }
          @if (linked()) {
            <button
              type="button"
              class="text-primary-ink inline-flex items-center gap-1 underline-offset-4 hover:underline"
              (click)="openLinked()"
            >
              <ng-icon name="lucideFolderKanban" />
              {{ item().projectId ? 'Ver proyecto' : 'Ver tarea' }}
            </button>
          }
        </p>
      }
    </div>
    @if (!readonly()) {
      <button
        hlmBtn
        type="button"
        variant="ghost"
        size="icon-sm"
        align="end"
        [attr.aria-label]="'Más acciones de ' + item().title"
        [hlmDropdownMenuTrigger]="menu"
      >
        <ng-icon name="lucideEllipsis" />
      </button>
      <ng-template #menu>
        <div hlmDropdownMenu class="w-56">
          <button hlmDropdownMenuItem type="button" (triggered)="edit.emit()">
            <ng-icon name="lucidePencil" /> Editar
          </button>
          <button
            hlmDropdownMenuItem
            type="button"
            [disabled]="first()"
            (triggered)="moved.emit(-1)"
          >
            <ng-icon name="lucideArrowUp" /> Subir
          </button>
          <button hlmDropdownMenuItem type="button" [disabled]="last()" (triggered)="moved.emit(1)">
            <ng-icon name="lucideArrowDown" /> Bajar
          </button>
          @if (!linked() && !item().done) {
            <button hlmDropdownMenuItem type="button" (triggered)="convert.emit()">
              <ng-icon name="lucideShuffle" /> Convertir en tarea o proyecto
            </button>
          }
          <button
            hlmDropdownMenuItem
            type="button"
            variant="destructive"
            (triggered)="remove.emit()"
          >
            <ng-icon name="lucideTrash2" /> Eliminar
          </button>
        </div>
      </ng-template>
    }
  `,
})
export class PlanRow {
  readonly item = input.required<PlanItem>();
  /** Today in the user's time zone, to tell which dates already passed. */
  readonly today = input.required<string>();
  readonly recurring = input(false);
  readonly readonly = input(false);
  readonly first = input(false);
  readonly last = input(false);

  readonly toggled = output();
  readonly edit = output();
  readonly moved = output<1 | -1>();
  readonly convert = output();
  readonly remove = output();

  private readonly router = inject(Router);
  private readonly conversions = inject(ConversionApi);

  protected readonly linked = computed(() => isLinked(this.item()));
  protected readonly day = computed(() => {
    const { date } = this.item();
    return date && shortDay(date);
  });
  protected readonly late = computed(() => {
    const { date, done } = this.item();
    return !!date && !done && !this.readonly() && date < this.today();
  });

  protected openLinked(): Promise<boolean> {
    return attempt(async () => {
      const projectId = await this.conversions.projectOf(this.item());
      await this.router.navigate(projectId ? ['/proyectos', projectId] : ['/tareas']);
    });
  }
}
