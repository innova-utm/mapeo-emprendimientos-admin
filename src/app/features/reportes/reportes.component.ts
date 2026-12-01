import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-reportes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="reportes-title" class="space-y-6">
      <header>
        <h1 id="reportes-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Reportes
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Bandeja administrativa de reportes ciudadanos para revisión y resolución.
        </p>
      </header>

      <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p class="text-sm font-medium text-neutral-700">Módulo de reportes en preparación</p>
        <p class="mt-1 text-xs text-neutral-500">
          Aquí se gestionarán los tickets de <code>/admin/reportes</code>.
        </p>
      </div>
    </section>
  `,
})
export class ReportesComponent {}
