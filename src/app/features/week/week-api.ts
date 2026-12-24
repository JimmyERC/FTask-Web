import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Week, WeekItem, WeekItemChanges, WeekItemInput, WeekSide } from './week.types';

const URL = '/api/v1/week/items';

export const weekResource = (side: () => WeekSide) =>
  httpResource<Week>(() => ({ url: URL, params: { week: side() } }));

@Service()
export class WeekApi {
  private readonly http = inject(HttpClient);

  create({ date, ...input }: WeekItemInput): Promise<WeekItem> {
    return firstValueFrom(this.http.post<WeekItem>(URL, date ? { ...input, date } : input));
  }

  update(id: string, changes: WeekItemChanges): Promise<WeekItem> {
    return firstValueFrom(this.http.patch<WeekItem>(`${URL}/${id}`, changes));
  }

  remove(id: string): Promise<unknown> {
    return firstValueFrom(this.http.delete(`${URL}/${id}`));
  }
}
