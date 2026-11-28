import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicApi } from '../../core/api/public-api';
import { backgroundUrl } from '../../core/backgrounds';
import { BRANCHES } from '../../core/branches';
import { UiBranchBadge, UiCard, UiCardMedia } from 'ic-angular-uikit';
import { PageHeader } from '../../shared/page-header';
import { remote } from '../../shared/remote';
import { Sceau } from '../../shared/sceau';

@Component({
  selector: 'app-branches-index',
  imports: [RouterLink, UiCard, UiCardMedia, UiBranchBadge, PageHeader, Sceau],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <app-page-header
        eyebrow="Les branches"
        heading="Quatre voies, un sceau"
        lead="Chaque branche a sa zone, à ses couleurs. Et chacun peut en rejoindre plusieurs."
      />
      <ul class="grille liste" role="list">
        @for (b of cards(); track b.code) {
          <li>
            <a class="lien-carte" [routerLink]="['/branches', b.code.toLowerCase()]">
              <ui-card [interactive]="true" class="branche" [style.--couleur]="b.color">
                <img uiCardMedia [src]="b.thumb" alt="" width="640" height="272" loading="lazy" />
                <div class="corps">
                  <app-sceau [branches]="[b.code]" [size]="80" [decorative]="true" class="sceau" />
                  <ui-branch-badge [branch]="b.uikit" />
                  <h2>{{ b.name }}</h2>
                  <p class="secondaire">{{ b.intro }}</p>
                  <span class="entrer">Entrer dans la zone →</span>
                </div>
              </ui-card>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .liste {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .lien-carte {
      display: block;
      text-decoration: none;
      color: inherit;
      border-radius: var(--ui-radius-lg);
      height: 100%;
    }
    .branche {
      height: 100%;
      border-top: 3px solid var(--couleur);
    }
    .branche img {
      width: 100%;
      height: auto;
      aspect-ratio: 640 / 272;
      object-fit: cover;
    }
    .corps {
      display: grid;
      gap: var(--imp-e-3);
      justify-items: start;
    }
    .sceau {
      margin-top: calc(-1 * var(--imp-e-7));
    }
    h2 {
      font-size: var(--imp-taille-l);
    }
    .entrer {
      color: var(--ui-imp-gold-light);
      font-weight: 600;
    }
  `,
})
export class BranchesIndex {
  private readonly profiles = remote(inject(PublicApi).branches());

  protected readonly cards = computed(() => {
    const p = this.profiles();
    return BRANCHES.map((b) => ({
      ...b,
      thumb: backgroundUrl(b.code, 'small'),
      intro: (p.state === 'ok' ? p.value.find((x) => x.code === b.code)?.intro : null) ?? b.tagline,
    }));
  });
}
