import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiCard, UiCardHeader, UiIcon } from 'ic-angular-uikit';
import { AuthService } from '../../core/auth.service';
import { AdminHeader } from '../../shared/admin-header';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, UiCard, UiCardHeader, UiIcon, AdminHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Tableau de bord"
      [heading]="'Salut, ' + (auth.currentUser()?.displayName ?? '')"
    />
    <div class="grille">
      @for (c of cards(); track c.path) {
        <a [routerLink]="c.path" class="lien-carte">
          <ui-card [interactive]="true" class="carte-admin">
            <header uiCardHeader class="tete">
              <ui-icon [name]="c.icon" class="icone" />
              <h2>{{ c.title }}</h2>
            </header>
            <p class="secondaire">{{ c.text }}</p>
          </ui-card>
        </a>
      }
    </div>
  `,
  styles: `
    .lien-carte {
      display: block;
      text-decoration: none;
      color: inherit;
      border-radius: var(--ui-radius-lg);
    }
    .carte-admin {
      height: 100%;
    }
    .tete {
      display: flex;
      align-items: center;
      gap: var(--imp-e-3);
    }
    .icone {
      font-size: 1.5rem;
      color: var(--ui-imp-gold-light);
    }
    h2 {
      font-size: var(--imp-taille-m);
    }
  `,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);

  private readonly all = [
    {
      path: '/admin/actualites',
      icon: 'lucide:newspaper',
      title: 'Actualités',
      text: 'Rédiger, programmer et publier les news du clan.',
      admin: false,
    },
    {
      path: '/admin/galerie',
      icon: 'lucide:images',
      title: 'Galerie',
      text: 'Albums d’événements, photos et légendes.',
      admin: false,
    },
    {
      path: '/admin/candidatures',
      icon: 'lucide:inbox',
      title: 'Candidatures',
      text: 'Lire et traiter les demandes pour rejoindre le clan.',
      admin: true,
    },
    {
      path: '/admin/presentation',
      icon: 'lucide:book-open',
      title: 'Présentation',
      text: 'Histoire, valeurs, règlement : les sections de la page « Le clan ».',
      admin: true,
    },
    {
      path: '/admin/membres',
      icon: 'lucide:users',
      title: 'Membres',
      text: 'Membres synchronisés depuis Conclave et grades du règlement.',
      admin: true,
    },
    {
      path: '/admin/comptes',
      icon: 'lucide:user-check',
      title: 'Comptes',
      text: 'Comptes du portail et administrateurs.',
      admin: true,
    },
    {
      path: '/admin/branches',
      icon: 'lucide:shield',
      title: 'Branches',
      text: 'Présentation de la zone de chaque branche.',
      admin: true,
    },
    {
      path: '/admin/outils',
      icon: 'lucide:wrench',
      title: 'Outils',
      text: 'Conclave, Avenger… et leurs branches.',
      admin: true,
    },
    {
      path: '/admin/ressources',
      icon: 'lucide:folder-open',
      title: 'Ressources',
      text: 'Logos et fichiers téléchargeables par les membres.',
      admin: true,
    },
  ];
  protected readonly cards = computed(() =>
    this.all.filter((c) => !c.admin || this.auth.isAdmin()),
  );
}
