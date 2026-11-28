import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** En-tête d'un écran d'administration : sur-titre, titre, description, et actions à droite (slot). */
@Component({
  selector: 'app-admin-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="texte">
      <p class="libelle">{{ eyebrow() }}</p>
      <h1>{{ heading() }}</h1>
      @if (description()) {
        <p class="secondaire">{{ description() }}</p>
      }
    </div>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: var(--imp-e-4);
      margin-bottom: var(--imp-e-6);
      padding-bottom: var(--imp-e-4);
      border-bottom: 1px solid rgb(212 175 55 / 0.25);
    }
    .texte {
      display: grid;
      gap: var(--imp-e-2);
      max-width: 72ch;
    }
    h1 {
      font-size: clamp(1.6rem, 3vw, 2.25rem);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class AdminHeader {
  readonly heading = input.required<string>();
  readonly eyebrow = input('Administration');
  readonly description = input<string>();
}
