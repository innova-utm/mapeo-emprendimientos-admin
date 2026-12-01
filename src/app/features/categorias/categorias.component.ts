import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-categorias',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="categorias-title" class="space-y-6">
      <header>
        <h1 id="categorias-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Categorías
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Administración de categorías de emprendimientos y productos.
        </p>
      </header>

      <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p class="text-sm font-medium text-neutral-700">Módulo de categorías en preparación</p>
        <p class="mt-1 text-xs text-neutral-500">
          Aquí se administrarán <code>/admin/categorias-emprendimiento</code> y
          <code>/admin/categorias-producto</code>.
        </p>
      </div>
    </section>
  `,
})
export class CategoriasComponent {}
