import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { UiAlert, UiArabesqueFrame, UiButton, UiTextField } from 'ic-angular-uikit';
import { SetupApi } from '../../core/api/setup-api';
import { safeReturnUrl } from '../../core/auth.guard';
import { AuthService } from '../../core/auth.service';
import { backgroundUrl } from '../../core/backgrounds';
import { Sceau } from '../../shared/sceau';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgTemplateOutlet,
    UiArabesqueFrame,
    UiAlert,
    UiButton,
    UiTextField,
    Sceau,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="connexion">
      <img class="fond" [src]="fondClan" alt="" aria-hidden="true" />
      <ui-arabesque-frame variant="imperial" class="boite">
        <div class="contenu">
          <header class="tete">
            <app-sceau [size]="88" [decorative]="true" />
            <p class="libelle">Espace membre</p>
            <h1 class="gothique">Imperium</h1>
          </header>
          @if (erreur(); as message) {
            <ui-alert tone="danger" [autoHide]="false">{{ message }}</ui-alert>
          }
          @if (auth.conclaveEnabled()) {
            <a uiButton size="lg" [block]="true" icon="lucide:log-in" [href]="conclaveHref()"
              >Se connecter avec Conclave</a
            >
            <p class="aide secondaire">
              Ton compte Conclave suffit : membres du clan, accès à l’espace membre ; branche
              Communication, publication des actualités.
            </p>
            <details class="secours">
              <summary>Compte local du portail (secours)</summary>
              <ng-container [ngTemplateOutlet]="local" />
            </details>
          } @else {
            <ng-container [ngTemplateOutlet]="local" />
          }
          <a
            uiButton
            variant="ghost"
            size="sm"
            icon="lucide:arrow-left"
            routerLink="/"
            class="retour"
            >Retour au site</a
          >
        </div>
      </ui-arabesque-frame>
    </main>

    <ng-template #local>
      <form [formGroup]="form" (ngSubmit)="submit()" class="pile formulaire">
        <ui-text-field
          label="E-mail"
          type="email"
          formControlName="email"
          autocomplete="username"
          [required]="true"
        />
        <ui-text-field
          label="Mot de passe"
          type="password"
          formControlName="password"
          autocomplete="current-password"
          [required]="true"
        />
        @if (error()) {
          <!-- Message générique : ne révèle pas si le compte existe -->
          <ui-alert tone="danger" [autoHide]="false">Identifiants invalides.</ui-alert>
        }
        <button
          uiButton
          type="submit"
          variant="secondary"
          [loading]="pending()"
          [disabled]="form.invalid"
        >
          Se connecter
        </button>
      </form>
    </ng-template>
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
    .connexion {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: var(--imp-e-4);
    }
    .boite {
      width: min(460px, 100%);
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
    .tete h1 {
      font-size: var(--imp-taille-titre-s);
      line-height: 1;
    }
    .aide {
      font-size: var(--imp-taille-s);
      text-align: center;
    }
    .formulaire {
      gap: var(--imp-e-4);
    }
    .formulaire button {
      justify-self: start;
    }
    .secours summary {
      cursor: pointer;
      min-height: 44px;
      display: flex;
      align-items: center;
      color: var(--imp-gris-sombre);
    }
    .secours[open] summary {
      margin-bottom: var(--imp-e-3);
    }
    .retour {
      justify-self: center;
    }
  `,
})
export class Login implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly setup = inject(SetupApi);

  /** ?retour=/ressources : page demandée avant la connexion (chemin interne uniquement). */
  readonly retour = input<string>();
  /** ?erreur=… : échec de la connexion avec Conclave, renvoyé par le serveur */
  readonly erreur = input<string>();

  /** Lien relatif (base href) vers le départ de la connexion Conclave, avec la page à rouvrir après. */
  protected readonly conclaveHref = computed(() => {
    const retour = safeReturnUrl(this.retour());
    return 'api/auth/conclave' + (retour ? '?retour=' + encodeURIComponent(retour) : '');
  });

  protected readonly fondClan = backgroundUrl('clan');
  protected readonly error = signal(false);
  protected readonly pending = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  ngOnInit(): void {
    // Instance neuve (aucun compte) : on part créer le premier administrateur.
    this.setup.required().subscribe((required) => {
      if (required) {
        void this.router.navigateByUrl('/installation', { replaceUrl: true });
      }
    });
  }

  protected submit(): void {
    const { email, password } = this.form.getRawValue();
    this.pending.set(true);
    this.auth.login(email, password).subscribe({
      next: () => {
        const target =
          safeReturnUrl(this.retour()) ?? (this.auth.isEditor() ? '/admin' : '/ressources');
        void this.router.navigateByUrl(target);
      },
      error: () => {
        this.error.set(true);
        this.pending.set(false);
        this.form.controls.password.reset();
      },
    });
  }
}
