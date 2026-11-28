import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiBannerHeader } from 'ic-angular-uikit';

/**
 * En-tête de page du portail : ui-banner-header du thème Imperium (frise d'arabesques, sur-titre, titre,
 * devise). Le fond du clan (ou de la branche) est déjà posé derrière par la mise en page.
 */
@Component({
  selector: 'app-page-header',
  imports: [UiBannerHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-banner-header
      [heading]="heading()"
      [eyebrow]="eyebrow()"
      [motto]="lead()"
      [image]="image()"
    >
      <ng-content />
    </ui-banner-header>
  `,
  styles: `
    :host {
      display: block;
      margin-block: var(--imp-e-6) var(--imp-e-5);
      --ui-banner-min-height: 15rem;
    }
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly eyebrow = input<string>();
  /** Phrase d'accroche sous le titre */
  readonly lead = input<string>();
  readonly image = input<string>();
}
