import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  UiAlert,
  UiButton,
  UiCard,
  UiCardHeader,
  UiFileRejectionReason,
  UiFileUpload,
  UiImage,
  UiTextField,
  UiTextarea,
} from 'ic-angular-uikit';
import { Observable, of, switchMap } from 'rxjs';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage, atomToLocalInput, localInputToAtom } from '../../core/api/errors';
import { News } from '../../core/api/models';
import { isRichEmpty } from '../../core/rich';
import { BranchCode } from '../../core/branches';
import { BranchPicker } from '../../shared/branch-picker';
import { AdminHeader } from '../../shared/admin-header';
import { NewsIllustration } from '../../shared/news-illustration';
import { RichEditor } from '../../shared/rich-editor';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE = 8 * 1024 * 1024;
const IMAGE_MESSAGE = 'Image JPEG, PNG ou WebP de 8 Mo maximum.';

@Component({
  selector: 'app-news-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AdminHeader,
    BranchPicker,
    NewsIllustration,
    RichEditor,
    UiAlert,
    UiButton,
    UiCard,
    UiCardHeader,
    UiFileUpload,
    UiImage,
    UiTextField,
    UiTextarea,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      [heading]="article() ? 'Modifier l’actualité' : 'Nouvelle actualité'"
      description="Titre, résumé et texte de l’actualité ; image, branches et date de publication à côté."
    >
      <a uiButton variant="ghost" size="sm" icon="lucide:arrow-left" routerLink="/admin/actualites"
        >Actualités</a
      >
    </app-admin-header>

    <form class="disposition" [formGroup]="form" (ngSubmit)="save()">
      <ui-card class="principal">
        <div class="champs">
          <ui-text-field
            label="Titre"
            formControlName="title"
            [maxLength]="160"
            [required]="true"
          />
          <ui-textarea
            label="Résumé"
            formControlName="excerpt"
            [maxLength]="300"
            [rows]="3"
            [required]="true"
            hint="Affiché sur les cartes et en chapeau de l’article (300 caractères maximum)."
          />
          <app-rich-editor
            formControlName="content"
            label="Texte de l’actualité"
            [required]="true"
            hint="Intertitres, gras, italique, listes, citations, liens et images. Le collage depuis un autre site ne garde que ces mises en forme."
          />
        </div>
      </ui-card>

      <aside class="cote">
        <ui-card>
          <div uiCardHeader>
            <h2 class="titre-carte" id="illu-titre">Image d’illustration</h2>
          </div>
          <div class="champs" role="group" aria-labelledby="illu-titre">
            @if (pendingPreview(); as preview) {
              <ui-image
                class="apercu"
                [src]="preview"
                alt="Image choisie, envoyée à l’enregistrement"
                ratio="16/9"
                loading="eager"
              />
            } @else {
              <app-news-illustration
                class="apercu"
                [src]="article()?.coverUrl ?? null"
                [branches]="branches()"
                [lazy]="false"
              />
            }
            @if (!article()?.coverUrl && !pendingPreview()) {
              <p class="aide">
                Sans image, l’actualité affiche cette illustration de remplacement : le fond de sa
                branche (le fond clan si elle en a plusieurs ou aucune).
              </p>
            }
            <ui-file-upload
              #cover
              label="Glisse une image ici"
              accept="image/jpeg,image/png,image/webp"
              acceptLabel="JPEG, PNG ou WebP"
              [maxFileSize]="maxImage"
              [maxFiles]="1"
              [showPreview]="false"
              hint="Format paysage 16:9 conseillé."
              [rejectionMessages]="rejections"
              (filesChange)="onCoverFiles($event, cover)"
            />
            @if (imageError()) {
              <ui-alert tone="danger" [autoHide]="false">{{ imageError() }}</ui-alert>
            }
            @if (article()?.coverUrl || pendingPreview()) {
              <div>
                <button
                  uiButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon="lucide:trash-2"
                  (click)="removeImage()"
                >
                  Retirer l’image
                </button>
              </div>
            }
          </div>
        </ui-card>

        <ui-card>
          <div class="champs">
            <app-branch-picker
              formControlName="branches"
              legend="Branches concernées (facultatif)"
            />
            <ui-text-field
              label="Date de publication"
              type="datetime-local"
              formControlName="publishedAt"
              hint="Vide = brouillon. Une date future programme la publication."
            />
          </div>
        </ui-card>

        <ui-card>
          <div class="champs">
            @if (error()) {
              <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
            }
            @if (saved()) {
              <ui-alert tone="success">Enregistré.</ui-alert>
            }
            <div class="boutons">
              <button
                uiButton
                type="submit"
                icon="lucide:save"
                [loading]="pending()"
                [disabled]="form.invalid || pending()"
              >
                Enregistrer
              </button>
              <button
                uiButton
                type="button"
                variant="secondary"
                icon="lucide:send"
                (click)="publishNow()"
                [disabled]="form.invalid || pending()"
              >
                Publier maintenant
              </button>
              @if (article()) {
                <button
                  uiButton
                  type="button"
                  variant="danger"
                  icon="lucide:trash-2"
                  (click)="remove()"
                >
                  Supprimer
                </button>
              }
            </div>
          </div>
        </ui-card>
      </aside>
    </form>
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
      .cote {
        position: sticky;
        top: var(--imp-e-5);
      }
    }
    .principal,
    .cote {
      min-width: 0;
    }
    .cote {
      display: grid;
      gap: var(--imp-e-4);
    }
    .champs {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
    .titre-carte {
      font-size: 1.25rem;
    }
    .apercu {
      display: block;
      border-radius: var(--imp-rayon-m);
      overflow: hidden;
    }
    .boutons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class NewsEditor implements OnInit {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);

  /** Paramètre de route : UUID de l'actualité, absent pour une création. */
  readonly id = input<string>();

  protected readonly article = signal<News | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly imageError = signal<string | null>(null);
  protected readonly saved = signal(false);
  protected readonly pending = signal(false);
  /** Image choisie avant la création de l'actualité : envoyée juste après le premier enregistrement. */
  private pendingFile: File | null = null;
  protected readonly pendingPreview = signal<string | null>(null);
  protected readonly maxImage = MAX_IMAGE;
  protected readonly rejections: Partial<Record<UiFileRejectionReason, string>> = {
    fileType: IMAGE_MESSAGE,
    maxFileSize: IMAGE_MESSAGE,
  };

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(160)]],
    excerpt: ['', [Validators.required, Validators.maxLength(300)]],
    content: [''],
    branches: [[] as BranchCode[]],
    publishedAt: [''],
  });
  protected readonly branches = toSignal(this.form.controls.branches.valueChanges, {
    initialValue: [] as BranchCode[],
  });
  private readonly contentValue = toSignal(this.form.controls.content.valueChanges, {
    initialValue: '',
  });
  protected readonly isEmpty = computed(() => isRichEmpty(this.contentValue()));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearPending());
  }

  ngOnInit(): void {
    const id = this.id();
    if (id) {
      this.api.article(id).subscribe({
        next: (a) => this.fill(a),
        error: (e: unknown) => this.error.set(apiErrorMessage(e, 'Actualité introuvable.')),
      });
    }
  }

  protected publishNow(): void {
    this.form.controls.publishedAt.setValue(atomToLocalInput(new Date().toISOString()));
    this.save();
  }

  protected save(): void {
    if (this.isEmpty()) {
      this.error.set('Écris le texte de l’actualité.');
      return;
    }
    const v = this.form.getRawValue();
    const input = {
      title: v.title,
      excerpt: v.excerpt,
      content: v.content,
      branches: v.branches,
      publishedAt: localInputToAtom(v.publishedAt),
    };
    const current = this.article();
    this.pending.set(true);
    this.saved.set(false);
    this.error.set(null);
    const request: Observable<News> = current
      ? this.api.updateNews(current.id, input)
      : this.api.createNews(input);
    request
      .pipe(
        switchMap((a) => (this.pendingFile ? this.api.uploadCover(a.id, this.pendingFile) : of(a))),
      )
      .subscribe({
        next: (a) => {
          this.pending.set(false);
          this.saved.set(true);
          this.clearPending();
          this.fill(a);
          if (!current) {
            void this.router.navigate(['/admin/actualites', a.id], { replaceUrl: true });
          }
        },
        error: (e: unknown) => {
          this.pending.set(false);
          this.error.set(apiErrorMessage(e));
        },
      });
  }

  /** Fichier retenu par la zone de dépôt : transmis puis retiré de la zone (l'aperçu est affiché au-dessus). */
  protected onCoverFiles(files: File[], zone: UiFileUpload): void {
    if (files.length === 0) {
      return;
    }
    this.chooseImage(files[0]);
    zone.clear();
  }

  protected chooseImage(file: File | undefined): void {
    this.imageError.set(null);
    if (!file) {
      return;
    }
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE) {
      this.imageError.set(IMAGE_MESSAGE);
      return;
    }
    const current = this.article();
    if (!current) {
      // Pas encore d'actualité : l'image attend le premier enregistrement.
      this.clearPending();
      this.pendingFile = file;
      this.pendingPreview.set(URL.createObjectURL(file));
      return;
    }
    this.api.uploadCover(current.id, file).subscribe({
      next: (a) => this.article.set(a),
      error: (e: unknown) => this.imageError.set(apiErrorMessage(e)),
    });
  }

  protected removeImage(): void {
    if (this.pendingPreview()) {
      this.clearPending();
      return;
    }
    const current = this.article();
    if (current && confirm('Retirer l’image d’illustration ?')) {
      this.api.removeCover(current.id).subscribe((a) => this.article.set(a));
    }
  }

  protected remove(): void {
    const current = this.article();
    if (current && confirm(`Supprimer « ${current.title} » ?`)) {
      this.api
        .deleteNews(current.id)
        .subscribe(() => void this.router.navigate(['/admin/actualites']));
    }
  }

  private fill(a: News): void {
    this.article.set(a);
    this.form.setValue({
      title: a.title,
      excerpt: a.excerpt,
      content: a.content,
      branches: [...a.branches],
      publishedAt: atomToLocalInput(a.publishedAt),
    });
  }

  private clearPending(): void {
    const preview = this.pendingPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    this.pendingPreview.set(null);
    this.pendingFile = null;
  }
}
