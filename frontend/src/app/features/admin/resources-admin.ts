import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiFileRejection,
  UiFileUpload,
  UiSelect,
  UiSelectOption,
  UiSwitch,
  UiTextField,
} from 'ic-angular-uikit';
import { catchError, from, mergeMap, of, tap } from 'rxjs';
import { AdminApi } from '../../core/api/admin-api';
import { apiErrorMessage } from '../../core/api/errors';
import { AdminResource, ResourceCategory } from '../../core/api/models';
import { AdminHeader } from '../../shared/admin-header';
import { BANNER_FORMATS } from '../member/banner';

/** Mêmes règles que le serveur (ResourceStorage) : vérification indicative, le serveur reste seul juge. */
const EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'pdf', 'zip'];
const ACCEPT = EXTENSIONS.map((e) => '.' + e).join(',');
const MAX_SIZE = 30 * 1024 * 1024;

const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  graphics: 'Ressources graphiques',
  social: 'Réseaux sociaux',
};

const CATEGORIES: readonly UiSelectOption<ResourceCategory>[] = [
  { value: 'graphics', label: 'Ressources graphiques' },
  { value: 'social', label: 'Réseaux sociaux' },
];

const EDIT_CATEGORIES: readonly UiSelectOption<ResourceCategory>[] = [
  { value: 'graphics', label: 'Graphique' },
  { value: 'social', label: 'Réseaux sociaux' },
];

interface Upload {
  readonly name: string;
  readonly status: 'envoi' | 'ok' | 'erreur';
  readonly error?: string;
}

