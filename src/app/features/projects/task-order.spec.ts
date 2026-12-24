import type { Task } from './projects.types';
import { moveTask, openFirst } from './task-order';

const task = (id: string, status: Task['status'] = 'PENDING') => ({ id, status }) as Task;
const ids = (tasks: Task[]) => tasks.map(({ id }) => id).join(' ');

describe('task order', () => {
  const [four, three, done, five] = [
    task('4'),
    task('3'),
    task('done', 'COMPLETED'),
    task('5', 'IN_PROGRESS'),
  ];

  it('shows the open tasks first', () => {
    expect(ids(openFirst([four, done, three]))).toBe('4 3 done');
  });

  it('puts a task before another one', () => {
    expect(ids(moveTask([four, three], three, 0))).toBe('3 4');
  });

  it('skips the completed tasks, which keep their place', () => {
    const tasks = [four, done, three, five];
    expect(ids(moveTask(tasks, four, 1))).toBe('done 3 4 5');
    expect(ids(moveTask(tasks, five, 1))).toBe('4 done 5 3');
    expect(ids(moveTask(tasks, four, 2))).toBe('done 3 5 4');
  });

  it('stays first when it is the only open task', () => {
    expect(ids(moveTask([done, four], four, 0))).toBe('4 done');
  });
});
