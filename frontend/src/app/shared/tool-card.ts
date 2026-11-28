import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiButton, UiCard, UiCardFooter, UiCardHeader } from 'ic-angular-uikit';
import { Tool } from '../core/api/models';
import { BranchPills } from './branch-pills';

@Component({
  selector: 'app-tool-card',
  imports: [UiCard, UiCardHeader, UiCardFooter, UiButton, BranchPills],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-card class="outil">
      <header uiCardHeader>
        <h3>{{ tool().name }}</h3>
        <app-branch-pills [branches]="tool().branches" />
      </header>
      <p class="secondaire">{{ tool().description }}</p>
      <p class="code secondaire">{{ host() }}</p>
      <footer uiCardFooter>
        <a
          uiButton
          variant="secondary"
          iconEnd="lucide:external-link"
          [href]="tool().url"
          target="_blank"
          rel="noopener noreferrer"
          >Ouvrir {{ tool().name }}<span class="visually-hidden"> (nouvel onglet)</span></a
        >
      </footer>
    </ui-card>
  `,
  styles: `
    :host {
      display: block;
    }
    .outil {
      height: 100%;
    }
    header {
      display: grid;
      gap: var(--imp-e-2);
    }
  `,
})
export class ToolCard {
  readonly tool = input.required<Tool>();

  protected host(): string {
    try {
      return new URL(this.tool().url).host;
    } catch {
      return '';
    }
  }
}
