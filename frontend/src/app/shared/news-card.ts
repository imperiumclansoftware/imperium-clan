import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiCard, UiCardFooter, UiCardHeader, UiCardMedia } from 'ic-angular-uikit';
import { NewsSummary } from '../core/api/models';
import { BranchPills } from './branch-pills';
import { NewsIllustration } from './news-illustration';

@Component({
  selector: 'app-news-card',
  imports: [
    RouterLink,
    DatePipe,
    UiCard,
    UiCardMedia,
    UiCardHeader,
    UiCardFooter,
    BranchPills,
    NewsIllustration,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-card [interactive]="true" class="actu">
      <!-- Toujours une illustration (image envoyée ou remplacement) : cartes de hauteur homogène. -->
      <app-news-illustration uiCardMedia [src]="news().coverUrl" [branches]="news().branches" />
      <header uiCardHeader>
        <p class="libelle">
          @if (news().publishedAt; as date) {
            <time [attr.datetime]="date">{{ date | date: 'd MMMM y' }}</time>
          }
        </p>
        <h3>
          <a [routerLink]="['/actualites', news().slug]" class="lien-etendu">{{ news().title }}</a>
        </h3>
      </header>
      <p class="secondaire">{{ news().excerpt }}</p>
      @if (news().branches.length) {
        <footer uiCardFooter>
          <app-branch-pills [branches]="news().branches" />
        </footer>
      }
    </ui-card>
  `,
  styles: `
    :host {
      display: block;
    }
    .actu {
      position: relative;
      height: 100%;
    }
    h3 {
      font-size: var(--imp-taille-l);
      line-height: 1.3;
    }
    .lien-etendu {
      text-decoration: none;
      color: inherit;
    }
    /* Toute la carte est cliquable, le lien reste le seul élément focalisable */
    .lien-etendu::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: var(--ui-radius-lg);
    }
    .lien-etendu:focus-visible {
      outline: none;
    }
    .lien-etendu:focus-visible::after {
      outline: 2px solid var(--ui-color-focus-ring);
      outline-offset: 3px;
    }
  `,
})
export class NewsCard {
  readonly news = input.required<NewsSummary>();
}
