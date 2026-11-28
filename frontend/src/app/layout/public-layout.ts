import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { inject } from '@angular/core';
import { PublicApi } from '../core/api/public-api';
import { AuthService } from '../core/auth.service';
import { backgroundUrl } from '../core/backgrounds';
import { BranchTheme } from '../core/branch-theme';
import {
  UiAppBar,
  UiAppBarEnd,
  UiAppBarStart,
  UiButton,
  UiIcon,
  UiMenu,
  UiMenuItem,
  UiOrnament,
} from 'ic-angular-uikit';
import { Bandeau } from '../shared/bandeau';

@Component({
  selector: 'app-public-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    UiAppBar,
    UiAppBarStart,
    UiAppBarEnd,
    UiMenu,
    UiMenuItem,
    UiButton,
    UiIcon,
    UiOrnament,
    NgTemplateOutlet,
    Bandeau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <ui-app-bar class="entete" [sticky]="true" [breakpoint]="1080" menuLabel="Menu">
      <a uiAppBarStart routerLink="/" class="marque" aria-label="Imperium Clan — accueil">
        <img src="brand/imperium-logo-horizontal-fond-sombre.svg" alt="" width="200" height="59" />
      </a>
      <ui-menu orientation="horizontal" ariaLabel="Navigation principale">
        @for (link of links; track link.path) {
          <a
            uiMenuItem
            [routerLink]="link.path"
            routerLinkActive="is-active"
            ariaCurrentWhenActive="page"
            >{{ link.label }}</a
          >
        }
        @if (!auth.isAuthenticated()) {
          <a
            uiMenuItem
            class="menu-rejoindre"
            routerLink="/rejoindre"
            routerLinkActive="is-active"
            ariaCurrentWhenActive="page"
            >Rejoindre le clan</a
          >
        }
      </ui-menu>
      <div uiAppBarEnd class="compte">
        @if (auth.isAuthenticated()) {
          @if (auth.isEditor()) {
            <a
              uiButton
              class="bouton-admin"
              variant="outline"
              size="sm"
              icon="lucide:shield"
              routerLink="/admin"
              >Admin</a
            >
          }
          <button
            uiButton
            variant="ghost"
            size="sm"
            icon="lucide:log-out"
            [iconOnly]="true"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            (click)="logout()"
          ></button>
        } @else {
          <a uiButton size="sm" class="cta" routerLink="/rejoindre"
            ><span class="cta-long">Rejoindre le clan</span
            ><span class="cta-court">Rejoindre</span></a
          >
        }
      </div>
    </ui-app-bar>

    <main id="contenu" tabindex="-1">
      <!-- Fond du clan sur tout le site ; il s'efface en fondu dans une zone de branche (qui a le sien). -->
      <div class="fond-site" aria-hidden="true" [class.masque]="theme.current() !== null">
        <img [src]="fondClan" alt="" fetchpriority="high" />
      </div>
      <router-outlet />
    </main>

    <footer class="pied">
      <div class="conteneur pied-contenu">
        <div class="pile">
          <ui-ornament kind="flourish" class="pied-ornement" />
          <p class="gothique pied-titre">Imperium</p>
          <p class="secondaire">Jouer, regarder, raconter, coder.</p>
        </div>
        <nav aria-label="Liens de pied de page">
          <ul role="list" class="liens-apps">
            @for (link of footerLinks(); track link.id) {
              <li>
                @if (link.url.startsWith('/')) {
                  <a [routerLink]="link.url">
                    <ng-container
                      [ngTemplateOutlet]="iconeLien"
                      [ngTemplateOutletContext]="{ $implicit: link.icon }"
                    />{{ link.label }}
                  </a>
                } @else {
                  <a [href]="link.url" rel="noopener">
                    <ng-container
                      [ngTemplateOutlet]="iconeLien"
                      [ngTemplateOutletContext]="{ $implicit: link.icon }"
                    />{{ link.label }}
                  </a>
                }
              </li>
            }
            <li>
              <a routerLink="/admin">
                <span class="icone-app" aria-hidden="true"
                  ><ui-icon name="lucide:shield" size="16px" /></span
                >Administration
              </a>
            </li>
          </ul>
          <ng-template #iconeLien let-icon>
            @switch (icon) {
              @case (null) {}
              @case ('conclave') {
                <img src="brand/apps/conclave.svg" alt="" width="24" height="24" />
              }
              @case ('avenger') {
                <img src="brand/apps/avenger.svg" alt="" width="24" height="24" />
              }
              @default {
                <span class="icone-app" aria-hidden="true"
                  ><ui-icon [name]="'lucide:' + icon" size="16px"
                /></span>
              }
            }
          </ng-template>
        </nav>
      </div>
      <app-bandeau />
    </footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }
    main {
      flex: 1;
      outline: none;
      position: relative;
      isolation: isolate;
    }
    .fond-site {
      position: absolute;
      inset: 0 0 auto 0;
      height: clamp(560px, 46vw, 720px);
      overflow: hidden;
      pointer-events: none;
      z-index: -1;
      transition: opacity 0.7s ease;
    }
    .fond-site.masque {
      opacity: 0;
    }
    .fond-site img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    /* Voile : lisibilité des titres et fondu dans la couleur de la page. */
    .fond-site::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to bottom,
        rgb(14 14 16 / 0.4),
        rgb(14 14 16 / 0.65) 55%,
        var(--imp-noir)
      );
    }
    .entete {
      /* Liseré à la couleur d'accent : or par défaut, couleur de la branche dans sa zone (animé). */
      border-bottom: 2px solid var(--accent-trait);
      z-index: 10;
    }
    .marque img {
      width: 180px;
      height: auto;
    }
    .compte {
      display: flex;
      align-items: center;
      gap: var(--imp-e-2);
    }
    .menu-rejoindre {
      display: none;
    }
    /* Petit écran : libellé court, pour laisser la place au bouton du menu. */
    .cta-court {
      display: none;
    }
    @media (max-width: 480px) {
      .cta-long {
        display: none;
      }
      .cta-court {
        display: inline;
      }
    }
    /* Petit écran : l'administration reste accessible par le lien du pied de page. */
    @media (max-width: 480px) {
      .bouton-admin {
        display: none;
      }
    }
    /* Très petit écran : l'appel « Rejoindre » est dans le menu (et sur l'accueil). */
    @media (max-width: 400px) {
      .compte .cta {
        display: none;
      }
      .menu-rejoindre {
        display: flex;
      }
    }
    .pied nav ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .pied-ornement {
      width: 120px;
      color: var(--ui-ornament-color);
    }
    .pied {
      border-top: 1px solid var(--imp-trait);
      margin-top: var(--imp-e-8);
    }
    .pied-contenu {
      display: flex;
      justify-content: space-between;
      gap: var(--imp-e-6);
      flex-wrap: wrap;
      padding-top: var(--imp-e-7);
      padding-bottom: var(--imp-e-7);
    }
    .pied-titre {
      font-size: var(--imp-taille-titre-s);
      line-height: 1;
    }
    /* Liens des applications sur une ligne (retour à la ligne sur petit écran). */
    .liens-apps {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-2) var(--imp-e-6);
    }
    .pied ul a {
      color: var(--imp-gris-sombre);
      text-decoration: none;
      display: inline-flex;
      min-height: 44px;
      align-items: center;
      gap: var(--imp-e-3);
    }
    /* Icônes des applications : même taille et même arrondi pour toutes. */
    .pied ul a img,
    .icone-app {
      width: 24px;
      height: 24px;
      flex: none;
      border-radius: 6px;
    }
    .icone-app {
      display: grid;
      place-items: center;
      border: 1px solid var(--imp-trait-fort);
      color: var(--imp-ivoire);
    }
    .pied ul a:hover {
      color: var(--imp-ivoire);
      text-decoration: underline;
    }
  `,
})
export class PublicLayout {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(BranchTheme);
  protected readonly fondClan = backgroundUrl('clan');
  private readonly router = inject(Router);
  /** Liens du pied de page, gérés dans l'administration (« Pied de page ») ; sans réponse : aucun. */
  protected readonly footerLinks = toSignal(
    inject(PublicApi)
      .footerLinks()
      .pipe(catchError(() => of([]))),
    { initialValue: [] },
  );
  protected readonly links = [
    { path: '/le-clan', label: 'Le clan' },
    { path: '/branches', label: 'Branches' },
    { path: '/membres', label: 'Membres' },
    { path: '/outils', label: 'Outils' },
    { path: '/actualites', label: 'Actualités' },
    { path: '/galerie', label: 'Galerie' },
    { path: '/ressources', label: 'Ressources' },
  ];

  protected logout(): void {
    this.auth.logout().subscribe({ complete: () => void this.router.navigate(['/']) });
  }
}
