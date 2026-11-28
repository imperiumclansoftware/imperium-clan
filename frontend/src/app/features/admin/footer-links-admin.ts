import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiCardHeader,
  UiIcon,
  UiSelect,
  UiSelectOption,
  UiSwitch,
  UiTextField,
} from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminFooterLink, FooterIcon } from '../../core/api/models';
import { AdminHeader } from '../../shared/admin-header';

/** Adresse https (nom de domaine avec extension) ou page du site — même règle que le serveur. */
export const FOOTER_URL =
  /^(?:https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#][^\s<>"\\]*)?|\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?)$/i;

const ICONS: readonly UiSelectOption<FooterIcon | null>[] = [
  { value: null, label: 'Aucune' },
  { value: 'conclave', label: 'Logo Conclave', group: 'Applications du clan' },
  { value: 'avenger', label: 'Logo Avenger', group: 'Applications du clan' },
  { value: 'globe', label: 'Globe', group: 'Icônes' },
  { value: 'external-link', label: 'Lien externe', group: 'Icônes' },
  { value: 'message-circle', label: 'Discussion', group: 'Icônes' },
  { value: 'mail', label: 'E-mail', group: 'Icônes' },
  { value: 'book-open', label: 'Livre', group: 'Icônes' },
  { value: 'calendar', label: 'Calendrier', group: 'Icônes' },
  { value: 'users', label: 'Membres', group: 'Icônes' },
  { value: 'heart', label: 'Cœur', group: 'Icônes' },
  { value: 'shield', label: 'Bouclier', group: 'Icônes' },
];

/**
 * Liens du pied de page du site public (hors lien « Administration », toujours affiché). Adresse https
 * ou page du site (« /actualites »).
 */
@Component({
  selector: 'app-footer-links-admin',
  imports: [
    ReactiveFormsModule,
    AdminHeader,
    UiCard,
    UiCardHeader,
    UiButton,
    UiTextField,
    UiSelect,
    UiSwitch,
    UiAlert,
    UiBadge,
    UiIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Pied de page"
      description="Liens affichés en bas de chaque page du site, dans l’ordre choisi. Le lien « Administration » est toujours présent."
    />

    <div class="disposition">
      <section class="liste" aria-labelledby="liste-titre">
        <h2 id="liste-titre" class="titre-section">Liens</h2>
        @for (link of links(); track link.id) {
          <ui-card class="lien">
            <div class="ligne-lien">
              <span class="apercu" aria-hidden="true">
                @switch (link.icon) {
                  @case (null) {}
                  @case ('conclave') {
                    <img src="brand/apps/conclave.svg" alt="" width="24" height="24" />
                  }
                  @case ('avenger') {
                    <img src="brand/apps/avenger.svg" alt="" width="24" height="24" />
                  }
                  @default {
                    <ui-icon [name]="'lucide:' + link.icon" size="16px" />
                  }
                }
              </span>
              <div class="texte">
                <p class="nom">
                  {{ link.label }}
                  @if (!link.published) {
                    <ui-badge appearance="outline">Masqué</ui-badge>
                  }
                </p>
                <p class="code secondaire adresse">{{ link.url }}</p>
              </div>
              <span class="secondaire ordre" title="Ordre d’affichage">#{{ link.position }}</span>
              <div class="actions">
                <button
                  uiButton
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:pencil"
                  [attr.aria-label]="'Modifier le lien ' + link.label"
                  (click)="edit(link)"
                ></button>
                <button
                  uiButton
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:trash-2"
                  [attr.aria-label]="'Supprimer le lien ' + link.label"
                  (click)="remove(link)"
                ></button>
              </div>
            </div>
          </ui-card>
        } @empty {
          <p class="secondaire">Aucun lien : seul « Administration » est affiché.</p>
        }
      </section>

      <ui-card>
        <div uiCardHeader>
          <h2 class="titre-formulaire">{{ editing() ? 'Modifier le lien' : 'Nouveau lien' }}</h2>
        </div>
        <form class="formulaire" [formGroup]="form" (ngSubmit)="save()">
          <ui-text-field
            label="Libellé"
            formControlName="label"
            [maxLength]="60"
            [required]="true"
          />
          <ui-text-field
            label="Adresse"
            formControlName="url"
            [maxLength]="255"
            [required]="true"
            placeholder="https://… ou /actualites"
            hint="Adresse https d’un autre site, ou page du site commençant par « / »."
            [errorMessages]="{ pattern: 'Adresse https:// ou page du site commençant par « / ».' }"
          />
          <ui-select label="Icône" formControlName="icon" placeholder="Aucune" [options]="icons" />
          <ui-text-field
            label="Ordre d’affichage"
            type="number"
            formControlName="position"
            hint="Les plus petits nombres d’abord."
          />
          <ui-switch formControlName="published">Visible sur le site</ui-switch>
          @if (error()) {
            <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
          }
          <div class="boutons">
            <button
              uiButton
              type="submit"
              icon="lucide:save"
              [loading]="pending()"
              [disabled]="form.invalid"
            >
              Enregistrer
            </button>
            @if (editing()) {
              <button uiButton type="button" variant="secondary" (click)="reset()">Annuler</button>
            }
          </div>
        </form>
      </ui-card>
    </div>
  `,
  styles: `
    .disposition {
      display: grid;
      gap: var(--imp-e-5);
      align-items: start;
    }
    @media (min-width: 1100px) {
      .disposition {
        grid-template-columns: minmax(0, 1fr) 420px;
      }
    }
    .liste {
      display: grid;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .ligne-lien {
      display: flex;
      align-items: center;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .apercu {
      width: 32px;
      height: 32px;
      flex: none;
      display: grid;
      place-items: center;
      border-radius: 6px;
      border: 1px solid var(--imp-trait-fort);
    }
    .apercu img {
      border-radius: 6px;
    }
    .texte {
      flex: 1;
      min-width: 0;
    }
    .nom {
      display: flex;
      align-items: center;
      gap: var(--imp-e-2);
      font-weight: 600;
    }
    .adresse {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .actions {
      display: flex;
      flex: none;
    }
    .titre-formulaire {
      font-size: 1.25rem;
    }
    .formulaire {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
    .boutons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class FooterLinksAdmin {
  private readonly api = inject(AdminApi);

  protected readonly icons = ICONS;
  protected readonly links = signal<AdminFooterLink[]>([]);
  protected readonly editing = signal<AdminFooterLink | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly pending = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    label: ['', [Validators.required, Validators.maxLength(60)]],
    url: ['', [Validators.required, Validators.maxLength(255), Validators.pattern(FOOTER_URL)]],
    icon: [null as FooterIcon | null],
    position: [0, [Validators.min(0), Validators.max(1000)]],
    published: [true],
  });

  constructor() {
    this.load();
  }

  protected edit(link: AdminFooterLink): void {
    this.editing.set(link);
    this.error.set(null);
    this.form.setValue({
      label: link.label,
      url: link.url,
      icon: link.icon,
      position: link.position,
      published: link.published,
    });
  }

  protected reset(): void {
    this.editing.set(null);
    this.error.set(null);
    this.form.reset({ position: this.nextPosition() });
  }

  protected save(): void {
    const value = this.form.getRawValue();
    const input = { ...value, url: value.url.trim(), position: Number(value.position) || 0 };
    const current = this.editing();
    this.pending.set(true);
    const request = current
      ? this.api.updateFooterLink(current.id, input)
      : this.api.createFooterLink(input);
    request.subscribe({
      next: () => {
        this.pending.set(false);
        this.load(true);
      },
      error: (e: unknown) => {
        this.pending.set(false);
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  protected remove(link: AdminFooterLink): void {
    if (confirm(`Supprimer le lien « ${link.label} » du pied de page ?`)) {
      this.api.deleteFooterLink(link.id).subscribe(() => this.load(this.editing()?.id === link.id));
    }
  }

  private load(resetForm = false): void {
    this.api.footerLinks().subscribe((links) => {
      this.links.set(links);
      if (resetForm || !this.editing()) {
        this.reset();
      }
    });
  }

  private nextPosition(): number {
    return this.links().reduce((max, l) => Math.max(max, l.position), 0) + 10;
  }
}
