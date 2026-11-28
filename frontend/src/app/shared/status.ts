import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiAlert, UiLoader } from 'ic-angular-uikit';

/** État d'un chargement : loader UiKit, erreur (ui-alert) ou liste vide. */
@Component({
  selector: 'app-status',
  imports: [UiLoader, UiAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state() === 'loading') {
      <ui-loader label="Chargement…" [delay]="200" />
    } @else if (state() === 'error') {
      <ui-alert tone="danger" [autoHide]="false">
        Impossible de charger le contenu pour le moment. Réessaie dans un instant.
      </ui-alert>
    } @else if (empty()) {
      <p class="secondaire">{{ emptyText() }}</p>
    }
  `,
})
export class Status {
  readonly state = input.required<'loading' | 'error' | 'ok'>();
  readonly empty = input(false);
  readonly emptyText = input('Rien à afficher pour l’instant.');
}
