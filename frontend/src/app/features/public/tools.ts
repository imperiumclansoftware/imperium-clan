import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PublicApi } from '../../core/api/public-api';
import { BRANCHES } from '../../core/branches';
import { PageHeader } from '../../shared/page-header';
import { SectionTitle } from '../../shared/section-title';
import { remote } from '../../shared/remote';
import { Status } from '../../shared/status';
import { ToolCard } from '../../shared/tool-card';

@Component({
  selector: 'app-tools',
  imports: [PageHeader, SectionTitle, Status, ToolCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <app-page-header
        eyebrow="Outils du clan"
        heading="Nos quartiers, branche par branche"
        lead="Un outil peut servir plusieurs branches : il apparaît alors dans chacune."
      />

      @let t = tools();
      <app-status [state]="t.state" [empty]="t.state === 'ok' && t.value.length === 0" />
      @for (group of groups(); track group.branch.code) {
        <section class="section" [attr.aria-labelledby]="'branche-' + group.branch.code">
          <app-section-title
            [id]="'branche-' + group.branch.code"
            [eyebrow]="'Branche ' + group.branch.code"
            [heading]="group.branch.name"
          />
          @if (group.tools.length) {
            <div class="grille-l">
              @for (tool of group.tools; track tool.id) {
                <app-tool-card [tool]="tool" />
              }
            </div>
          } @else {
            <p class="secondaire">Pas encore d’outil dédié à cette branche.</p>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .section {
      padding-block: var(--imp-e-6);
      border-top: 1px solid var(--imp-trait);
    }
  `,
})
export class Tools {
  protected readonly tools = remote(inject(PublicApi).tools());

  protected readonly groups = computed(() => {
    const t = this.tools();
    if (t.state !== 'ok' || t.value.length === 0) {
      return [];
    }
    return BRANCHES.map((branch) => ({
      branch,
      tools: t.value.filter((tool) => tool.branches.includes(branch.code)),
    }));
  });
}
