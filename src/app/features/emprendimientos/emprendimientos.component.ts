import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-emprendimientos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="emprendimientos-title" class="space-y-6">
      <header>
        <h1 id="emprendimientos-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Emprendimientos
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Directorio administrativo y moderación de emprendimientos registrados.
        </p>
      </header>

      <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p class="text-sm font-medium text-neutral-700">Módulo de emprendimientos en preparación</p>
        <p class="mt-1 text-xs text-neutral-500">
          Aquí se integrará el listado y moderación de <code>/admin/emprendimientos</code>.
        </p>
      </div>
    </section>
  `,
})
export class EmprendimientosComponent {}
