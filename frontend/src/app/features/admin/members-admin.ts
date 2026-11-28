import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  UiAlert,
  UiButton,
  UiCell,
  UiSelect,
  UiSelectOption,
  UiSelectOptionTemplate,
  UiTable,
  UiTableColumn,
} from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminMember } from '../../core/api/models';
import { ClanRank, RANKS, rankLabel } from '../../core/ranks';
import { AdminHeader } from '../../shared/admin-header';
import { BranchPills } from '../../shared/branch-pills';
import { RankBadge } from '../../shared/rank-badge';
import { Sceau } from '../../shared/sceau';

const RANK_OPTIONS: readonly UiSelectOption<ClanRank>[] = RANKS.map((r) => ({
  value: r.value,
  label: r.label,
}));

@Component({
  selector: 'app-members-admin',
  imports: [
    DatePipe,
    AdminHeader,
    UiTable,
    UiCell,
    UiSelect,
    UiSelectOptionTemplate,
    UiButton,
    UiAlert,
    BranchPills,
    RankBadge,
    Sceau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      heading="Membres"
      description="Synchronisés depuis Conclave : seuls les membres qui l’ont accepté apparaissent sur le portail. Le grade du règlement s’attribue ici et n’est jamais modifié par la synchronisation."
    >
      <button
        uiButton
        type="button"
        icon="lucide:refresh-cw"
        [loading]="pending()"
        [disabled]="!configured() || pending()"
        (click)="sync()"
      >
        Synchroniser maintenant
      </button>
    </app-admin-header>

    <div class="messages">
      @if (!configured()) {
        <ui-alert tone="warning" [autoHide]="false" title="Synchronisation non configurée">
          Il faut définir <span class="code">CONCLAVE_URL</span>,
          <span class="code">CONCLAVE_CLIENT_ID</span> et
          <span class="code">CONCLAVE_CLIENT_SECRET</span> côté serveur.
        </ui-alert>
      }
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
      [data]="members()"
      [columns]="columns"
      [searchable]="true"
      searchPlaceholder="Rechercher un membre…"
      [filterable]="true"
      [paginated]="true"
      [pageSize]="25"
      [trackBy]="trackById"
      regionLabel="Membres"
      emptyText="Aucun membre."
      [sort]="{ key: 'pseudo', direction: 'asc' }"
    >
      <ng-template uiCell="pseudo" let-item>
        <span class="membre">
          <app-sceau
            [branches]="item.branches"
            [size]="40"
            [avatar]="item.avatarUrl"
            [decorative]="true"
          />
          {{ item.pseudo }}
        </span>
      </ng-template>
      <ng-template uiCell="rank" let-item>
        <ui-select
          class="choix-grade"
          size="sm"
          [options]="rankOptions"
          [ariaLabel]="'Grade de ' + item.pseudo"
          [value]="drafts()[item.id] ?? item.rank"
          [disabled]="saving() === item.id"
          (valueChange)="setRank(item, $event)"
        >
          <ng-template uiSelectOption let-option>
            <app-rank-badge [rank]="option.value" />
          </ng-template>
        </ui-select>
      </ng-template>
      <ng-template uiCell="branches" let-item>
        <app-branch-pills [branches]="item.branches" />
      </ng-template>
      <ng-template uiCell="syncedAt" let-item>
        <time [attr.datetime]="item.syncedAt">{{ item.syncedAt | date: 'd MMM y, HH:mm' }}</time>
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
    .membre {
      display: inline-flex;
      align-items: center;
      gap: var(--imp-e-3);
      font-weight: 600;
    }
    .choix-grade {
      display: block;
      min-width: 10rem;
    }
  `,
})
export class MembersAdmin {
  private readonly api = inject(AdminApi);

  protected readonly members = signal<AdminMember[]>([]);
  protected readonly configured = signal(true);
  protected readonly pending = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal<string | null>(null);
  /** Grade choisi en attente de la réponse du serveur (retiré ensuite : refusé, on revient à l'ancien). */
  protected readonly drafts = signal<Readonly<Record<string, ClanRank>>>({});
  protected readonly rankOptions = RANK_OPTIONS;

  protected readonly columns: UiTableColumn<AdminMember>[] = [
    { key: 'pseudo', header: 'Membre', sortable: true, filter: { type: 'text' } },
    {
      key: 'rank',
      header: 'Grade',
      sortable: true,
      value: (m) => rankLabel(m.rank),
      filter: { type: 'select' },
    },
    {
      key: 'branches',
      header: 'Branches',
      value: (m) => m.branches.join(' '),
      filter: { type: 'text' },
    },
    { key: 'syncedAt', header: 'Dernière synchronisation', sortable: true },
  ];
  protected readonly trackById = (m: AdminMember): string => m.id;

  constructor() {
    this.load();
  }

  protected sync(): void {
    this.pending.set(true);
    this.message.set(null);
    this.error.set(null);
    this.api.syncMembers().subscribe({
      next: (r) => {
        this.pending.set(false);
        this.message.set(
          `${r.created} ajouté(s), ${r.updated} mis à jour, ${r.removed} retiré(s).`,
        );
        this.load();
      },
      error: (e: unknown) => {
        this.pending.set(false);
        this.error.set(apiErrorMessage(e, 'La synchronisation a échoué.'));
      },
    });
  }

  protected setRank(member: AdminMember, rank: ClanRank | null): void {
    if (!rank || rank === member.rank) {
      return;
    }
    this.drafts.update((d) => ({ ...d, [member.id]: rank }));
    this.saving.set(member.id);
    this.message.set(null);
    this.error.set(null);
    this.api.setMemberRank(member.id, rank).subscribe({
      next: (updated) => {
        this.saving.set(null);
        this.members.update((list) => list.map((m) => (m.id === updated.id ? updated : m)));
        this.clearDraft(member.id);
        this.message.set(`${updated.pseudo} : grade enregistré.`);
      },
      error: (e: unknown) => {
        this.saving.set(null);
        this.clearDraft(member.id); // grade refusé (ex. : déjà un Empereur) : on revient à l'ancien
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  private clearDraft(id: string): void {
    this.drafts.update((d) => Object.fromEntries(Object.entries(d).filter(([key]) => key !== id)));
  }

  private load(): void {
    this.api.members().subscribe((r) => {
      this.members.set(r.items);
      this.configured.set(r.syncConfigured);
    });
  }
}
