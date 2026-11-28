import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { GalleryEventDetail } from '../../core/api/models';
import { PublicApi } from '../../core/api/public-api';
import { UiAlert, UiButton, UiLoader } from 'ic-angular-uikit';
import { PageHeader } from '../../shared/page-header';
import { BranchPills } from '../../shared/branch-pills';
import { GalleryGrid } from '../../shared/gallery-grid';
import { RichText } from '../../shared/rich-text';
import { isRichEmpty } from '../../core/rich';

type State =
  | { state: 'loading' }
  | { state: 'missing' }
  | { state: 'error' }
  | { state: 'ok'; value: GalleryEventDetail };

@Component({
  selector: 'app-gallery-event',
  imports: [
    RouterLink,
    DatePipe,
    UiButton,
    UiLoader,
    UiAlert,
    PageHeader,
    BranchPills,
    GalleryGrid,
    RichText,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur">
      <a
        uiButton
        variant="ghost"
        size="sm"
        icon="lucide:arrow-left"
        routerLink="/galerie"
        class="retour"
        >Galerie</a
      >
      @let e = event();
      @if (e.state === 'loading') {
        <ui-loader label="Chargement de l’événement…" [delay]="200" />
      } @else if (e.state === 'missing') {
        <app-page-header heading="Événement introuvable" lead="Il a peut-être été retiré." />
      } @else if (e.state === 'error') {
        <ui-alert tone="danger" [autoHide]="false">
          Impossible de charger cet événement pour le moment.
        </ui-alert>
      } @else {
        <app-page-header
          [eyebrow]="
            (e.value.date | date: 'd MMMM y') +
            ' · ' +
            e.value.imageCount +
            ' photo' +
            (e.value.imageCount > 1 ? 's' : '')
          "
          [heading]="e.value.title"
        >
          @if (e.value.branches.length) {
            <app-branch-pills [branches]="e.value.branches" format="moyen" />
          }
        </app-page-header>
        @if (!isEmpty(e.value.description)) {
          <div class="description">
            <app-rich-text [html]="e.value.description" />
          </div>
        }
        @if (e.value.images.length) {
          <app-gallery-grid [images]="e.value.images" [label]="'Photos : ' + e.value.title" />
        } @else {
          <p class="secondaire">Les photos arrivent bientôt.</p>
        }
      }
    </div>
  `,
  styles: `
    .conteneur {
      padding-top: var(--imp-e-6);
      display: grid;
      gap: var(--imp-e-4);
    }
    .retour {
      justify-self: start;
    }
    .description {
      max-width: 68ch;
      margin-inline: auto;
      margin-bottom: var(--imp-e-5);
    }
  `,
})
export class GalleryEventPage {
  protected readonly isEmpty = isRichEmpty;
  private readonly api = inject(PublicApi);
  readonly slug = input.required<string>();

  protected readonly event = toSignal(
    toObservable(this.slug).pipe(
      switchMap((slug) =>
        this.api.galleryEvent(slug).pipe(
          map((value): State => ({ state: 'ok', value })),
          catchError((e: unknown) =>
            of<State>(
              e instanceof HttpErrorResponse && e.status === 404
                ? { state: 'missing' }
                : { state: 'error' },
            ),
          ),
          startWith<State>({ state: 'loading' }),
        ),
      ),
    ),
    { initialValue: { state: 'loading' } as State },
  );
}
