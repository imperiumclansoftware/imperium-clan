import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { UiBranchBadge } from 'ic-angular-uikit';
import { BRANCHES, BranchCode } from '../core/branches';

/** Badges des branches (ui-branch-badge de l'UiKit), dans l'ordre officiel ICG, ICF, ICC, ICS. */
@Component({
  selector: 'app-branch-pills',
  imports: [UiBranchBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul role="list" aria-label="Branches">
      @for (b of list(); track b.code) {
        <li>
          <ui-branch-badge [branch]="b.uikit" [display]="format() === 'moyen' ? 'full' : 'short'" />
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class BranchPills {
  readonly branches = input.required<readonly BranchCode[]>();
  readonly format = input<'etroit' | 'moyen'>('etroit');
  protected readonly list = computed(() =>
    BRANCHES.filter((b) => this.branches().includes(b.code)),
  );
}
