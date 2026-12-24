import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type {
  GoalItem,
  GoalItemChanges,
  GoalItemInput,
  GoalList,
  GoalSection,
  GoalYear,
  SectionInput,
} from './goals.types';

const LISTS = '/api/v1/goal-lists';
const SECTIONS = '/api/v1/goal-sections';
const ITEMS = '/api/v1/goal-items';

export const goalYearsResource = () => httpResource<GoalYear[]>(() => LISTS);

export const goalListResource = (year: () => number | undefined) =>
  httpResource<GoalList>(() => (year() ? `${LISTS}/${year()}` : undefined));

@Service()
export class GoalsApi {
  private readonly http = inject(HttpClient);

  createList(year: number): Promise<GoalList> {
    return firstValueFrom(this.http.post<GoalList>(LISTS, { year }));
  }

  removeList(year: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`${LISTS}/${year}`));
  }

  createSection(year: number, input: SectionInput, parentId?: string): Promise<GoalSection> {
    return firstValueFrom(
      this.http.post<GoalSection>(`${LISTS}/${year}/sections`, {
        name: input.name,
        icon: input.icon || undefined,
        parentId,
      }),
    );
  }

  updateSection(id: string, changes: Partial<SectionInput & { position: number }>) {
    return firstValueFrom(this.http.patch<GoalSection>(`${SECTIONS}/${id}`, changes));
  }

  removeSection(id: string): Promise<unknown> {
    return firstValueFrom(this.http.delete(`${SECTIONS}/${id}`));
  }

  createItem({ sectionId, date, ...input }: GoalItemInput): Promise<GoalItem> {
    return firstValueFrom(
      this.http.post<GoalItem>(`${SECTIONS}/${sectionId}/items`, date ? { ...input, date } : input),
    );
  }

  updateItem(id: string, changes: GoalItemChanges): Promise<GoalItem> {
    return firstValueFrom(this.http.patch<GoalItem>(`${ITEMS}/${id}`, changes));
  }

  removeItem(id: string): Promise<unknown> {
    return firstValueFrom(this.http.delete(`${ITEMS}/${id}`));
  }
}
