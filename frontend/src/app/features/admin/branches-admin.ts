import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UiAlert, UiButton, UiCard, UiCardHeader, UiTextField } from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { BranchProfile, RichHtml } from '../../core/api/models';
import { PublicApi } from '../../core/api/public-api';
import { BranchTheme } from '../../core/branch-theme';
import { BranchCode, branchInfo } from '../../core/branches';
import { RichEditor } from '../../shared/rich-editor';
import { AdminHeader } from '../../shared/admin-header';
import { Sceau } from '../../shared/sceau';

@Component({
  selector: 'app-branches-admin',
  imports: [
    FormsModule,
    RouterLink,
    AdminHeader,
    RichEditor,
    Sceau,
    UiAlert,
    UiButton,
    UiCard,
    UiCardHeader,
    UiTextField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Branches"
      description="Présentation affichée dans la zone de chaque branche : accroche courte, puis texte mis en forme (intertitres, listes, liens, images)."
    />

    <div class="liste">
      @for (p of profiles(); track p.code) {
        <ui-card class="branche" [style.--couleur]="color(p.code)" (focusin)="theme.set(p.code)">
          <div uiCardHeader class="entete-branche">
            <app-sceau [branches]="[p.code]" [size]="48" [decorative]="true" />
            <div class="nom">
              <p class="sigle">{{ p.code }}</p>
              <h2>{{ p.name }}</h2>
            </div>
            <a
              uiButton
              variant="ghost"
              size="sm"
              iconEnd="lucide:external-link"
              [routerLink]="['/branches', p.code.toLowerCase()]"
              >Voir la zone</a
            >
          </div>
          <form #f="ngForm" class="formulaire" (ngSubmit)="save(p, f.value.intro)">
            <ui-text-field
              label="Accroche"
              name="intro"
              [ngModel]="p.intro"
              [maxLength]="300"
              required
            />
            <app-rich-editor
              [ngModel]="p.content"
              (ngModelChange)="drafts.set(p.code, $event)"
              [ngModelOptions]="{ standalone: true }"
              [label]="'Présentation de la branche ' + p.name"
              placeholder="Ce que fait la branche, comment la rejoindre…"
            />
            @if (error()?.code === p.code) {
              <ui-alert tone="danger" [autoHide]="false">{{ error()?.message }}</ui-alert>
            }
            @if (saved() === p.code) {
              <ui-alert tone="success">Enregistré.</ui-alert>
            }
            <div>
              <button uiButton type="submit" size="sm" icon="lucide:save" [disabled]="f.invalid">
                Enregistrer
              </button>
            </div>
          </form>
        </ui-card>
      }
    </div>
  `,
  styles: `
    .liste {
      display: grid;
      gap: var(--imp-e-4);
    }
    .branche {
      min-width: 0;
      border-left: 3px solid var(--imp-trait);
      transition: border-color 0.3s;
    }
    .branche:focus-within {
      border-left-color: var(--couleur);
    }
    .entete-branche {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-3);
    }
    .nom {
      flex: 1;
      min-width: 0;
    }
    .sigle {
      color: var(--couleur);
      font-size: var(--imp-taille-xs);
      font-weight: 700;
      letter-spacing: 0.16em;
    }
    h2 {
      font-size: var(--imp-taille-l);
    }
    .formulaire {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
  `,
})
export class BranchesAdmin implements OnDestroy {
  private readonly admin = inject(AdminApi);
  /** L'interface prend la couleur de la branche en cours d'édition. */
  protected readonly theme = inject(BranchTheme);

  protected readonly profiles = signal<BranchProfile[]>([]);
  protected readonly saved = signal<BranchCode | null>(null);
  protected readonly error = signal<{ code: BranchCode; message: string } | null>(null);
  /** Présentation modifiée dans l'éditeur, par branche, en attendant l'enregistrement */
  protected readonly drafts = new Map<BranchCode, RichHtml>();

  constructor() {
    inject(PublicApi)
      .branches()
      .subscribe((items) => this.profiles.set(items));
  }

  ngOnDestroy(): void {
    this.theme.set(null);
  }

  protected color(code: BranchCode): string {
    return branchInfo(code).color;
  }

  protected save(p: BranchProfile, intro: string): void {
    this.error.set(null);
    const content = this.drafts.get(p.code) ?? p.content;
    this.admin.updateBranch(p.code, { intro, content }).subscribe({
      next: (updated) => {
        this.drafts.delete(updated.code);
        this.profiles.update((list) => list.map((x) => (x.code === updated.code ? updated : x)));
        this.saved.set(updated.code);
      },
      error: (e: unknown) => this.error.set({ code: p.code, message: apiErrorMessage(e) }),
    });
  }
}
