import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { UiBadge, UiBadgeAppearance, UiTone } from 'ic-angular-uikit';
import { ClanRank, rankLabel } from '../core/ranks';

/** Grade du règlement (Empereur, Officier, Parrain, Membre) : l'Empereur ressort, les autres de plus en plus discrets. */
@Component({
  selector: 'app-rank-badge',
  imports: [UiBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-badge
    [tone]="style().tone"
    [appearance]="style().appearance"
    [icon]="style().icon"
    >{{ label() }}</ui-badge
  >`,
})
export class RankBadge {
  readonly rank = input.required<ClanRank>();

  protected readonly label = computed(() => rankLabel(this.rank()));
  protected readonly style = computed<{
    tone: UiTone;
    appearance: UiBadgeAppearance;
    icon?: string;
  }>(() => {
    switch (this.rank()) {
      case 'empereur':
        return { tone: 'primary', appearance: 'solid', icon: 'lucide:crown' };
      case 'officier':
        return { tone: 'primary', appearance: 'soft', icon: 'lucide:shield' };
      case 'parrain':
        return { tone: 'neutral', appearance: 'soft', icon: 'lucide:star' };
      default:
        return { tone: 'neutral', appearance: 'outline' };
    }
  });
}
