import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PublicApi } from '../../core/api/public-api';
import { BRANCHES, BRANCH_CODES, BranchCode } from '../../core/branches';
import { UiBranchBadge, UiCard, UiCheckbox, UiTextField } from 'ic-angular-uikit';
import { BranchPills } from '../../shared/branch-pills';
import { PageHeader } from '../../shared/page-header';
import { RankBadge } from '../../shared/rank-badge';
import { remote } from '../../shared/remote';
import { Sceau } from '../../shared/sceau';
import { Status } from '../../shared/status';

@Component({
  selector: 'app-members',
  imports: [
    UiCard,
    UiTextField,
    UiCheckbox,
    UiBranchBadge,
    PageHeader,
    RankBadge,
    Sceau,
    BranchPills,
    Status,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <app-page-header
        eyebrow="Membres du clan"
        heading="Ceux qui portent le sceau"
        lead="Chaque sceau allume les arcs des branches de son membre."
      />

      <ui-card appearance="outlined" class="filtres">
        <form role="search" class="filtres-contenu" (submit)="$event.preventDefault()">
          <ui-text-field
            class="recherche"
            label="Rechercher un membre"
            type="search"
            prefixIcon="lucide:search"
            [clearable]="true"
            autocomplete="off"
            [value]="query()"
            (valueChange)="query.set($event)"
          />
          <fieldset>
            <legend>Filtrer par branche</legend>
            <div class="cases">
              @for (b of branchInfos; track b.code) {
                <ui-checkbox [checked]="selected().includes(b.code)" (changed)="toggle(b.code)">
                  <ui-branch-badge [branch]="b.uikit" display="full" />
                </ui-checkbox>
              }
            </div>
          </fieldset>
        </form>
      </ui-card>

      @let m = members();
      <app-status
        [state]="m.state"
        [empty]="m.state === 'ok' && m.value.length === 0"
        emptyText="Aucun membre n’est encore affiché sur le portail."
      />
      @if (m.state === 'ok' && m.value.length) {
        <p class="secondaire compte" role="status">
          {{ filtered().length }} membre{{ filtered().length > 1 ? 's' : '' }}
        </p>
        <ul class="grille liste" role="list">
          @for (member of filtered(); track member.id) {
            <li>
              <ui-card class="membre">
                <div class="identite">
                  <app-sceau
                    [branches]="member.branches"
                    [size]="88"
                    [avatar]="member.avatarUrl"
                    [decorative]="true"
                  />
                  <div class="pile nom">
                    <h2>{{ member.pseudo }}</h2>
                    <app-rank-badge [rank]="member.rank" />
                    @if (member.title) {
                      <p class="libelle">{{ member.title }}</p>
                    }
                  </div>
                </div>
                <app-branch-pills [branches]="member.branches" />
                @if (member.bio) {
                  <p class="secondaire bio">{{ member.bio }}</p>
                }
              </ui-card>
            </li>
          } @empty {
            <li class="secondaire">Aucun membre ne correspond à ces filtres.</li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .filtres {
      display: block;
      margin-bottom: var(--imp-e-5);
    }
    .filtres-contenu {
      display: grid;
      gap: var(--imp-e-4);
    }
    .recherche {
      max-width: 420px;
    }
    fieldset {
      border: 0;
      margin: 0;
      padding: 0;
      min-width: 0;
    }
    legend {
      font-weight: 600;
      font-size: var(--imp-taille-s);
      padding: 0;
      margin-bottom: var(--imp-e-2);
    }
    .cases {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2) var(--imp-e-5);
    }
    .compte {
      margin-bottom: var(--imp-e-3);
    }
    .liste {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .membre {
      height: 100%;
    }
    .membre > * + * {
      margin-top: var(--imp-e-3);
    }
    .identite {
      display: flex;
      align-items: center;
      gap: var(--imp-e-4);
    }
    .nom {
      gap: var(--imp-e-1);
      min-width: 0;
    }
    .nom h2 {
      overflow-wrap: anywhere;
    }
    h2 {
      font-size: var(--imp-taille-l);
      text-transform: none;
      letter-spacing: 0.02em;
    }
    .bio {
      font-size: var(--imp-taille-s);
    }
  `,
})
export class Members {
  private readonly router = inject(Router);

  /** Filtre partagé dans l'URL : ?branches=ICG,ICS (plusieurs branches possibles). */
  readonly branches = input<string | undefined>();

  protected readonly branchInfos = BRANCHES;
  protected readonly members = remote(inject(PublicApi).members());
  protected readonly query = signal('');

  protected readonly selected = computed<BranchCode[]>(() => {
    const raw = (this.branches() ?? '').split(',');
    return BRANCH_CODES.filter((c) => raw.includes(c));
  });

  protected readonly filtered = computed(() => {
    const m = this.members();
    if (m.state !== 'ok') {
      return [];
    }
    const selected = this.selected();
    const q = this.query().trim().toLocaleLowerCase('fr');
    return m.value.filter(
      (member) =>
        (selected.length === 0 || member.branches.some((b) => selected.includes(b))) &&
        (q === '' || member.pseudo.toLocaleLowerCase('fr').includes(q)),
    );
  });

  protected toggle(code: BranchCode): void {
    const set = new Set(this.selected());
    if (set.has(code)) {
      set.delete(code);
    } else {
      set.add(code);
    }
    const value = BRANCH_CODES.filter((c) => set.has(c)).join(',');
    void this.router.navigate([], { queryParams: { branches: value || null }, replaceUrl: true });
  }
}
