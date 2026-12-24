import { Component, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopyPlus, lucidePencil, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogDescription, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { EmptyState } from '@components/empty-state';
import { LoadError } from '@components/load-error';
import { attempt } from '@lib/feedback';
import { plural } from '@lib/text';
import type { Task } from './projects.types';
import { TemplateDialog, type TemplateDialogContext } from './template-dialog';
import { TemplatesApi, templatesResource } from './templates-api';
import type { TaskTemplate } from './templates.types';

export interface TemplatesDialogContext {
  /** Where the tasks go; null for none. */
  projectId: string | null;
  /** The tasks of the list, to save them as a template. */
  tasks: readonly Task[];
}

/** Adds the tasks of a template to the list, and manages the templates. Closes with true if it added any. */
@Component({
  selector: 'ft-templates-dialog',
  imports: [
    NgIcon,
    HlmButton,
    HlmDialogDescription,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmSkeleton,
    EmptyState,
    LoadError,
  ],
  providers: [provideIcons({ lucideCopyPlus, lucidePencil, lucidePlus, lucideTrash2 })],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>Plantillas de tareas</h2>
      <p hlmDialogDescription>
        {{
          context.projectId
            ? 'Sus tareas se añaden a este proyecto.'
            : 'Sus tareas se añaden como tareas sueltas.'
        }}
      </p>
    </hlm-dialog-header>

    <div class="mt-5">
      @if (templates.error(); as error) {
        <ft-load-error [error]="error" (retry)="templates.reload()" />
      } @else if (templates.status() === 'loading') {
        <hlm-skeleton class="h-28" />
      } @else {
        <ul>
          @for (template of templates.value(); track template.id) {
            <li
              class="border-border flex flex-wrap items-center gap-x-2 gap-y-1 border-b py-3"
              animate.enter="row-enter"
            >
              <div class="min-w-40 flex-1">
                <p class="font-medium break-words">{{ template.name }}</p>
                <p class="text-muted-foreground line-clamp-2 text-sm break-words">
                  {{ summary(template) }}
                </p>
              </div>
              <button
                hlmBtn
                type="button"
                variant="secondary"
                [attr.aria-label]="'Añadir las tareas de ' + template.name"
                [disabled]="applying()"
                (click)="apply(template)"
              >
                <ng-icon name="lucidePlus" /> Añadir
              </button>
              <button
                hlmBtn
                type="button"
                variant="ghost"
                size="icon"
                [attr.aria-label]="'Editar ' + template.name"
                (click)="edit({ template })"
              >
                <ng-icon name="lucidePencil" />
              </button>
              <button
                hlmBtn
                type="button"
                variant="ghost"
                size="icon"
                [attr.aria-label]="'Eliminar ' + template.name"
                (click)="remove(template)"
              >
                <ng-icon name="lucideTrash2" />
              </button>
            </li>
          }
        </ul>
        @if (!templates.value().length) {
          <ft-empty-state
            heading="Guarda lo que repites"
            description="Crea una plantilla con tus tareas de siempre y añádelas juntas cuando las necesites."
          />
        }
      }
    </div>

    <div class="mt-5 flex flex-wrap gap-2">
      @if (context.tasks.length) {
        <button
          hlmBtn
          type="button"
          variant="outline"
          (click)="edit({ tasks: [...context.tasks] })"
        >
          <ng-icon name="lucideCopyPlus" /> Guardar estas tareas
        </button>
      }
      <button hlmBtn type="button" variant="outline" (click)="edit({})">
        <ng-icon name="lucidePlus" /> Nueva plantilla
      </button>
    </div>
  `,
})
export class TemplatesDialog {
  private readonly api = inject(TemplatesApi);
  private readonly dialogs = inject(Dialogs);
  private readonly ref = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<TemplatesDialogContext>();

  protected readonly templates = templatesResource();
  /** Avoids adding the tasks twice with a double click. */
  protected readonly applying = signal(false);

  protected summary({ tasks }: TaskTemplate): string {
    const pomodoros = tasks.reduce((sum, task) => sum + task.estimatedPomodoros, 0);
    const names = tasks.map(({ name }) => name).join(', ');
    return `${plural(tasks.length, 'tarea', 'tareas')}, ${plural(pomodoros, 'Pomodoro', 'Pomodoros')}: ${names}`;
  }

  protected async apply({ id, tasks }: TaskTemplate): Promise<void> {
    this.applying.set(true);
    const added = await attempt(
      () => this.api.apply(id, this.context.projectId),
      tasks.length === 1 ? 'Tarea añadida.' : `${tasks.length} tareas añadidas.`,
    );
    this.applying.set(false);
    if (added) this.ref.close(true);
  }

  protected async edit(context: TemplateDialogContext): Promise<void> {
    const saved = await this.dialogs.open<TaskTemplate, TemplateDialogContext>(
      TemplateDialog,
      context,
    );
    if (saved) this.templates.reload();
  }

  protected async remove(template: TaskTemplate): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: 'Eliminar plantilla',
      description: `«${template.name}» se eliminará para siempre. Las tareas que ya añadiste con ella siguen en su sitio.`,
      confirmLabel: 'Eliminar plantilla',
      destructive: true,
    });
    if (!confirmed) return;
    await attempt(() => this.api.remove(template.id), 'Plantilla eliminada.');
    this.templates.reload();
  }
}
