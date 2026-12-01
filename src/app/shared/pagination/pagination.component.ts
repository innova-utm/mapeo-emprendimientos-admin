import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > 0) {
      <nav aria-label="Paginación" class="flex flex-wrap items-center justify-between gap-3 pt-3 text-sm">
        <p class="text-neutral-600">
          Página <strong>{{ page() }}</strong> de <strong>{{ totalPages() }}</strong> · {{ total() }} resultados
        </p>
        <div class="flex gap-2">
          <button
            type="button"
            (click)="pageChange.emit(page() - 1)"
            [disabled]="page() <= 1"
            class="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-medium hover:bg-neutral-50 disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            type="button"
            (click)="pageChange.emit(page() + 1)"
            [disabled]="page() >= totalPages()"
            class="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-medium hover:bg-neutral-50 disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </nav>
    }
  `,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();
}
