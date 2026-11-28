import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { UiAlert, UiArabesqueFrame, UiButton, UiLoader, UiTextField } from 'ic-angular-uikit';
import { apiErrorMessage } from '../../core/api/errors';
import { SetupApi } from '../../core/api/setup-api';
import { AuthService } from '../../core/auth.service';
import { backgroundUrl } from '../../core/backgrounds';
import { Sceau } from '../../shared/sceau';

export function samePassword(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value as string | undefined;
  const confirm = group.get('confirm')?.value as string | undefined;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
}

/**
 * Installation d'une instance neuve : création du premier administrateur. Le serveur n'accepte la
 * création que tant qu'aucun compte n'existe et sur présentation du jeton affiché dans ses logs.
 */
@Component({
  selector: 'app-installation',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiArabesqueFrame,
    UiTextField,
    UiAlert,
    UiButton,
    UiLoader,
    Sceau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="installation">
      <img class="fond" [src]="fondClan" alt="" aria-hidden="true" />
      <ui-arabesque-frame variant="imperial" class="boite">
        <div class="contenu">
          <header class="tete">
            <app-sceau [size]="88" [decorative]="true" />
            <p class="libelle">Installation</p>
            <h1>Bienvenue dans l’<span class="gothique">Imperium</span></h1>
          </header>

          @switch (required()) {
            @case (undefined) {
              <ui-loader label="Vérification de l’installation…" />
            }
            @case (false) {
              <p>Ce site est déjà installé. Connecte-toi avec ton compte.</p>
              <a uiButton routerLink="/connexion" icon="lucide:log-in">Se connecter</a>
            }
            @default {
              <p class="secondaire">
                Crée le premier compte administrateur. Il pourra ensuite gérer le contenu du site et
                désigner les autres administrateurs.
              </p>
              <form [formGroup]="form" (ngSubmit)="submit()" class="pile formulaire">
                <ui-text-field
                  label="Jeton d’installation"
                  type="password"
                  formControlName="token"
                  autocomplete="off"
                  prefixIcon="lucide:key-round"
                  [required]="true"
                  hint="Affiché dans les logs du conteneur au démarrage : docker logs <conteneur> (ou la valeur de SETUP_TOKEN)."
                />
                <ui-text-field
                  label="Nom affiché"
                  formControlName="displayName"
                  [maxLength]="80"
                  autocomplete="nickname"
                  [required]="true"
                />
                <ui-text-field
                  label="E-mail"
                  type="email"
                  formControlName="email"
                  [maxLength]="180"
                  autocomplete="username"
                  [required]="true"
                />
                <ui-text-field
                  label="Mot de passe"
                  type="password"
                  formControlName="password"
                  autocomplete="new-password"
                  [required]="true"
                  hint="12 caractères minimum. Une phrase de passe est idéale."
                  [errorMessages]="{ minlength: '12 caractères minimum.' }"
                />
                <ui-text-field
                  label="Confirmation du mot de passe"
                  type="password"
                  formControlName="confirm"
                  autocomplete="new-password"
                  [required]="true"
                  [error]="
                    form.hasError('mismatch') && form.controls.confirm.dirty
                      ? 'Les deux mots de passe sont différents.'
                      : null
                  "
                />
                @if (error()) {
                  <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
                }
                <button
                  uiButton
                  type="submit"
                  icon="lucide:shield-check"
                  [loading]="pending()"
                  [disabled]="form.invalid"
                >
                  Créer l’administrateur
                </button>
              </form>
            }
          }
        </div>
      </ui-arabesque-frame>
    </main>
  `,
  styles: `
    .fond {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: -1;
      filter: brightness(0.5);
    }
    .installation {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: var(--imp-e-4);
    }
    .boite {
      width: min(520px, 100%);
    }
    .contenu {
      display: grid;
      gap: var(--imp-e-4);
    }
    .tete {
      display: grid;
      justify-items: center;
      gap: var(--imp-e-2);
      text-align: center;
    }
    .formulaire {
      gap: var(--imp-e-4);
    }
    .formulaire button {
      justify-self: start;
    }
  `,
})
export class Installation {
  private readonly setup = inject(SetupApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly fondClan = backgroundUrl('clan');
  protected readonly required = toSignal(this.setup.required());
  protected readonly error = signal<string | null>(null);
  protected readonly pending = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      token: ['', [Validators.required, Validators.maxLength(200)]],
      displayName: ['', [Validators.required, Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(180)]],
      password: ['', [Validators.required, Validators.minLength(12)]],
      confirm: ['', Validators.required],
    },
    { validators: samePassword },
  );

  protected submit(): void {
    const { token, displayName, email, password } = this.form.getRawValue();
    this.pending.set(true);
    this.error.set(null);
    this.setup
      .install({ token: token.trim(), displayName, email, password })
      .pipe(switchMap(() => this.auth.refresh()))
      .subscribe({
        next: () => void this.router.navigateByUrl('/admin', { replaceUrl: true }),
        error: (e: unknown) => {
          this.pending.set(false);
          this.error.set(apiErrorMessage(e));
        },
      });
  }
}
