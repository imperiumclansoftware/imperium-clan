import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiCardHeader,
  UiSwitch,
  UiTextField,
} from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminClanPage } from '../../core/api/models';
import { AdminHeader } from '../../shared/admin-header';
import { RichEditor } from '../../shared/rich-editor';

@Component({
  selector: 'app-pages-admin',
  imports: [
    ReactiveFormsModule,
    AdminHeader,
    RichEditor,
    UiAlert,
    UiBadge,
    UiButton,
    UiCard,
    UiCardHeader,
    UiSwitch,
    UiTextField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Présentation du clan"
      description="Sections de la page « Le clan » : intertitres, mises en forme, listes, liens et images."
    />

    <div class="disposition">
      <section class="liste" aria-labelledby="liste-titre">
        <h2 id="liste-titre" class="titre-section">Sections</h2>
        @for (page of pages(); track page.id) {
          <ui-card>
            <div class="ligne-section">
              <div class="texte">
                <p class="nom">
                  {{ page.title }}
                  @if (!page.published) {
                    <ui-badge tone="neutral" appearance="outline">Masquée</ui-badge>
                  }
                </p>
                <p class="code secondaire">#{{ page.slug }} · ordre {{ page.position }}</p>
              </div>
              <div class="actions">
                <button
                  uiButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:pencil"
                  [attr.aria-label]="'Modifier la section ' + page.title"
                  (click)="edit(page)"
                ></button>
                <button
                  uiButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:trash-2"
                  [attr.aria-label]="'Supprimer la section ' + page.title"
                  (click)="remove(page)"
                ></button>
              </div>
            </div>
          </ui-card>
        } @empty {
          <p class="secondaire">Aucune section.</p>
        }
      </section>

      <ui-card class="edition">
        <div uiCardHeader>
          <h2 class="titre-formulaire">
            {{ editing() ? 'Modifier la section' : 'Nouvelle section' }}
          </h2>
        </div>
        <form class="formulaire" [formGroup]="form" (ngSubmit)="save()">
          <ui-text-field
            label="Titre"
            formControlName="title"
            [maxLength]="120"
            [required]="true"
          />
          <ui-text-field
            label="Identifiant"
            formControlName="slug"
            [maxLength]="60"
            [required]="true"
            hint="Minuscules, chiffres et tirets (ex. : nos-valeurs). Sert d’ancre dans la page."
            [errorMessages]="{
              pattern: 'Minuscules, chiffres et tirets uniquement (ex. : nos-valeurs).',
            }"
          />
          <app-rich-editor
            formControlName="content"
            label="Texte de la section"
            placeholder="Présente le clan…"
          />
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
            <button uiButton type="submit" icon="lucide:save" [disabled]="form.invalid">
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
        grid-template-columns: minmax(0, 360px) minmax(0, 1fr);
      }
    }
    .liste {
      display: grid;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .edition {
      min-width: 0;
    }
    .ligne-section {
      display: flex;
      align-items: center;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .texte {
      flex: 1;
      min-width: 0;
    }
    .nom {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-2);
      font-weight: 600;
    }
    .code {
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
export class PagesAdmin {
  private readonly api = inject(AdminApi);

  protected readonly pages = signal<AdminClanPage[]>([]);
  protected readonly editing = signal<AdminClanPage | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    title: ['', Validators.required],
    content: [''],
    position: [0],
    published: [true],
  });

  constructor() {
    this.load();
  }

  protected edit(page: AdminClanPage): void {
    this.editing.set(page);
    this.error.set(null);
    this.form.setValue({
      slug: page.slug,
      title: page.title,
      content: page.content,
      position: page.position,
      published: page.published,
    });
  }

  protected reset(): void {
    this.editing.set(null);
    this.error.set(null);
    this.form.reset({ slug: '', title: '', content: '', position: 0, published: true });
  }

  protected save(): void {
    const value = this.form.getRawValue();
    // Le champ numérique de l'UiKit peut rendre une chaîne : l'API attend un entier.
    const input = { ...value, position: Number(value.position) || 0 };
    const current = this.editing();
    (current ? this.api.updatePage(current.id, input) : this.api.createPage(input)).subscribe({
      next: () => {
        this.reset();
        this.load();
      },
      error: (e: unknown) => this.error.set(apiErrorMessage(e)),
    });
  }

  protected remove(page: AdminClanPage): void {
    if (confirm(`Supprimer la section « ${page.title} » ?`)) {
      this.api.deletePage(page.id).subscribe(() => this.load());
    }
  }

  private load(): void {
    this.api.pages().subscribe((pages) => this.pages.set(pages));
  }
}
