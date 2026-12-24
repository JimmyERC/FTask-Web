import type { Task } from './projects.types';

export const isOpen = (task: Task): boolean => task.status !== 'COMPLETED';

/** Open tasks first; each group keeps the order the user gave it. */
export const openFirst = (tasks: readonly Task[]): Task[] => [
  ...tasks.filter(isOpen),
  ...tasks.filter((task) => !isOpen(task)),
];

/**
 * Moves a task to `index` among the open ones. The completed tasks are shown apart but keep
 * their place, so reopening one puts it back where it was.
 */
export function moveTask(tasks: readonly Task[], task: Task, index: number): Task[] {
  const others = tasks.filter(({ id }) => id !== task.id);
  const open = others.filter(isOpen);
  const position = open[index]
    ? others.indexOf(open[index])
    : others.indexOf(open[open.length - 1]) + 1;
  return others.toSpliced(position, 0, task);
}
