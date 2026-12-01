import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-documentos-legales',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="documentos-legales-title" class="space-y-6">
      <header>
        <h1 id="documentos-legales-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Documentos Legales
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Publicación y control de versiones de términos, políticas y avisos vigentes.
        </p>
      </header>

      <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
        <p class="text-sm font-medium text-neutral-700">Módulo de documentos legales en preparación</p>
        <p class="mt-1 text-xs text-neutral-500">
          Aquí se gestionarán las versiones de <code>/admin/documentos-legales</code>.
        </p>
      </div>
    </section>
  `,
})
export class DocumentosLegalesComponent {}
