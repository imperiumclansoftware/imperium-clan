import { DatePipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiCardHeader,
  UiCardMedia,
  UiCheckbox,
  UiFileRejection,
  UiFileUpload,
  UiIcon,
  UiImage,
  UiSelect,
  UiSelectOption,
  UiSwitch,
  UiTextField,
  UiTone,
} from 'ic-angular-uikit';
import { catchError, from, map, mergeMap, of } from 'rxjs';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminGalleryEvent, GalleryImage } from '../../core/api/models';
import { BranchCode } from '../../core/branches';
import { AdminHeader } from '../../shared/admin-header';
import { BranchPicker } from '../../shared/branch-picker';
import { RichEditor } from '../../shared/rich-editor';

/** Mêmes règles que le serveur (ImageStorage) : vérification indicative, le serveur reste seul juge. */
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 8 * 1024 * 1024;
const MAX_FILES_PER_DROP = 50;
const CONCURRENCY = 3;

/** Vue courante : toutes les images, hors événement, un événement, ou création d'un événement. */
type View = 'all' | 'none' | 'new' | string;
type UploadStatus = 'attente' | 'envoi' | 'ok' | 'erreur';

interface UploadItem {
  readonly key: number;
  readonly name: string;
  readonly preview: string;
  readonly status: UploadStatus;
  readonly error?: string;
}

const STATUS_TONES: Record<UploadStatus, UiTone> = {
  attente: 'neutral',
  envoi: 'primary',
  ok: 'success',
  erreur: 'danger',
};

