import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="dashboard-title" class="space-y-6">
      <header>
        <h1 id="dashboard-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Dashboard
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Resumen general de indicadores, distribución territorial y actividad de la plataforma.
        </p>
      </header>

      <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p class="text-sm font-medium text-neutral-700">Módulo de estadísticas en preparación</p>
        <p class="mt-1 text-xs text-neutral-500">
          Aquí se integrarán las métricas de <code>/admin/estadisticas/resumen</code> y
          <code>/admin/estadisticas/distribucion</code>.
        </p>
      </div>
    </section>
  `,
})
export class DashboardComponent {}
