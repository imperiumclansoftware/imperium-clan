import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicApi } from '../../core/api/public-api';
import { UiBadge, UiCard, UiCardHeader, UiCardMedia, UiImage } from 'ic-angular-uikit';
import { PageHeader } from '../../shared/page-header';
import { SectionTitle } from '../../shared/section-title';
import { BranchPills } from '../../shared/branch-pills';
import { GalleryGrid } from '../../shared/gallery-grid';
import { remote } from '../../shared/remote';
import { Status } from '../../shared/status';

@Component({
  selector: 'app-gallery',
  imports: [
    RouterLink,
    DatePipe,
    UiCard,
    UiCardMedia,
    UiCardHeader,
    UiImage,
    UiBadge,
    PageHeader,
    SectionTitle,
    BranchPills,
    GalleryGrid,
    Status,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <app-page-header eyebrow="Galerie" heading="Les heures du clan" />

      @let ev = events();
      @let im = images();
      @if (ev.state === 'ok' && ev.value.length) {
        <section class="section" aria-labelledby="titre-evenements">
          <app-section-title id="titre-evenements" eyebrow="Albums" heading="Événements" />
          <ul class="grille-l liste" role="list">
            @for (e of ev.value; track e.id) {
              <li>
                <a class="lien-carte" [routerLink]="['/galerie', e.slug]">
                  <ui-card [interactive]="true" class="evenement">
                    <div uiCardMedia class="couverture">
                      @if (e.coverUrl) {
                        <ui-image [src]="e.coverUrl" alt="" ratio="16/9" />
                      }
                      <ui-badge
                        class="nombre"
                        tone="neutral"
                        appearance="solid"
                        icon="lucide:images"
                        >{{ e.imageCount }} photo{{ e.imageCount > 1 ? 's' : '' }}</ui-badge
                      >
                    </div>
                    <header uiCardHeader>
                      <p class="libelle">
                        <time [attr.datetime]="e.date">{{ e.date | date: 'd MMMM y' }}</time>
                      </p>
                      <h3>{{ e.title }}</h3>
                    </header>
                    @if (e.branches.length) {
                      <app-branch-pills [branches]="e.branches" />
                    }
                  </ui-card>
                </a>
              </li>
            }
          </ul>
        </section>
      }

      @if (im.state === 'ok' && im.value.length) {
        <section class="section" aria-labelledby="titre-images">
          <app-section-title
            id="titre-images"
            eyebrow="Photos"
            [heading]="ev.state === 'ok' && ev.value.length ? 'Autres images' : 'Images'"
          />
          <app-gallery-grid [images]="im.value" />
        </section>
      }

      <app-status
        [state]="
          ev.state === 'error' || im.state === 'error'
            ? 'error'
            : ev.state === 'loading' || im.state === 'loading'
              ? 'loading'
              : 'ok'
        "
        [empty]="ev.state === 'ok' && im.state === 'ok' && !ev.value.length && !im.value.length"
        emptyText="La galerie est encore vide."
      />
    </div>
  `,
  styles: `
    .liste {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .lien-carte {
      display: block;
      height: 100%;
      text-decoration: none;
      color: inherit;
      border-radius: var(--ui-radius-lg);
    }
    .evenement {
      height: 100%;
    }
    .couverture {
      position: relative;
      aspect-ratio: 16 / 9;
      background: var(--ui-color-surface-sunken);
    }
    .nombre {
      position: absolute;
      right: var(--imp-e-3);
      bottom: var(--imp-e-3);
    }
  `,
})
export class Gallery {
  private readonly api = inject(PublicApi);
  protected readonly events = remote(this.api.galleryEvents());
  protected readonly images = remote(this.api.gallery());
}
