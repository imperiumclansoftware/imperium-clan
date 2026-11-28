import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  UiButton,
  UiLayout,
  UiLayoutHeader,
  UiMenu,
  UiMenuGroup,
  UiMenuItem,
  UiSidebar,
  UiSidebarFooter,
  UiSidebarToggle,
} from 'ic-angular-uikit';
import { AuthService } from '../core/auth.service';
import { Sceau } from '../shared/sceau';

interface AdminLink {
  readonly path: string;
  readonly label: string;
  readonly icon: string;
  readonly exact: boolean;
  /** Réservé aux administrateurs (les éditeurs n'ont que les actualités et la galerie) */
  readonly admin: boolean;
  readonly group: 'contenu' | 'clan';
}

/**
 * Administration : ui-layout de l'UiKit, colonne de navigation repliable en rail (icônes seules),
 * tiroir sur mobile.
 */
@Component({
  selector: 'app-admin-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    UiLayout,
    UiLayoutHeader,
    UiSidebar,
    UiSidebarFooter,
    UiSidebarToggle,
    UiMenu,
    UiMenuGroup,
    UiMenuItem,
    UiButton,
    Sceau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-layout contentLabel="Administration" class="admin">
      <header uiLayoutHeader class="entete">
        <button
          uiButton
          variant="ghost"
          [iconOnly]="true"
          icon="lucide:menu"
          aria-label="Afficher ou réduire la navigation"
          [uiSidebarToggle]="nav"
        ></button>
        <a routerLink="/admin" class="marque">
          <app-sceau [size]="36" [decorative]="true" />
          <span class="gothique">Imperium</span>
          <span class="libelle">Administration</span>
        </a>
        <span class="espace"></span>
        <span class="secondaire utilisateur">{{ auth.currentUser()?.displayName }}</span>
      </header>

      <ui-sidebar #nav ariaLabel="Navigation de l’administration" collapseTo="rail" mode="push">
        <ui-menu ariaLabel="Administration">
          @for (link of contenu(); track link.path) {
            <a
              uiMenuItem
              [icon]="link.icon"
              [routerLink]="link.path"
              routerLinkActive="is-active"
              [routerLinkActiveOptions]="{ exact: link.exact }"
              ariaCurrentWhenActive="page"
              >{{ link.label }}</a
            >
          }
          @if (clan().length) {
            <ui-menu-group label="Le clan">
              @for (link of clan(); track link.path) {
                <a
                  uiMenuItem
                  [icon]="link.icon"
                  [routerLink]="link.path"
                  routerLinkActive="is-active"
                  [routerLinkActiveOptions]="{ exact: link.exact }"
                  ariaCurrentWhenActive="page"
                  >{{ link.label }}</a
                >
              }
            </ui-menu-group>
          }
        </ui-menu>
        <div uiSidebarFooter class="pied-colonne">
          <a uiMenuItem icon="lucide:home" routerLink="/">Voir le site</a>
          <a uiMenuItem icon="lucide:folder-open" routerLink="/ressources">Espace membre</a>
          <button uiMenuItem icon="lucide:log-out" (click)="logout()">Se déconnecter</button>
        </div>
      </ui-sidebar>

      <div class="contenu">
        <router-outlet />
      </div>
    </ui-layout>
  `,
  styles: `
    .entete {
      display: flex;
      align-items: center;
      gap: var(--imp-e-3);
      padding: var(--imp-e-2) var(--imp-e-4);
      border-bottom: 1px solid rgb(212 175 55 / 0.3);
      background: var(--ui-color-surface);
    }
    .marque {
      display: flex;
      align-items: center;
      gap: var(--imp-e-2);
      text-decoration: none;
      color: inherit;
    }
    .marque .gothique {
      font-size: 1.5rem;
      line-height: 1;
    }
    .espace {
      flex: 1;
    }
    @media (max-width: 640px) {
      .marque .libelle,
      .utilisateur {
        display: none;
      }
    }
    .contenu {
      padding: var(--imp-e-6) var(--imp-e-4);
      min-width: 0;
    }
    @media (min-width: 768px) {
      .contenu {
        padding: var(--imp-e-7);
      }
    }
  `,
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly links = computed<AdminLink[]>(() => {
    const all: AdminLink[] = [
      {
        path: '/admin',
        label: 'Tableau de bord',
        icon: 'lucide:layout-dashboard',
        exact: true,
        admin: false,
        group: 'contenu',
      },
      {
        path: '/admin/actualites',
        label: 'Actualités',
        icon: 'lucide:newspaper',
        exact: false,
        admin: false,
        group: 'contenu',
      },
      {
        path: '/admin/galerie',
        label: 'Galerie',
        icon: 'lucide:images',
        exact: false,
        admin: false,
        group: 'contenu',
      },
      {
        path: '/admin/presentation',
        label: 'Présentation',
        icon: 'lucide:book-open',
        exact: false,
        admin: true,
        group: 'contenu',
      },
      {
        path: '/admin/ressources',
        label: 'Ressources',
        icon: 'lucide:folder-open',
        exact: false,
        admin: true,
        group: 'contenu',
      },
      {
        path: '/admin/pied-de-page',
        label: 'Pied de page',
        icon: 'lucide:link',
        exact: false,
        admin: true,
        group: 'contenu',
      },
      {
        path: '/admin/branches',
        label: 'Branches',
        icon: 'lucide:shield',
        exact: false,
        admin: true,
        group: 'clan',
      },
      {
        path: '/admin/outils',
        label: 'Outils',
        icon: 'lucide:wrench',
        exact: false,
        admin: true,
        group: 'clan',
      },
      {
        path: '/admin/membres',
        label: 'Membres',
        icon: 'lucide:users',
        exact: false,
        admin: true,
        group: 'clan',
      },
      {
        path: '/admin/candidatures',
        label: 'Candidatures',
        icon: 'lucide:inbox',
        exact: false,
        admin: true,
        group: 'clan',
      },
      {
        path: '/admin/comptes',
        label: 'Comptes',
        icon: 'lucide:user-check',
        exact: false,
        admin: true,
        group: 'clan',
      },
    ];
    return all.filter((l) => !l.admin || this.auth.isAdmin());
  });
  protected readonly contenu = computed(() => this.links().filter((l) => l.group === 'contenu'));
  protected readonly clan = computed(() => this.links().filter((l) => l.group === 'clan'));

  protected logout(): void {
    this.auth.logout().subscribe({ complete: () => void this.router.navigate(['/']) });
  }
}
