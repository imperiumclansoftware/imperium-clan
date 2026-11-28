import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { UiBadge, UiButton, UiCell, UiTable, UiTableColumn, UiTone } from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { JoinRequest, JoinRequestStatus } from '../../core/api/models';
import { AdminHeader } from '../../shared/admin-header';
import { BranchPills } from '../../shared/branch-pills';

const STATUS_LABELS: Record<JoinRequestStatus, string> = {
  new: 'À traiter',
  accepted: 'Acceptée',
  rejected: 'Refusée',
};

const STATUS_TONES: Record<JoinRequestStatus, UiTone> = {
  new: 'warning',
  accepted: 'success',
  rejected: 'neutral',
};

@Component({
  selector: 'app-join-requests-admin',
  imports: [DatePipe, AdminHeader, UiTable, UiCell, UiBadge, UiButton, BranchPills],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      heading="Candidatures"
      description="Données personnelles : à ne pas partager hors du clan. Supprimées automatiquement après 6 mois."
    />

    <ui-table
      [data]="requests()"
      [columns]="columns"
      [searchable]="true"
      searchPlaceholder="Rechercher une candidature…"
      [filterable]="true"
      [paginated]="true"
      [pageSize]="25"
      [trackBy]="trackById"
      regionLabel="Candidatures"
      emptyText="Aucune candidature."
      [sort]="{ key: 'createdAt', direction: 'desc' }"
    >
      <ng-template uiCell="pseudo" let-item>
        <span class="pseudo">{{ item.pseudo }}</span>
        <a class="contact" [href]="'mailto:' + item.email">{{ item.email }}</a>
        @if (item.discord) {
          <span class="secondaire contact"
            >Discord : <span class="code">{{ item.discord }}</span></span
          >
        }
      </ng-template>
      <ng-template uiCell="status" let-item>
        <ui-badge [tone]="tone(item.status)" [dot]="true">{{ label(item.status) }}</ui-badge>
      </ng-template>
      <ng-template uiCell="createdAt" let-item>
        <time [attr.datetime]="item.createdAt">{{ item.createdAt | date: 'd MMM y, HH:mm' }}</time>
      </ng-template>
      <ng-template uiCell="branches" let-item>
        <app-branch-pills [branches]="item.branches" format="moyen" />
      </ng-template>
      <ng-template uiCell="message" let-item>
        <p class="message">{{ item.message }}</p>
      </ng-template>
      <ng-template uiCell="actions" let-item>
        <div class="actions">
          @if (item.status !== 'accepted') {
            <button
              uiButton
              type="button"
              variant="success"
              size="sm"
              icon="lucide:circle-check"
              (click)="decide(item, 'accepted')"
            >
              Accepter
            </button>
          }
          @if (item.status !== 'rejected') {
            <button
              uiButton
              type="button"
              variant="secondary"
              size="sm"
              icon="lucide:ban"
              (click)="decide(item, 'rejected')"
            >
              Refuser
            </button>
          }
          @if (item.status !== 'new') {
            <button
              uiButton
              type="button"
              variant="secondary"
              size="sm"
              icon="lucide:rotate-ccw"
              (click)="decide(item, 'new')"
            >
              Remettre à traiter
            </button>
          }
          <button
            uiButton
            type="button"
            variant="ghost"
            size="sm"
            [iconOnly]="true"
            icon="lucide:trash-2"
            [attr.aria-label]="'Supprimer la candidature de ' + item.pseudo"
            (click)="remove(item)"
          ></button>
        </div>
      </ng-template>
    </ui-table>
  `,
  styles: `
    .pseudo {
      display: block;
      font-weight: 600;
    }
    .contact {
      display: block;
      font-size: var(--imp-taille-s);
      overflow-wrap: anywhere;
    }
    .message {
      white-space: pre-line;
      min-width: 16rem;
      max-width: 48ch;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class JoinRequestsAdmin {
  private readonly api = inject(AdminApi);
  protected readonly requests = signal<JoinRequest[]>([]);

  protected readonly columns: UiTableColumn<JoinRequest>[] = [
    {
      key: 'pseudo',
      header: 'Candidat',
      sortable: true,
      value: (r) => [r.pseudo, r.email, r.discord ?? ''].join(' ').trim(),
      filter: { type: 'text' },
    },
    {
      key: 'status',
      header: 'Statut',
      sortable: true,
      value: (r) => this.label(r.status),
      filter: { type: 'select' },
    },
    { key: 'createdAt', header: 'Reçue le', sortable: true },
    {
      key: 'branches',
      header: 'Branches',
      value: (r) => r.branches.join(' '),
      filter: { type: 'text' },
    },
    { key: 'message', header: 'Message' },
    { key: 'actions', header: 'Actions', searchable: false, exportable: false, hideable: false },
  ];
  protected readonly trackById = (r: JoinRequest): string => r.id;

  constructor() {
    this.load();
  }

  protected label(status: JoinRequestStatus): string {
    return STATUS_LABELS[status];
  }

  protected tone(status: JoinRequestStatus): UiTone {
    return STATUS_TONES[status];
  }

  protected decide(r: JoinRequest, status: JoinRequestStatus): void {
    this.api.decide(r.id, status).subscribe(() => this.load());
  }

  protected remove(r: JoinRequest): void {
    if (confirm(`Supprimer la candidature de ${r.pseudo} ?`)) {
      this.api.deleteJoinRequest(r.id).subscribe(() => this.load());
    }
  }

  private load(): void {
    this.api.joinRequests().subscribe((items) => this.requests.set(items));
  }
}
