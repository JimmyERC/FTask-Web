import { Component, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChartColumn, lucideTable2 } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';

export interface ChartTable {
  head: readonly string[];
  rows: readonly (readonly (string | number)[])[];
}

let nextId = 0;

/** Frame of every chart: what it shows and its numbers as a table. */
@Component({
  selector: 'ft-chart-card',
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideChartColumn, lucideTable2 })],
  host: {
    class: 'bg-card shadow-card flex min-w-0 flex-col rounded-xl p-5',
    role: 'region',
    '[attr.aria-labelledby]': 'id',
  },
  template: `
    <header class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 [id]="id" class="text-lg leading-snug font-semibold">{{ heading() }}</h2>
        @if (description()) {
          <p class="text-muted-foreground text-sm">{{ description() }}</p>
        }
      </div>
      @if (table()?.rows?.length) {
        <button
          hlmBtn
          type="button"
          variant="ghost"
          size="icon-sm"
          [attr.aria-label]="asTable() ? 'Ver el gráfico' : 'Ver los datos en una tabla'"
          (click)="asTable.set(!asTable())"
        >
          <ng-icon [name]="asTable() ? 'lucideChartColumn' : 'lucideTable2'" />
        </button>
      }
    </header>
    <div class="mt-5 flex min-w-0 flex-1 flex-col">
      @if (asTable() && table(); as table) {
        <div class="max-h-72 overflow-auto" tabindex="0" role="group" aria-label="Datos">
          <table class="tabular w-full text-sm">
            <thead>
              <tr class="border-border border-b">
                @for (title of table.head; track title; let first = $first) {
                  <th
                    scope="col"
                    class="text-muted-foreground py-2 pr-4 font-medium"
                    [class]="first ? 'text-left' : 'text-right'"
                  >
                    {{ title }}
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of table.rows; track $index) {
                <tr class="border-border border-b last:border-0">
                  @for (cell of row; track $index; let first = $first) {
                    <td class="py-2 pr-4" [class.text-right]="!first">{{ cell }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <ng-content />
      }
    </div>
  `,
})
export class ChartCard {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly table = input<ChartTable>();
  protected readonly asTable = signal(false);
  protected readonly id = `ft-chart-${nextId++}`;
}