@Component({
  selector: 'app-gallery-admin',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    AdminHeader,
    BranchPicker,
    RichEditor,
    UiAlert,
    UiBadge,
    UiButton,
    UiCard,
    UiCardHeader,
    UiCardMedia,
    UiCheckbox,
    UiFileUpload,
    UiIcon,
    UiImage,
    UiSelect,
    UiSwitch,
    UiTextField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Galerie"
      description="Regroupe les images par événement. Un événement reste en brouillon, invisible du public, tant qu’il n’est pas publié."
    >
      <button uiButton type="button" icon="lucide:plus" (click)="select('new')">
        Nouvel événement
      </button>
    </app-admin-header>

    <div class="disposition">
      <nav class="albums" aria-label="Événements de la galerie">
        <ul role="list">
          <li>
            <button
              type="button"
              class="album"
              [class.actif]="view() === 'all'"
              [attr.aria-current]="view() === 'all' ? 'true' : null"
              (click)="select('all')"
            >
              <span class="titre">
                <ui-icon name="lucide:images" size="16px" />
                Toutes les images
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              class="album"
              [class.actif]="view() === 'none'"
              [attr.aria-current]="view() === 'none' ? 'true' : null"
              (click)="select('none')"
            >
              <span class="titre">
                <ui-icon name="lucide:folder-open" size="16px" />
                Hors événement
              </span>
            </button>
          </li>
          @for (e of events(); track e.id) {
            <li>
              <button
                type="button"
                class="album"
                [class.actif]="view() === e.id"
                [attr.aria-current]="view() === e.id ? 'true' : null"
                (click)="select(e.id)"
              >
                <span class="titre">{{ e.title }}</span>
                <span class="meta">
                  {{ e.date | date: 'd MMM y' }} · {{ e.imageCount }}
                  @if (!e.published) {
                    <ui-badge tone="warning" appearance="outline">brouillon</ui-badge>
                  }
                </span>
              </button>
            </li>
          }
        </ul>
      </nav>

      <div class="contenu">
        @if (view() === 'new' || currentEvent()) {
          <ui-card>
            <div uiCardHeader>
              <h2 class="titre-carte">{{ currentEvent() ? 'Événement' : 'Nouvel événement' }}</h2>
            </div>
            <form class="formulaire" [formGroup]="form" (ngSubmit)="saveEvent()">
              <div class="ligne-champs">
                <ui-text-field
                  label="Titre"
                  formControlName="title"
                  [maxLength]="120"
                  [required]="true"
                />
                <ui-text-field label="Date" type="date" formControlName="date" [required]="true" />
              </div>
              <app-rich-editor
                formControlName="description"
                label="Description (facultatif)"
                placeholder="Raconte l’événement…"
                class="editeur-court"
              />
              <app-branch-picker
                formControlName="branches"
                legend="Branches concernées (facultatif)"
              />
              <ui-switch formControlName="published">Publié (visible sur le site)</ui-switch>
              @if (formError()) {
                <ui-alert tone="danger" [autoHide]="false">{{ formError() }}</ui-alert>
              }
              <div class="boutons">
                <button
                  uiButton
                  type="submit"
                  icon="lucide:save"
                  [loading]="saving()"
                  [disabled]="form.invalid"
                >
                  {{ currentEvent() ? 'Enregistrer' : 'Créer l’événement' }}
                </button>
                @if (currentEvent(); as e) {
                  @if (e.published) {
                    <a
                      uiButton
                      variant="ghost"
                      iconEnd="lucide:external-link"
                      [href]="'galerie/' + e.slug"
                      target="_blank"
                      rel="noopener"
                      >Voir sur le site</a
                    >
                  }
                  <button
                    uiButton
                    type="button"
                    variant="danger"
                    icon="lucide:trash-2"
                    (click)="deleteEvent(e)"
                  >
                    Supprimer l’événement
                  </button>
                }
                @if (saved()) {
                  <span class="succes" role="status">
                    <ui-icon name="lucide:circle-check" size="16px" />
                    Enregistré.
                  </span>
                }
              </div>
            </form>
          </ui-card>
        }

        @if (view() !== 'new') {
          <ui-card>
            <div uiCardHeader>
              <h2 id="ajout-titre" class="titre-carte">
                Ajouter des images{{
                  currentEvent()
                    ? ' à « ' + currentEvent()?.title + ' »'
                    : view() === 'none'
                      ? ' hors événement'
                      : ''
                }}
              </h2>
            </div>
            <div class="ajout">
              <ui-file-upload
                #uploader
                ariaLabel="Images à ajouter"
                accept="image/jpeg,image/png,image/webp"
                acceptLabel="JPEG, PNG ou WebP"
                [maxFiles]="maxFiles"
                [maxFileSize]="maxSize"
                [showPreview]="false"
                [rejectionMessages]="rejectionMessages"
                hint="Glisse tes images ici, ou clique pour les choisir — plusieurs à la fois."
                (rejected)="onRejected($event)"
                (filesChange)="onPicked($event, uploader)"
              />
              @if (rejected().length) {
                <ui-alert tone="danger" title="Fichiers ignorés" [autoHide]="false">
                  <ul class="rejets">
                    @for (r of rejected(); track $index) {
                      <li>{{ r }}</li>
                    }
                  </ul>
                </ui-alert>
              }
              @if (queue().length) {
                <div class="entre">
                  <p role="status">{{ summary() }}</p>
                  @if (!busy()) {
                    <button
                      uiButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      (click)="clearQueue()"
                    >
                      Vider la liste
                    </button>
                  }
                </div>
                <ul class="file" role="list">
                  @for (item of queue(); track item.key) {
                    <li class="fichier" [attr.data-statut]="item.status">
                      <img [src]="item.preview" alt="" width="40" height="40" />
                      <span class="nom">
                        {{ item.name }}
                        @if (item.error) {
                          <span class="erreur-envoi">{{ item.error }}</span>
                        }
                      </span>
                      <ui-badge [tone]="tone(item.status)">{{ label(item.status) }}</ui-badge>
                    </li>
                  }
                </ul>
              }
            </div>
          </ui-card>

          <section aria-labelledby="images-titre" class="images">
            <div class="entre">
              <h2 id="images-titre" class="titre-section">Images ({{ images().length }})</h2>
              @if (images().length) {
                <ui-checkbox
                  [checked]="allSelected()"
                  [indeterminate]="selected().size > 0 && !allSelected()"
                  (changed)="toggleAll()"
                  >Tout sélectionner</ui-checkbox
                >
              }
            </div>

            @if (selected().size) {
              <ui-card class="barre" role="region" aria-label="Actions sur la sélection">
                <div class="barre-contenu">
                  <span class="compte"
                    >{{ selected().size }} image{{ selected().size > 1 ? 's' : '' }} sélectionnée{{
                      selected().size > 1 ? 's' : ''
                    }}</span
                  >
                  <ui-select
                    class="cible"
                    ariaLabel="Déplacer vers"
                    size="sm"
                    [options]="targets()"
                    [(value)]="target"
                  />
                  <button
                    uiButton
                    type="button"
                    variant="primary"
                    size="sm"
                    icon="lucide:folder-open"
                    (click)="move(target() || null)"
                  >
                    Déplacer
                  </button>
                  <button
                    uiButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    (click)="clearSelection()"
                  >
                    Annuler
                  </button>
                </div>
              </ui-card>
            }

            <ul class="grille-images" role="list">
              @for (image of images(); track image.id) {
                <li>
                  <ui-card class="image" [class.choisie]="selected().has(image.id)">
                    <div uiCardMedia class="media">
                      <ui-image [src]="image.url" [alt]="image.caption" ratio="4/3" />
                      <ui-checkbox
                        class="selection"
                        [checked]="selected().has(image.id)"
                        (changed)="toggle(image.id)"
                        ><span class="visually-hidden"
                          >Sélectionner l’image {{ image.caption }}</span
                        ></ui-checkbox
                      >
                      @if (currentEvent()?.coverImageId === image.id) {
                        <ui-badge
                          class="couverture"
                          tone="primary"
                          appearance="solid"
                          icon="lucide:star"
                          >Couverture</ui-badge
                        >
                      }
                    </div>
                    <div class="corps-image">
                      <ui-text-field
                        #c
                        ariaLabel="Légende"
                        size="sm"
                        placeholder="Légende"
                        [value]="image.caption"
                        [maxLength]="200"
                      />
                      <div class="boutons">
                        <button
                          uiButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          icon="lucide:save"
                          (click)="saveCaption(image, c.value())"
                        >
                          Enregistrer
                        </button>
                        @if (currentEvent() && currentEvent()?.coverImageId !== image.id) {
                          <button
                            uiButton
                            type="button"
                            variant="outline"
                            size="sm"
                            icon="lucide:star"
                            (click)="setCover(image)"
                          >
                            Couverture
                          </button>
                        }
                        <button
                          uiButton
                          type="button"
                          variant="danger"
                          size="sm"
                          icon="lucide:trash-2"
                          [iconOnly]="true"
                          [attr.aria-label]="'Supprimer l’image ' + image.caption"
                          (click)="remove(image)"
                        ></button>
                      </div>
                    </div>
                  </ui-card>
                </li>
              } @empty {
                <li class="secondaire">Aucune image ici.</li>
              }
            </ul>
          </section>
        }
      </div>
    </div>
  `,
  styles: `
    /* Description d'événement : zone de saisie moins haute que pour un article */
    .editeur-court ::ng-deep .ProseMirror {
      min-height: 140px;
    }
    .disposition {
      display: grid;
      gap: var(--imp-e-5);
      align-items: start;
    }
    @media (min-width: 1100px) {
      .disposition {
        grid-template-columns: 260px minmax(0, 1fr);
      }
      .albums {
        position: sticky;
        top: var(--imp-e-5);
      }
    }
    .albums {
      min-width: 0;
    }
    .albums ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--imp-e-1);
      max-height: 70vh;
      overflow-y: auto;
    }
    .album {
      display: grid;
      gap: 2px;
      width: 100%;
      min-height: 44px;
      padding: var(--imp-e-2) var(--imp-e-3);
      text-align: left;
      background: transparent;
      color: var(--imp-gris-sombre);
      border: 1px solid transparent;
      border-radius: var(--imp-rayon-m);
      font: inherit;
      cursor: pointer;
    }
    .album:hover {
      color: var(--imp-ivoire);
      background: var(--imp-panneau);
    }
    .album.actif {
      color: var(--imp-ivoire);
      background: var(--imp-panneau);
      border-color: var(--imp-trait-fort);
    }
    .album .titre {
      display: flex;
      align-items: center;
      gap: var(--imp-e-2);
      font-weight: 600;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .album .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-2);
      font-size: var(--imp-taille-xs);
    }
    .contenu {
      display: grid;
      gap: var(--imp-e-5);
      min-width: 0;
    }
    .titre-carte {
      font-size: 1.25rem;
      overflow-wrap: anywhere;
    }
    .formulaire,
    .ajout {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
    .ligne-champs {
      display: grid;
      gap: var(--imp-e-4);
    }
    .ligne-champs > * {
      min-width: 0;
    }
    @media (min-width: 640px) {
      .ligne-champs {
        grid-template-columns: minmax(0, 1fr) 200px;
      }
    }
    .boutons {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-2);
    }
    .succes {
      display: inline-flex;
      align-items: center;
      gap: var(--imp-e-1);
      color: var(--ui-color-success);
    }
    .entre {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--imp-e-3);
    }
    .rejets {
      margin: 0;
      padding-left: var(--imp-e-5);
    }
    .file {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--imp-e-1);
      max-height: 320px;
      overflow-y: auto;
      font-size: var(--imp-taille-s);
    }
    .fichier {
      display: flex;
      align-items: center;
      gap: var(--imp-e-3);
      padding: var(--imp-e-1) var(--imp-e-2);
      border: 1px solid var(--imp-trait);
      border-radius: var(--imp-rayon-s);
    }
    .fichier[data-statut='erreur'] {
      border-color: var(--ui-color-danger);
    }
    .fichier img {
      flex: none;
      width: 40px;
      height: 40px;
      object-fit: cover;
      border-radius: 4px;
    }
    .fichier .nom {
      flex: 1;
      min-width: 0;
      display: grid;
    }
    .fichier .nom,
    .erreur-envoi {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .erreur-envoi {
      color: var(--ui-color-danger);
      font-size: var(--imp-taille-xs);
    }
    .images {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
    .barre {
      position: sticky;
      top: 0;
      z-index: 2;
    }
    .barre-contenu {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--imp-e-3);
    }
    .cible {
      flex: 1 1 220px;
      min-width: 0;
      max-width: 360px;
    }
    .grille-images {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--imp-e-4);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
    }
    .grille-images > li {
      min-width: 0;
    }
    .image {
      height: 100%;
      transition: outline-color 0.2s;
      outline: 2px solid transparent;
      outline-offset: -2px;
    }
    .image.choisie {
      outline-color: var(--ui-color-primary);
    }
    .media {
      position: relative;
    }
    .selection {
      position: absolute;
      top: var(--imp-e-2);
      left: var(--imp-e-2);
      z-index: 1;
      display: grid;
      place-items: center;
      min-width: 44px;
      min-height: 44px;
      background: rgb(14 14 16 / 0.75);
      border-radius: var(--imp-rayon-m);
    }
    .couverture {
      position: absolute;
      top: var(--imp-e-3);
      right: var(--imp-e-3);
      z-index: 1;
    }
    .corps-image {
      display: grid;
      gap: var(--imp-e-3);
      min-width: 0;
    }
  `,
})
export class GalleryAdmin {
  private readonly api = inject(AdminApi);
  private readonly locale = inject(LOCALE_ID);
  private nextKey = 0;
  private readonly files = new Map<number, File>();

  /** Refus signalés par la zone de dépôt pour la sélection en cours (vidés à la fin de la tâche). */
  private pickerRejections: string[] = [];

  protected readonly maxFiles = MAX_FILES_PER_DROP;
  protected readonly maxSize = MAX_SIZE;
  protected readonly rejectionMessages = {
    fileType: '{name} : format non accepté (JPEG, PNG ou WebP).',
    maxFileSize: '{name} : plus de 8 Mo.',
    maxFiles: `{name} : plus de ${MAX_FILES_PER_DROP} images dans cet envoi.`,
  };
  protected readonly view = signal<View>('all');
  protected readonly events = signal<AdminGalleryEvent[]>([]);
  protected readonly images = signal<GalleryImage[]>([]);
  protected readonly selected = signal(new Set<string>());
  protected readonly queue = signal<UploadItem[]>([]);
  protected readonly rejected = signal<string[]>([]);
  protected readonly formError = signal<string | null>(null);
  protected readonly saved = signal(false);
  protected readonly saving = signal(false);
  /** Destination du déplacement de la sélection ('' : hors événement). */
  protected readonly target = signal('');

  protected readonly targets = computed<UiSelectOption<string>[]>(() => [
    { value: '', label: 'Hors événement' },
    ...this.events().map((e) => ({
      value: e.id,
      label: `${e.title} (${formatDate(e.date, 'd MMM y', this.locale)})`,
    })),
  ]);

  protected readonly currentEvent = computed(
    () => this.events().find((e) => e.id === this.view()) ?? null,
  );
  protected readonly allSelected = computed(
    () => this.images().length > 0 && this.selected().size === this.images().length,
  );
  protected readonly busy = computed(() =>
    this.queue().some((i) => i.status === 'attente' || i.status === 'envoi'),
  );
  protected readonly summary = computed(() => {
    const items = this.queue();
    const done = items.filter((i) => i.status === 'ok').length;
    const failed = items.filter((i) => i.status === 'erreur').length;
    if (this.busy()) {
      return `Envoi en cours : ${done + failed} / ${items.length}…`;
    }
    return (
      `${done} image${done > 1 ? 's' : ''} ajoutée${done > 1 ? 's' : ''}` +
      (failed ? `, ${failed} en erreur.` : '.')
    );
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    date: [today(), Validators.required],
    description: [''],
    branches: [[] as BranchCode[]],
    published: [false],
  });

  constructor() {
    this.loadEvents();
    inject(DestroyRef).onDestroy(() => this.queue().forEach((i) => URL.revokeObjectURL(i.preview)));

    // Change de vue : recharge les images et remplit le formulaire de l'événement.
    effect(() => {
      const view = this.view();
      this.selected.set(new Set());
      this.target.set('');
      this.saved.set(false);
      this.formError.set(null);
      if (view === 'new') {
        this.form.reset({
          title: '',
          date: today(),
          description: '',
          branches: [],
          published: false,
        });
        return;
      }
      this.loadImages();
    });
    effect(() => {
      const e = this.currentEvent();
      if (e) {
        this.form.reset({
          title: e.title,
          date: e.date,
          description: e.description,
          branches: [...e.branches],
          published: e.published,
        });
      }
    });
  }

  protected select(view: View): void {
    this.view.set(view);
  }

  protected saveEvent(): void {
    const v = this.form.getRawValue();
    const current = this.currentEvent();
    const input = { ...v, coverImageId: current?.coverImageId ?? null };
    this.formError.set(null);
    this.saving.set(true);
    (current
      ? this.api.updateGalleryEvent(current.id, input)
      : this.api.createGalleryEvent(input)
    ).subscribe({
      next: (event) => {
        this.saving.set(false);
        this.upsertEvent(event);
        this.saved.set(true);
        if (!current) {
          this.view.set(event.id);
        }
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(e));
      },
    });
  }

  protected deleteEvent(event: AdminGalleryEvent): void {
    if (
      confirm(
        `Supprimer l’événement « ${event.title} » ? Ses images restent dans la galerie, hors événement.`,
      )
    ) {
      this.api.deleteGalleryEvent(event.id).subscribe(() => {
        this.events.update((list) => list.filter((e) => e.id !== event.id));
        this.view.set('none');
      });
    }
  }

  protected setCover(image: GalleryImage): void {
    const e = this.currentEvent();
    if (!e) {
      return;
    }
    this.api
      .updateGalleryEvent(e.id, {
        title: e.title,
        date: e.date,
        description: e.description,
        branches: [...e.branches],
        published: e.published,
        coverImageId: image.id,
      })
      .subscribe({
        next: (event) => this.upsertEvent(event),
        error: (err: unknown) => this.formError.set(apiErrorMessage(err)),
      });
  }

  protected toggle(id: string): void {
    this.selected.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  protected clearSelection(): void {
    this.selected.set(new Set());
  }

  protected toggleAll(): void {
    this.selected.set(this.allSelected() ? new Set() : new Set(this.images().map((i) => i.id)));
  }

  protected move(eventId: string | null): void {
    const ids = [...this.selected()];
    this.api.moveImages(ids, eventId).subscribe(() => {
      this.selected.set(new Set());
      this.loadImages();
      this.loadEvents();
    });
  }

  /** Refus de la zone de dépôt : émis avant (filesChange) pour une même sélection. */
  protected onRejected(rejections: UiFileRejection[]): void {
    this.pickerRejections = rejections.map((r) => r.message);
    this.rejected.set(this.pickerRejections);
    queueMicrotask(() => (this.pickerRejections = []));
  }

  /** Fichiers retenus par la zone de dépôt : on les prend en charge puis on la vide pour le prochain envoi. */
  protected onPicked(files: File[], uploader: UiFileUpload): void {
    if (!files.length) {
      return;
    }
    const rejected = this.pickerRejections;
    this.pickerRejections = [];
    uploader.clear();
    this.addFiles(files, rejected);
  }

  private addFiles(files: File[], alreadyRejected: string[] = []): void {
    const rejected: string[] = [...alreadyRejected];
    const accepted: File[] = [];
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        rejected.push(`${file.name} : format non accepté (JPEG, PNG ou WebP).`);
      } else if (file.size > MAX_SIZE) {
        rejected.push(`${file.name} : plus de 8 Mo.`);
      } else if (accepted.length >= MAX_FILES_PER_DROP) {
        rejected.push(`${file.name} : plus de ${MAX_FILES_PER_DROP} images dans cet envoi.`);
      } else {
        accepted.push(file);
      }
    }
    this.rejected.set(rejected);
    if (!accepted.length) {
      return;
    }
    const target = this.currentEvent()?.id ?? null;
    const items = accepted.map((file): UploadItem => {
      const key = this.nextKey++;
      this.files.set(key, file);
      return { key, name: file.name, preview: URL.createObjectURL(file), status: 'attente' };
    });
    this.queue.update((q) => [...q, ...items]);
    from(items.map((i) => i.key))
      .pipe(
        mergeMap((key) => {
          const file = this.files.get(key);
          if (!file) {
            return of(null);
          }
          this.setStatus(key, 'envoi');
          return this.api.uploadImage(file, '', target).pipe(
            map((image) => {
              this.setStatus(key, 'ok');
              // N'ajoute l'image à la grille que si elle correspond toujours à la vue affichée.
              if (this.view() === 'all' || this.view() === (target ?? 'none')) {
                this.images.update((list) => [image, ...list]);
              }
              return image;
            }),
            catchError((e: unknown) => {
              this.setStatus(key, 'erreur', apiErrorMessage(e, 'Envoi impossible.'));
              return of(null);
            }),
          );
        }, CONCURRENCY),
      )
      .subscribe({
        complete: () => {
          items.forEach((i) => this.files.delete(i.key));
          this.loadEvents(); // compteurs et couvertures
        },
      });
  }

  protected clearQueue(): void {
    this.queue().forEach((i) => URL.revokeObjectURL(i.preview));
    this.queue.set([]);
    this.rejected.set([]);
  }

  protected tone(status: UploadStatus): UiTone {
    return STATUS_TONES[status];
  }

  protected label(status: UploadStatus): string {
    return { attente: 'En attente', envoi: 'Envoi…', ok: 'Ajoutée', erreur: 'Erreur' }[status];
  }

  protected saveCaption(image: GalleryImage, caption: string): void {
    this.api
      .updateCaption(image.id, caption)
      .subscribe((updated) =>
        this.images.update((list) => list.map((i) => (i.id === updated.id ? updated : i))),
      );
  }

  protected remove(image: GalleryImage): void {
    if (confirm('Supprimer définitivement cette image ?')) {
      this.api.deleteImage(image.id).subscribe(() => {
        this.images.update((list) => list.filter((i) => i.id !== image.id));
        this.loadEvents();
      });
    }
  }

  private setStatus(key: number, status: UploadStatus, error?: string): void {
    this.queue.update((q) => q.map((i) => (i.key === key ? { ...i, status, error } : i)));
  }

  private upsertEvent(event: AdminGalleryEvent): void {
    this.events.update((list) => {
      const exists = list.some((e) => e.id === event.id);
      const next = exists ? list.map((e) => (e.id === event.id ? event : e)) : [event, ...list];
      return [...next].sort((a, b) => b.date.localeCompare(a.date));
    });
  }

  private loadEvents(): void {
    this.api.galleryEvents().subscribe((events) => this.events.set(events));
  }

  private loadImages(): void {
    const view = this.view();
    const filter = view === 'all' ? undefined : view;
    this.api.gallery(filter).subscribe((images) => {
      if (this.view() === view) {
        this.images.set(images);
      }
    });
  }
}

function today(): string {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
