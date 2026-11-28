import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { UiAlert, UiBadge, UiCell, UiSwitch, UiTable, UiTableColumn } from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminAccount } from '../../core/api/models';
import { AuthService } from '../../core/auth.service';
import { AdminHeader } from '../../shared/admin-header';

/**
 * Comptes du portail. Les membres se connectent avec Conclave : leurs droits en viennent à chaque
 * connexion (branche Communication → actualités). Seuls les administrateurs se désignent ici.
 */
@Component({
  selector: 'app-accounts-admin',
  imports: [DatePipe, AdminHeader, UiTable, UiCell, UiBadge, UiSwitch, UiAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      heading="Comptes"
      description="Un compte est créé à la première connexion avec Conclave. Les droits suivent Conclave à chaque connexion : membre du clan → espace membre ; branche Communication → actualités pour toutes les branches. Les administrateurs se désignent ici."
    />

    <div class="messages">
      @if (message()) {
        <ui-alert
          tone="success"
          [autoHide]="false"
          [dismissible]="true"
          (dismissed)="message.set(null)"
          >{{ message() }}</ui-alert
        >
      }
      @if (error()) {
        <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
      }
    </div>

    <ui-table
      [data]="accounts()"
      [columns]="columns"
      [searchable]="true"
      searchPlaceholder="Rechercher un compte…"
      [filterable]="true"
      [paginated]="true"
      [pageSize]="25"
      [trackBy]="trackById"
      regionLabel="Comptes"
      emptyText="Aucun compte."
      [sort]="{ key: 'lastLoginAt', direction: 'desc' }"
    >
      <ng-template uiCell="displayName" let-item>
        <span class="nom">{{ item.displayName }}</span>
        @if (item.email) {
          <span class="secondaire courriel">{{ item.email }}</span>
        }
      </ng-template>
      <ng-template uiCell="rights" let-item>
        <span class="droits">
          @if (item.admin) {
            <ui-badge tone="primary" appearance="solid" icon="lucide:shield-check"
              >Administrateur</ui-badge
            >
          }
          @if (item.editor) {
            <ui-badge tone="primary" icon="lucide:newspaper">Actualités</ui-badge>
          }
          <ui-badge tone="neutral" appearance="outline">Espace membre</ui-badge>
        </span>
      </ng-template>
      <ng-template uiCell="lastLoginAt" let-item>
        @if (item.lastLoginAt) {
          <time [attr.datetime]="item.lastLoginAt">{{
            item.lastLoginAt | date: 'd MMM y, HH:mm'
          }}</time>
        } @else {
          <span class="secondaire">—</span>
        }
      </ng-template>
      <ng-template uiCell="admin" let-item>
        <span class="admin">
          <ui-switch
            [checked]="drafts()[item.id] ?? item.admin"
            [disabled]="saving() === item.id || item.id === me()"
            (changed)="setAdmin(item, $event)"
            ><span class="visually-hidden">Administrateur : {{ item.displayName }}</span></ui-switch
          >
          @if (item.id === me()) {
            <span class="secondaire">(toi)</span>
          }
        </span>
      </ng-template>
    </ui-table>
  `,
  styles: `
    .messages {
      display: grid;
      gap: var(--imp-e-3);
    }
    .messages:not(:empty) {
      margin-bottom: var(--imp-e-4);
    }
    .nom {
      display: block;
      font-weight: 600;
    }
    .courriel {
      font-size: var(--imp-taille-s);
    }
    .droits {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-1);
    }
    .admin {
      display: inline-flex;
      align-items: center;
      gap: var(--imp-e-2);
      min-height: 44px;
    }
  `,
})
export class AccountsAdmin {
  private readonly api = inject(AdminApi);

  protected readonly accounts = signal<AdminAccount[]>([]);
  protected readonly saving = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  /** État choisi en attente de la réponse du serveur (retiré ensuite : refusé, on revient à l'état réel). */
  protected readonly drafts = signal<Readonly<Record<string, boolean>>>({});
  private readonly auth = inject(AuthService);
  /** Son propre compte : l'interrupteur est verrouillé (on ne se retire pas le rôle soi-même) */
  protected readonly me = computed(() => this.auth.currentUser()?.id ?? null);

  protected readonly columns: UiTableColumn<AdminAccount>[] = [
    {
      key: 'displayName',
      header: 'Compte',
      sortable: true,
      value: (a) => `${a.displayName} ${a.email ?? ''}`.trim(),
      filter: { type: 'text' },
    },
    {
      key: 'conclave',
      header: 'Connexion',
      sortable: true,
      value: (a) => (a.conclave ? 'Conclave' : 'Compte local'),
      filter: { type: 'select' },
    },
    {
      key: 'rights',
      header: 'Droits',
      value: (a) =>
        [a.admin ? 'Administrateur' : '', a.editor ? 'Actualités' : '', 'Espace membre']
          .filter(Boolean)
          .join(', '),
      filter: { type: 'text' },
    },
    {
      key: 'lastLoginAt',
      header: 'Dernière connexion',
      sortable: true,
      value: (a) => a.lastLoginAt ?? '',
    },
    {
      key: 'admin',
      header: 'Administrateur',
      sortable: true,
      value: (a) => (a.admin ? 'Oui' : 'Non'),
      filter: { type: 'select' },
      exportable: false,
    },
  ];
  protected readonly trackById = (a: AdminAccount): string => a.id;

  constructor() {
    this.api.accounts().subscribe((items) => this.accounts.set(items));
  }

  protected setAdmin(account: AdminAccount, admin: boolean): void {
    if (account.id === this.me()) {
      return;
    }
    this.drafts.update((d) => ({ ...d, [account.id]: admin }));
    this.saving.set(account.id);
    this.message.set(null);
    this.error.set(null);
    this.api.setAccountAdmin(account.id, admin).subscribe({
      next: (updated) => {
        this.saving.set(null);
        this.accounts.update((list) => list.map((a) => (a.id === updated.id ? updated : a)));
        this.clearDraft(account.id);
        this.message.set(
          `${updated.displayName} ${updated.admin ? 'est administrateur' : 'n’est plus administrateur'}.`,
        );
      },
      error: (e: unknown) => {
        this.saving.set(null);
        this.clearDraft(account.id); // refusé (dernier administrateur…) : on revient à l'état réel
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  private clearDraft(id: string): void {
    this.drafts.update((d) => Object.fromEntries(Object.entries(d).filter(([key]) => key !== id)));
  }
}
