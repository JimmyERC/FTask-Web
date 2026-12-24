const numbers = new Intl.NumberFormat('es');

export const formatNumber = (value: number): string => numbers.format(value);

/** `plural(1, 'tarea', 'tareas')` → `1 tarea`. */
export const plural = (count: number, one: string, many: string): string =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;

export const percent = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;
