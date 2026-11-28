import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicApi } from '../../core/api/public-api';
import { BRANCHES } from '../../core/branches';
import { UiBranchBadge, UiButton, UiCard } from 'ic-angular-uikit';
import { NewsCard } from '../../shared/news-card';
import { SectionTitle } from '../../shared/section-title';
import { remote } from '../../shared/remote';
import { Sceau } from '../../shared/sceau';
import { Status } from '../../shared/status';
import { ToolCard } from '../../shared/tool-card';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    UiButton,
    UiCard,
    UiBranchBadge,
    Sceau,
    SectionTitle,
    NewsCard,
    ToolCard,
    Status,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="conteneur hero-grille">
        <app-sceau
          [size]="300"
          class="hero-sceau"
          title="Sceau du clan Imperium : les quatre branches"
        />
        <div class="pile hero-texte">
          <p class="libelle">Clan <span class="gothique marque-texte">Imperium</span></p>
          <h1>Jouer, regarder, raconter, coder.</h1>
          <p class="accroche secondaire">
            Quatre branches, un seul clan — et chacun peut en rejoindre plusieurs.
          </p>
          <div class="ligne">
            <a uiButton size="lg" routerLink="/rejoindre">Rejoindre le clan</a>
            <a uiButton size="lg" variant="outline" icon="lucide:users" routerLink="/membres"
              >Découvrir les membres</a
            >
          </div>
        </div>
      </div>
    </section>

    <section class="conteneur section" aria-labelledby="titre-branches">
      <app-section-title
        id="titre-branches"
        eyebrow="Nos branches"
        heading="Quatre voies, un sceau"
      />
      <div class="grille">
        @for (b of branches; track b.code) {
          <a class="lien-carte" [routerLink]="['/branches', b.code.toLowerCase()]">
            <ui-card [interactive]="true" class="branche">
              <div class="branche-contenu">
                <app-sceau [branches]="[b.code]" [size]="64" [decorative]="true" />
                <div class="pile">
                  <ui-branch-badge [branch]="b.uikit" />
                  <h3>{{ b.name }}</h3>
                  <p class="secondaire">{{ b.tagline }}</p>
                </div>
              </div>
            </ui-card>
          </a>
        }
      </div>
    </section>

    <section class="conteneur section" aria-labelledby="titre-outils">
      <app-section-title id="titre-outils" eyebrow="Les outils du clan" heading="Nos quartiers" />
      @let t = tools();
      <app-status [state]="t.state" [empty]="t.state === 'ok' && t.value.length === 0" />
      @if (t.state === 'ok') {
        <div class="grille-l">
          @for (tool of t.value; track tool.id) {
            <app-tool-card [tool]="tool" />
          }
        </div>
        <a uiButton variant="ghost" iconEnd="lucide:wrench" routerLink="/outils" class="voir-tout"
          >Tous les outils par branche</a
        >
      }
    </section>

    <section class="conteneur section" aria-labelledby="titre-actus">
      <app-section-title id="titre-actus" eyebrow="Actualités" heading="Les dernières nouvelles" />
      @let n = news();
      <app-status
        [state]="n.state"
        [empty]="n.state === 'ok' && n.value.length === 0"
        emptyText="Pas encore d’actualité publiée."
      />
      @if (n.state === 'ok' && n.value.length) {
        <div class="grille-l">
          @for (item of n.value; track item.id) {
            <app-news-card [news]="item" />
          }
        </div>
        <a
          uiButton
          variant="ghost"
          iconEnd="lucide:newspaper"
          routerLink="/actualites"
          class="voir-tout"
          >Toutes les actualités</a
        >
      }
    </section>
  `,
  styles: `
    .hero-grille {
      position: relative;
      z-index: 1;
    }
    .hero {
      position: relative;
      overflow: hidden;
      padding: var(--imp-e-8) 0;
      border-bottom: 1px solid var(--imp-trait);
    }
    .hero-grille {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--imp-e-7);
      align-items: center;
      justify-items: center;
      text-align: center;
    }
    .hero-texte {
      gap: var(--imp-e-5);
      justify-items: center;
    }
    .hero-texte .ligne {
      justify-content: center;
    }
    /* Écran très étroit : les libellés des boutons passent à la ligne plutôt que de déborder. */
    .hero-texte .ligne a {
      max-width: 100%;
      text-align: center;
    }
    .hero-texte .ligne a ::ng-deep .ui-button__label {
      white-space: normal;
    }
    .hero-sceau {
      width: min(300px, 70vw);
    }
    .hero-sceau ::ng-deep svg {
      width: 100%;
      height: auto;
    }
    h1 {
      font-size: clamp(2.5rem, 7vw, var(--imp-taille-titre-l));
    }
    .accroche {
      font-size: var(--imp-taille-l);
      max-width: 40ch;
    }
    @media (min-width: 900px) {
      .hero-grille {
        grid-template-columns: auto 1fr;
        justify-items: start;
        text-align: left;
      }
      .hero-texte {
        justify-items: start;
      }
      .hero-texte .ligne {
        justify-content: flex-start;
      }
    }
    .lien-carte {
      display: block;
      text-decoration: none;
      color: inherit;
      border-radius: var(--ui-radius-lg);
    }
    .branche {
      height: 100%;
    }
    .branche-contenu {
      display: grid;
      grid-template-columns: 64px minmax(0, 1fr);
      align-items: start;
      gap: var(--imp-e-4);
    }
    .marque-texte {
      font-size: 1.1rem;
      letter-spacing: 0;
      color: var(--ui-imp-gold-light);
    }
    .voir-tout {
      justify-self: start;
      max-width: 100%;
    }
    .voir-tout ::ng-deep .ui-button__label {
      white-space: normal;
    }
  `,
})
export class Home {
  private readonly api = inject(PublicApi);

  protected readonly branches = BRANCHES;
  protected readonly tools = remote(this.api.tools());
  protected readonly news = remote(this.api.news(1, 3));
}
