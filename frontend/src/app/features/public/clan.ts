import { ChangeDetectionStrategy, Component, afterRenderEffect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PublicApi } from '../../core/api/public-api';
import { BRANCHES } from '../../core/branches';
import { RichText } from '../../shared/rich-text';
import {
  UiArabesqueFrame,
  UiBranchBadge,
  UiButton,
  UiCard,
  UiMenu,
  UiMenuItem,
} from 'ic-angular-uikit';
import { PageHeader } from '../../shared/page-header';
import { SectionTitle } from '../../shared/section-title';
import { remote } from '../../shared/remote';
import { Sceau } from '../../shared/sceau';
import { Status } from '../../shared/status';

@Component({
  selector: 'app-clan',
  imports: [
    RouterLink,
    UiMenu,
    UiMenuItem,
    UiArabesqueFrame,
    UiCard,
    UiBranchBadge,
    UiButton,
    PageHeader,
    SectionTitle,
    RichText,
    Sceau,
    Status,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <app-page-header
        eyebrow="Le clan"
        heading="L’Imperium"
        lead="Jouer, regarder, raconter, coder."
      />

      @let p = pages();
      <app-status [state]="p.state" [empty]="p.state === 'ok' && p.value.length === 0" />
      @if (p.state === 'ok' && p.value.length) {
        <div class="disposition">
          <ui-menu class="sommaire" ariaLabel="Sommaire">
            @for (page of p.value; track page.id) {
              <a
                uiMenuItem
                routerLink="."
                [fragment]="page.slug"
                [active]="fragment() === page.slug"
                [attr.aria-current]="fragment() === page.slug ? 'location' : null"
                (click)="onLink(page.slug)"
                >{{ page.title }}</a
              >
            }
          </ui-menu>
          <div class="pile sections">
            @for (page of p.value; track page.id) {
              <section [id]="page.slug" class="section-clan">
                <ui-arabesque-frame [heading]="page.title" ornament="corners">
                  <app-rich-text [html]="page.content" />
                </ui-arabesque-frame>
              </section>
            }
          </div>
        </div>
      }

      <section class="section" aria-labelledby="titre-branches">
        <app-section-title id="titre-branches" eyebrow="Quatre voies" heading="Les branches" />
        <div class="grille">
          @for (b of branches; track b.code) {
            <a class="lien-carte" [routerLink]="['/branches', b.code.toLowerCase()]">
              <ui-card [interactive]="true" class="branche">
                <div class="branche-contenu">
                  <app-sceau [branches]="[b.code]" [size]="56" [decorative]="true" />
                  <div class="pile">
                    <ui-branch-badge [branch]="b.uikit" />
                    <h3>{{ b.code }} · {{ b.short }}</h3>
                    <p class="secondaire">{{ b.tagline }}</p>
                  </div>
                </div>
              </ui-card>
            </a>
          }
        </div>
        <p class="secondaire">
          Un membre peut appartenir à plusieurs branches : son sceau allume l’arc de chacune.
        </p>
        <a uiButton size="lg" routerLink="/rejoindre" class="rejoindre">Rejoindre l’Imperium</a>
      </section>
    </div>
  `,
  styles: `
    .disposition {
      display: grid;
      gap: var(--imp-e-5);
    }
    @media (min-width: 900px) {
      .disposition {
        grid-template-columns: 220px 1fr;
        align-items: start;
      }
      .sommaire {
        position: sticky;
        top: 100px;
      }
    }
    .sections {
      gap: var(--imp-e-5);
    }
    .section-clan {
      scroll-margin-top: 100px;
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
      grid-template-columns: 56px minmax(0, 1fr);
      gap: var(--imp-e-4);
    }
    .rejoindre {
      justify-self: start;
    }
  `,
})
export class Clan {
  protected readonly branches = BRANCHES;
  protected readonly pages = remote(inject(PublicApi).pages());
  /** Section visée par l'adresse (/le-clan#reglement), mise en avant dans le sommaire */
  protected readonly fragment = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  constructor() {
    // Lien direct vers une section : les sections arrivent après la navigation, on défile une fois
    // qu'elles sont affichées (le défilement automatique du routeur a eu lieu trop tôt).
    afterRenderEffect(() => {
      const fragment = this.fragment();
      if (this.pages().state === 'ok' && fragment && !this.scrolledTo) {
        this.scrolledTo = fragment;
        this.goTo(fragment);
      }
    });
  }

  private scrolledTo: string | null = null;

  /**
   * Clic dans le sommaire : le routeur (routerLink + fragment, anchorScrolling) défile vers une NOUVELLE
   * section ; un second clic sur la section déjà visée serait ignoré par lui, on défile alors ici.
   */
  protected onLink(slug: string): void {
    if (this.fragment() === slug) {
      this.goTo(slug);
    }
  }

  /** Défile jusqu'à la section (marge prévue pour l'en-tête collant : scroll-margin-top). */
  private goTo(slug: string): void {
    this.scrolledTo = slug;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      document
        .getElementById(slug)
        ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }),
    );
  }
}
