import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiBadge, UiButton, UiCell, UiTable, UiTableColumn, UiTone } from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { AdminHeader } from '../../shared/admin-header';
import { NewsSummary } from '../../core/api/models';
import { BranchPills } from '../../shared/branch-pills';

@Component({
  selector: 'app-news-admin',
  imports: [RouterLink, DatePipe, UiTable, UiCell, UiBadge, UiButton, AdminHeader, BranchPills],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      heading="Actualités"
      description="Brouillons, publications programmées et publiées."
    >
      <a uiButton icon="lucide:plus" routerLink="/admin/actualites/nouvelle">Nouvelle actualité</a>
    </app-admin-header>

    <ui-table
      [data]="news()"
      [columns]="columns"
      [searchable]="true"
      searchPlaceholder="Rechercher une actualité…"
      [filterable]="true"
      [paginated]="true"
      [pageSize]="25"
      [trackBy]="trackById"
      regionLabel="Actualités"
      emptyText="Aucune actualité."
      [sort]="{ key: 'date', direction: 'desc' }"
    >
      <ng-template uiCell="title" let-item>
        <a [routerLink]="['/admin/actualites', item.id]" class="titre">{{ item.title }}</a>
      </ng-template>
      <ng-template uiCell="status" let-item>
        <ui-badge [tone]="statusTone(item)" [dot]="true">{{ status(item) }}</ui-badge>
      </ng-template>
      <ng-template uiCell="date" let-item>
        @if (item.publishedAt) {
          <time [attr.datetime]="item.publishedAt">{{
            item.publishedAt | date: 'd MMM y, HH:mm'
          }}</time>
        } @else {
          <span class="secondaire">—</span>
        }
      </ng-template>
      <ng-template uiCell="branches" let-item>
        <app-branch-pills [branches]="item.branches" />
      </ng-template>
    </ui-table>
  `,
  styles: `
    .titre {
      font-weight: 600;
      color: var(--ui-imp-gold-light);
    }
  `,
})
export class NewsAdmin {
  protected readonly news = signal<NewsSummary[]>([]);

  constructor() {
    inject(AdminApi)
      .news()
      .subscribe((items) => this.news.set(items));
  }

  protected readonly columns: UiTableColumn<NewsSummary>[] = [
    { key: 'title', header: 'Titre', sortable: true, filter: { type: 'text' } },
    {
      key: 'status',
      header: 'Statut',
      sortable: true,
      value: (n) => this.status(n),
      filter: { type: 'select' },
    },
    { key: 'date', header: 'Publication', sortable: true, value: (n) => n.publishedAt ?? '' },
    {
      key: 'branches',
      header: 'Branches',
      value: (n) => n.branches.join(' '),
      filter: { type: 'text' },
    },
    { key: 'author', header: 'Auteur', sortable: true, filter: { type: 'select' } },
  ];
  protected readonly trackById = (n: NewsSummary): string => n.id;

  protected statusTone(item: NewsSummary): UiTone {
    const status = this.status(item);
    return status === 'Publiée' ? 'success' : status === 'Programmée' ? 'warning' : 'neutral';
  }

  protected status(item: NewsSummary): string {
    if (!item.publishedAt) {
      return 'Brouillon';
    }
    return new Date(item.publishedAt) > new Date() ? 'Programmée' : 'Publiée';
  }
}
