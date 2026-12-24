import type { PlanItem } from '@features/plans/plans.types';

export type Category = 'GENERAL' | 'ESSENTIAL' | 'NOT_ESSENTIAL';
export type WeekSide = 'CURRENT' | 'PREVIOUS';

export interface WeekItem extends PlanItem {
  category: Category;
}

export interface Week {
  from: string;
  to: string;
  items: WeekItem[];
}

/** An empty `date` removes it. */
export interface WeekItemInput {
  title: string;
  date: string;
  category: Category;
}

export type WeekItemChanges = Partial<WeekItemInput & Pick<WeekItem, 'position' | 'done'>>;

export const CATEGORIES: readonly { id: Category; label: string; hint: string }[] = [
  { id: 'ESSENTIAL', label: 'Esencial', hint: 'Lo que no puede faltar esta semana.' },
  { id: 'GENERAL', label: 'General', hint: 'Lo que quieres hacer si todo va bien.' },
  { id: 'NOT_ESSENTIAL', label: 'No esencial', hint: 'Lo que puede esperar sin problema.' },
];
