import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/api/errors';
import { PublicApi } from '../../core/api/public-api';
import { BRANCH_CODES, BranchCode } from '../../core/branches';
import {
  UiAlert,
  UiArabesqueFrame,
  UiButton,
  UiCard,
  UiCheckbox,
  UiTextField,
  UiTextarea,
} from 'ic-angular-uikit';
import { BranchPicker } from '../../shared/branch-picker';
import { PageHeader } from '../../shared/page-header';
import { Sceau } from '../../shared/sceau';

@Component({
  selector: 'app-join',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiCard,
    UiTextField,
    UiTextarea,
    UiCheckbox,
    UiAlert,
    UiButton,
    UiArabesqueFrame,
    PageHeader,
    BranchPicker,
    Sceau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur etroit">
      <app-page-header
        eyebrow="Rejoindre le clan"
        heading="Rejoins l’Imperium"
        lead="Présente-toi en quelques lignes : un membre du clan te répondra par e-mail. Tu peux choisir plusieurs branches."
      />

      @if (sent()) {
        <ui-arabesque-frame variant="imperial" heading="Merci !" class="merci">
          <div class="merci-contenu" role="status">
            <app-sceau [branches]="chosen()" [size]="96" [decorative]="true" />
            <p>Ta candidature est bien arrivée. On revient vers toi très vite.</p>
            <a uiButton variant="outline" icon="lucide:home" routerLink="/">Retour à l’accueil</a>
          </div>
        </ui-arabesque-frame>
      } @else {
        <ui-card class="formulaire">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="champs">
            <ui-text-field
              label="Pseudo"
              formControlName="pseudo"
              autocomplete="nickname"
              [maxLength]="40"
              [required]="true"
              [errorMessages]="{ minlength: 'Au moins 2 caractères.' }"
            />
            <ui-text-field
              label="Adresse e-mail"
              type="email"
              formControlName="email"
              autocomplete="email"
              [maxLength]="180"
              [required]="true"
              hint="Uniquement pour te répondre. Jamais affichée publiquement."
            />
            <ui-text-field
              label="Pseudo Discord (facultatif)"
              formControlName="discord"
              [maxLength]="40"
              autocomplete="off"
            />
            <app-branch-picker formControlName="branches" legend="Branches qui t’intéressent" />
            <ui-textarea
              label="Présente-toi"
              formControlName="message"
              [rows]="6"
              [autoResize]="true"
              [maxLength]="3000"
              [required]="true"
              hint="Tes jeux, tes passions, ce que tu aimerais faire au sein du clan (20 caractères minimum)."
              [errorMessages]="{ minlength: 'Encore un peu : 20 caractères minimum.' }"
            />

            <!-- Pot de miel anti-robot : invisible pour les humains, ignoré des lecteurs d'écran -->
            <div class="pot" aria-hidden="true">
              <label for="website">Site web</label>
              <input
                id="website"
                type="text"
                formControlName="website"
                tabindex="-1"
                autocomplete="off"
              />
            </div>

            <ui-checkbox formControlName="consent" [required]="true">
              J’accepte que ces informations soient utilisées pour traiter ma candidature. Elles
              sont supprimées au bout de 6 mois.
            </ui-checkbox>

            @if (error()) {
              <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
            }
            <button uiButton type="submit" size="lg" icon="lucide:send" [loading]="pending()">
              Envoyer ma candidature
            </button>
          </form>
        </ui-card>
      }
    </div>
  `,
  styles: `
    .etroit {
      max-width: 760px;
    }
    .formulaire {
      display: block;
    }
    .champs {
      display: grid;
      gap: var(--imp-e-5);
    }
    .champs > button {
      justify-self: start;
    }
    .pot {
      position: absolute;
      left: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .merci-contenu {
      display: grid;
      justify-items: center;
      gap: var(--imp-e-4);
      text-align: center;
    }
  `,
})
export class Join implements OnInit {
  /** ?branches=ICG,ICS : branches précochées (lien « Rejoindre la branche »). */
  readonly branches = input<string>();

  private readonly api = inject(PublicApi);

  protected readonly sent = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly chosen = signal<BranchCode[]>([]);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    pseudo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(40)]],
    email: ['', [Validators.required, Validators.email]],
    discord: [''],
    branches: [[] as BranchCode[]],
    message: ['', [Validators.required, Validators.minLength(20)]],
    consent: [false, Validators.requiredTrue],
    website: [''],
  });

  ngOnInit(): void {
    const wanted = (this.branches() ?? '').split(',');
    const preset = BRANCH_CODES.filter((c) => wanted.includes(c));
    if (preset.length) {
      this.form.controls.branches.setValue(preset);
    }
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid || value.branches.length === 0) {
      this.error.set(
        value.branches.length === 0
          ? 'Choisis au moins une branche.'
          : 'Vérifie les champs : pseudo, e-mail valide, présentation d’au moins 20 caractères et consentement.',
      );
      return;
    }
    this.pending.set(true);
    this.error.set(null);
    this.api.join({ ...value, discord: value.discord.trim() || null }).subscribe({
      next: () => {
        this.chosen.set(value.branches);
        this.sent.set(true);
      },
      error: (e: unknown) => {
        this.error.set(apiErrorMessage(e));
        this.pending.set(false);
      },
    });
  }
}