@Component({
  selector: 'app-resources-admin',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AdminHeader,
    UiCard,
    UiButton,
    UiBadge,
    UiAlert,
    UiFileUpload,
    UiSelect,
    UiSwitch,
    UiTextField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header
      eyebrow="Administration"
      heading="Ressources membres"
      description="Fichiers téléchargeables par les membres connectés, dans leur espace Ressources."
    >
      <a uiButton variant="secondary" icon="lucide:eye" routerLink="/ressources">
        Voir l’espace membre
      </a>
    </app-admin-header>

    <section class="raccourcis" aria-label="Générateurs et espace membre">
      @for (f of formats; track f.id) {
        <a class="raccourci" routerLink="/ressources/banniere" [queryParams]="{ format: f.id }">
          <ui-card [interactive]="true" class="raccourci-carte">
            <span class="surtitre">Générateur</span>
            <strong>{{ f.short }}</strong>
            <span class="secondaire"
              >{{ f.width }} × {{ f.height }} px, pseudo et sceau du membre</span
            >
          </ui-card>
        </a>
      }
      <a class="raccourci" routerLink="/ressources">
        <ui-card [interactive]="true" class="raccourci-carte">
          <span class="surtitre">Aperçu</span>
          <strong>Espace membre</strong>
          <span class="secondaire">La page telle que les membres la voient</span>
        </ui-card>
      </a>
    </section>

    <ui-card class="ajout">
      <section class="ajout-contenu" aria-labelledby="ajout-titre">
        <h2 id="ajout-titre" class="titre-section">Ajouter des fichiers</h2>
        <ui-select
          class="categorie"
          label="Catégorie des fichiers ajoutés"
          [options]="categories"
          [value]="category()"
          (valueChange)="setCategory($event)"
        />
        <ui-file-upload
          #picker
          label="Fichiers"
          [accept]="accept"
          [maxFiles]="maxFiles"
          [maxFileSize]="maxSize"
          [hideConstraints]="true"
          [showPreview]="false"
          hint="Glisse tes fichiers ici ou clique pour les choisir — plusieurs à la fois. PNG, JPEG, WebP, SVG, PDF ou ZIP · 30 Mo maximum par fichier · le titre reprend le nom du fichier"
          (rejected)="onRejected($event)"
          (filesChange)="onPicked($event)"
        />
        @if (uploads().length) {
          <p role="status">{{ summary() }}</p>
          <ul class="envois" role="list">
            @for (u of uploads(); track $index) {
              <li [attr.data-statut]="u.status">
                <span class="nom">{{ u.name }}</span>
                <span class="statut">{{
                  u.status === 'envoi' ? 'Envoi…' : u.status === 'ok' ? 'Ajouté' : u.error
                }}</span>
              </li>
            }
          </ul>
        }
      </section>
    </ui-card>

    @for (group of groups(); track group.category) {
      <section class="groupe" [attr.aria-labelledby]="'g-' + group.category">
        <h2 class="titre-section" [id]="'g-' + group.category">
          {{ group.label }} ({{ group.items.length }})
        </h2>
        @if (group.items.length === 0) {
          <p class="secondaire">Aucun fichier dans cette catégorie.</p>
        }
        <ul class="vignettes" role="list">
          @for (r of group.items; track r.id) {
            <li [class.edition]="editing() === r.id">
              <ui-card class="ressource">
                <div class="corps">
                  <div class="apercu">
                    @if (r.previewUrl) {
                      <img [src]="r.previewUrl" alt="" loading="lazy" />
                    } @else {
                      <span class="code">{{ r.format }}</span>
                    }
                    @if (!r.published) {
                      <ui-badge class="masquee" appearance="solid" tone="neutral">Masquée</ui-badge>
                    }
                  </div>
                  @if (editing() === r.id) {
                    <form class="champs" [formGroup]="form" (ngSubmit)="save(r)">
                      <div class="ligne-champs">
                        <ui-text-field
                          class="grand"
                          label="Titre"
                          formControlName="title"
                          [maxLength]="120"
                          [required]="true"
                        />
                        <ui-select
                          label="Catégorie"
                          formControlName="category"
                          [options]="editCategories"
                        />
                        <ui-text-field
                          class="petit"
                          label="Ordre"
                          type="number"
                          formControlName="position"
                        />
                      </div>
                      <ui-text-field
                        label="Description"
                        formControlName="description"
                        [maxLength]="1000"
                      />
                      <ui-switch formControlName="published">Visible par les membres</ui-switch>
                      <div class="boutons">
                        <button
                          uiButton
                          type="submit"
                          size="sm"
                          icon="lucide:save"
                          [loading]="pending()"
                          [disabled]="form.invalid"
                        >
                          Enregistrer
                        </button>
                        <button
                          uiButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          (click)="editing.set(null)"
                        >
                          Annuler
                        </button>
                        <button
                          uiButton
                          type="button"
                          variant="danger"
                          size="sm"
                          icon="lucide:trash-2"
                          (click)="remove(r)"
                        >
                          Supprimer
                        </button>
                      </div>
                    </form>
                  } @else {
                    <div class="resume">
                      <h3 [title]="r.title">{{ r.title }}</h3>
                      <p class="code secondaire">{{ r.format }} · {{ size(r.size) }}</p>
                    </div>
                    <div class="actions">
                      <button
                        uiButton
                        variant="ghost"
                        size="sm"
                        [iconOnly]="true"
                        icon="lucide:pencil"
                        [attr.aria-label]="'Modifier ' + r.title"
                        (click)="edit(r)"
                      ></button>
                      <a
                        uiButton
                        variant="ghost"
                        size="sm"
                        [iconOnly]="true"
                        icon="lucide:download"
                        [href]="r.downloadUrl"
                        download
                        [attr.aria-label]="'Télécharger ' + r.title"
                      ></a>
                      @if (saved() === r.id) {
                        <span class="succes" role="status">Enregistré.</span>
                      }
                    </div>
                  }
                </div>
              </ui-card>
            </li>
          }
        </ul>
      </section>
    }
    @if (error()) {
      <ui-alert tone="danger" [autoHide]="false">{{ error() }}</ui-alert>
    }
  `,
  styles: `
    .ajout {
      display: block;
      margin-bottom: var(--imp-e-6);
    }
    .ajout-contenu {
      display: grid;
      gap: var(--imp-e-4);
      min-width: 0;
    }
    .categorie {
      max-width: 320px;
    }
    .envois {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--imp-e-1);
      max-height: 260px;
      overflow-y: auto;
      font-size: var(--imp-taille-s);
    }
    .envois li {
      display: flex;
      justify-content: space-between;
      gap: var(--imp-e-3);
      padding: var(--imp-e-2) var(--imp-e-3);
      border: 1px solid var(--imp-trait);
      border-radius: var(--imp-rayon-s);
    }
    .envois .nom {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .envois [data-statut='ok'] .statut {
      color: var(--ui-color-success, var(--imp-ics));
    }
    .envois [data-statut='erreur'] {
      border-color: var(--ui-color-danger, var(--imp-icg));
    }
    .envois [data-statut='erreur'] .statut {
      color: var(--ui-color-danger, var(--imp-icg));
    }
    .raccourcis {
      display: grid;
      gap: var(--imp-e-4);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
      margin-bottom: var(--imp-e-6);
    }
    .raccourci {
      display: block;
      min-width: 0;
      text-decoration: none;
      color: inherit;
    }
    .raccourci-carte {
      display: block;
      height: 100%;
    }
    .raccourci-carte span,
    .raccourci-carte strong {
      display: block;
    }
    .raccourci-carte strong {
      margin-block: var(--imp-e-1);
    }
    .surtitre {
      font-size: var(--imp-taille-s);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--imp-gris-sombre);
    }
    .groupe {
      display: grid;
      gap: var(--imp-e-3);
      margin-bottom: var(--imp-e-7);
    }
    .vignettes {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--imp-e-4);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
      align-items: start;
    }
    /* Éléments de grille : sans min-width 0, un titre sur une ligne élargirait la carte au-delà de sa colonne */
    .vignettes > li {
      min-width: 0;
    }
    /* Formulaire ouvert : la carte prend toute la largeur, aperçu à gauche */
    .vignettes > li.edition {
      grid-column: 1 / -1;
    }
    .ressource {
      display: block;
    }
    .corps {
      display: grid;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .corps > * {
      min-width: 0;
    }
    @media (min-width: 900px) {
      .edition .corps {
        grid-template-columns: 200px minmax(0, 1fr);
        align-items: start;
      }
    }
    .resume h3 {
      font-size: var(--imp-taille-s);
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .resume p {
      font-size: var(--imp-taille-xs, 0.75rem);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
      align-items: center;
    }
    .succes {
      color: var(--ui-color-success, var(--imp-ics));
      font-size: var(--imp-taille-s);
    }
    .apercu {
      aspect-ratio: 4 / 3;
      position: relative;
      display: grid;
      place-items: center;
      /* Damier gris : rend visibles les logos transparents, clairs comme foncés */
      background: repeating-conic-gradient(#3a3a42 0 25%, #5c5c5c 0 50%) 0 0 / 16px 16px;
      border: 1px solid var(--imp-trait);
      border-radius: var(--imp-rayon-m);
      overflow: hidden;
    }
    .apercu img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .masquee {
      position: absolute;
      top: var(--imp-e-2);
      left: var(--imp-e-2);
    }
    .champs {
      display: grid;
      gap: var(--imp-e-3);
      min-width: 0;
    }
    .ligne-champs {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: var(--imp-e-3);
    }
    .grand {
      flex: 1;
      min-width: 220px;
    }
    .petit {
      width: 110px;
    }
    .boutons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2);
    }
  `,
})
export class ResourcesAdmin {
  private readonly api = inject(AdminApi);

  protected readonly category = signal<ResourceCategory>('graphics');
  protected readonly resources = signal<AdminResource[]>([]);
  protected readonly uploads = signal<Upload[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly saved = signal<string | null>(null);
  /** Ressource dont le formulaire est ouvert (une à la fois) */
  protected readonly editing = signal<string | null>(null);
  protected readonly formats = BANNER_FORMATS;
  protected readonly categories = CATEGORIES;
  protected readonly editCategories = EDIT_CATEGORIES;
  protected readonly accept = ACCEPT;
  protected readonly maxSize = MAX_SIZE;
  /** Pas de limite pratique : la zone ne garde pas les fichiers, elle les confie aussitôt à la file d’envoi */
  protected readonly maxFiles = 1000;
  protected readonly pending = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    category: ['graphics' as ResourceCategory],
    description: ['', [Validators.maxLength(1000)]],
    position: [0 as number | string, [Validators.min(0), Validators.max(1000)]],
    published: [true],
  });

  private readonly picker = viewChild.required<UiFileUpload>('picker');

  protected readonly groups = computed(() =>
    (Object.keys(CATEGORY_LABELS) as ResourceCategory[]).map((category) => ({
      category,
      label: CATEGORY_LABELS[category],
      items: this.resources().filter((r) => r.category === category),
    })),
  );

  protected readonly summary = computed(() => {
    const u = this.uploads();
    const pending = u.filter((i) => i.status === 'envoi').length;
    const ok = u.filter((i) => i.status === 'ok').length;
    const failed = u.filter((i) => i.status === 'erreur').length;
    return pending
      ? `Envoi en cours : ${u.length - pending} / ${u.length}…`
      : `${ok} fichier(s) ajouté(s)` + (failed ? `, ${failed} en erreur.` : '.');
  });

  constructor() {
    this.load();
  }

  protected setCategory(category: ResourceCategory | null): void {
    if (category) {
      this.category.set(category);
    }
  }

  /** Fichiers retenus par la zone de dépôt : confiés à la file d’envoi, puis la zone est vidée. */
  protected onPicked(files: File[]): void {
    if (files.length) {
      this.picker().clear();
      this.add(files);
    }
  }

  /** Fichiers refusés par la zone (type ou taille) : listés avec les envois, en erreur. */
  protected onRejected(rejections: UiFileRejection[]): void {
    this.uploads.update((u) => [
      ...u,
      ...rejections.map((r): Upload => ({
        name: r.file.name,
        status: 'erreur',
        error: r.message,
      })),
    ]);
    this.picker().clear();
  }

  protected add(files: File[]): void {
    const category = this.category();
    const start = this.uploads().length;
    this.uploads.update((u) => [
      ...u,
      ...files.map((f): Upload => ({ name: f.name, status: 'envoi' })),
    ]);
    from(files.map((file, i) => ({ file, index: start + i })))
      .pipe(
        mergeMap(({ file, index }) => {
          const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
          if (!EXTENSIONS.includes(extension) || file.size > MAX_SIZE) {
            this.setUpload(index, 'erreur', 'Format non accepté ou plus de 30 Mo.');
            return of(null);
          }
          return this.api.uploadResource(file, category).pipe(
            tap((resource) => {
              this.setUpload(index, 'ok');
              this.resources.update((list) => [...list, resource]);
            }),
            catchError((e: unknown) => {
              this.setUpload(index, 'erreur', apiErrorMessage(e, 'Envoi impossible.'));
              return of(null);
            }),
          );
        }, 3),
      )
      .subscribe();
  }

  protected save(r: AdminResource): void {
    if (this.form.invalid) {
      return;
    }
    const value = this.form.getRawValue();
    const position = Number(value.position);
    this.error.set(null);
    this.pending.set(true);
    this.api
      .updateResource(r.id, {
        title: value.title,
        category: value.category === 'social' ? 'social' : 'graphics',
        description: value.description,
        position: value.position !== '' && Number.isFinite(position) ? position : 0,
        published: value.published,
      })
      .subscribe({
        next: (updated) => {
          this.pending.set(false);
          this.resources.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
          this.editing.set(null);
          this.saved.set(updated.id);
        },
        error: (e: unknown) => {
          this.pending.set(false);
          this.error.set(apiErrorMessage(e));
        },
      });
  }

  protected edit(r: AdminResource): void {
    this.saved.set(null);
    this.error.set(null);
    this.form.reset({
      title: r.title,
      category: r.category,
      description: r.description,
      position: r.position,
      published: r.published,
    });
    this.editing.set(r.id);
  }

  protected remove(r: AdminResource): void {
    if (confirm(`Supprimer « ${r.title} » ?`)) {
      this.api
        .deleteResource(r.id)
        .subscribe(() => this.resources.update((list) => list.filter((i) => i.id !== r.id)));
    }
  }

  protected size(bytes: number): string {
    return bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
      : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
  }

  private setUpload(index: number, status: Upload['status'], error?: string): void {
    this.uploads.update((u) =>
      u.map((item, i) => (i === index ? { ...item, status, error } : item)),
    );
  }

  private load(): void {
    this.api.resources().subscribe((items) => this.resources.set(items));
  }
}
