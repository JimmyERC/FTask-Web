import { Component } from '@angular/core';
import { PageHeader } from '@components/page-header';
import { looseTasksResource } from './projects-api';
import { TaskList } from './task-list';

/** The tasks that do not belong to any project. */
@Component({
  selector: 'ft-loose-tasks-page',
  imports: [PageHeader, TaskList],
  template: `
    <ft-page-header
      heading="Tareas sueltas"
      description="Las que no pertenecen a ningún proyecto. También suman Pomodoros."
    />
    <section class="bg-card shadow-card mt-6 rounded-xl p-5" aria-label="Lista de tareas sueltas">
      <ft-task-list
        [tasks]="tasks"
        [projectId]="null"
        emptyHeading="No tienes tareas sueltas"
        emptyDescription="Escribe arriba lo que quieras hacer sin crear un proyecto para ello."
      />
    </section>
  `,
})
export class LooseTasksPage {
  protected readonly tasks = looseTasksResource();
}
