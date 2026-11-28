import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiCardHeader,
  UiSwitch,
  UiTextarea,
  UiTextField,
} from 'ic-angular-uikit';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminTool } from '../../core/api/models';
import { BranchCode } from '../../core/branches';
import { AdminHeader } from '../../shared/admin-header';
import { BranchPicker } from '../../shared/branch-picker';
import { BranchPills } from '../../shared/branch-pills';

@Component({
  selector: 'app-tools-admin',
  imports: [
    ReactiveFormsModule,
    AdminHeader,
    BranchPicker,
    BranchPills,
    UiCard,
    UiCardHeader,
    UiButton,
    UiTextField,
    UiTextarea,
    UiSwitch,
    UiAlert,
    UiBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Outils du clan"
      description="Applications et sites utiles aux membres, affichés par branche dans l’ordre choisi."
    />

    <div class="disposition">
      <section class="liste" aria-labelledby="liste-titre">
        <h2 id="liste-titre" class="titre-section">Outils</h2>
        @for (tool of tools(); track tool.id) {
          <ui-card>
            <div class="ligne-outil">
              <div class="texte">
                <h3 class="nom">
                  {{ tool.name }}
                  @if (!tool.published) {
                    <ui-badge appearance="outline" tone="neutral">Masqué</ui-badge>
                  }
                </h3>
                <p class="code secondaire adresse">{{ tool.url }}</p>
                <app-branch-pills [branches]="tool.branches" />
              </div>
              <span class="secondaire ordre" title="Ordre d’affichage">#{{ tool.position }}</span>
              <div class="actions">
                <button
                  uiButton
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:pencil"
                  [attr.aria-label]="'Modifier l’outil ' + tool.name"
                  (click)="edit(tool)"
                ></button>
                <button
                  uiButton
                  variant="ghost"
                  size="sm"
                  [iconOnly]="true"
                  icon="lucide:trash-2"
                  [attr.aria-label]="'Supprimer l’outil ' + tool.name"
                  (click)="remove(tool)"
                ></button>
              </div>
            </div>
          </ui-card>
        } @empty {
          <p class="secondaire">Aucun outil.</p>
        }
      </section>

      <ui-card>
        <div uiCardHeader>
          <h2 class="titre-formulaire">{{ editing() ? 'Modifier l’outil' : 'Nouvel outil' }}</h2>
        </div>
        <form class="formulaire" [formGroup]="form" (ngSubmit)="save()">
          <ui-text-field label="Nom" formControlName="name" [maxLength]="60" [required]="true" />
          <ui-text-field
            label="Adresse (https)"
            type="url"
            formControlName="url"
            [required]="true"
            placeholder="https://"
            [errorMessages]="{ pattern: 'L’adresse doit commencer par https://.' }"
          />
          <ui-textarea label="Description" formControlName="description" [maxLength]="1000" />
          <app-branch-picker formControlName="branches" legend="Branches concernées" />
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
    .disposition > * {
      min-width: 0;
    }
    .liste {
      display: grid;
      gap: var(--imp-e-3);
    }
    .ligne-outil {
      display: flex;
      align-items: flex-start;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .texte {
      flex: 1;
      min-width: 0;
      display: grid;
      gap: var(--imp-e-2);
    }
    .nom {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-2);
      font-size: 1.05rem;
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
export class ToolsAdmin {
  private readonly api = inject(AdminApi);

  protected readonly tools = signal<AdminTool[]>([]);
  protected readonly editing = signal<AdminTool | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly pending = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    url: ['', [Validators.required, Validators.pattern(/^https:\/\//)]],
    description: ['', [Validators.maxLength(1000)]],
    branches: [[] as BranchCode[]],
    position: [0, [Validators.min(0), Validators.max(1000)]],
    published: [true],
  });

  constructor() {
    this.load();
  }

  protected edit(tool: AdminTool): void {
    this.editing.set(tool);
    this.error.set(null);
    this.form.setValue({
      name: tool.name,
      url: tool.url,
      description: tool.description,
      branches: [...tool.branches],
      position: tool.position,
      published: tool.published,
    });
  }

  protected reset(): void {
    this.editing.set(null);
    this.error.set(null);
    this.form.reset();
  }

  protected save(): void {
    const value = this.form.getRawValue();
    const input = { ...value, position: Number(value.position) || 0 };
    const current = this.editing();
    this.pending.set(true);
    const request = current ? this.api.updateTool(current.id, input) : this.api.createTool(input);
    request.subscribe({
      next: () => {
        this.pending.set(false);
        this.reset();
        this.load();
      },
      error: (e: unknown) => {
        this.pending.set(false);
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  protected remove(tool: AdminTool): void {
    if (confirm(`Supprimer l’outil « ${tool.name} » ?`)) {
      this.api.deleteTool(tool.id).subscribe(() => this.load());
    }
  }

  private load(): void {
    this.api.tools().subscribe((tools) => this.tools.set(tools));
  }
}
