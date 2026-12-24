import type { PlanItem } from '@features/plans/plans.types';

export interface GoalItem extends PlanItem {
  sectionId: string;
  recurring: boolean;
}

export interface GoalSection {
  id: string;
  parentId: string | null;
  name: string;
  icon: string | null;
  position: number;
  items: GoalItem[];
  subsections: GoalSection[];
}

export interface GoalYear {
  year: number;
  total: number;
  done: number;
  /** The year ended: the list can be read but not changed. */
  closed: boolean;
}

export interface GoalList extends GoalYear {
  sections: GoalSection[];
}

export interface SectionInput {
  name: string;
  icon: string;
}

/** An empty `date` removes it. */
export interface GoalItemInput {
  title: string;
  date: string;
  recurring: boolean;
  sectionId: string;
}

export type GoalItemChanges = Partial<GoalItemInput & Pick<GoalItem, 'position' | 'done'>>;
