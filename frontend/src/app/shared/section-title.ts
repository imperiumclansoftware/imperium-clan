import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiOrnamentKind, UiSectionDivider } from 'ic-angular-uikit';

/**
 * En-tête de section du portail : sur-titre en petites capitales, puis titre encadré de filets dorés
 * (ui-section-divider, rôle heading). Mettre l'id sur le composant pour `aria-labelledby` de la section.
 */
@Component({
  selector: 'app-section-title',
  imports: [UiSectionDivider],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (eyebrow()) {
      <p class="libelle">{{ eyebrow() }}</p>
    }
    <ui-section-divider [label]="heading()" [headingLevel]="level()" [emblem]="emblem()" />
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
      gap: var(--imp-e-2);
      justify-items: center;
      text-align: center;
    }
    ui-section-divider {
      width: 100%;
    }
  `,
})
export class SectionTitle {
  readonly heading = input.required<string>();
  readonly eyebrow = input<string>();
  readonly level = input(2);
  readonly emblem = input<Exclude<UiOrnamentKind, 'corner'> | 'none'>('knot');
}
