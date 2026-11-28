import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { News } from '../../core/api/models';
import { PublicApi } from '../../core/api/public-api';
import { UiAlert, UiButton, UiFeedPost, UiLoader } from 'ic-angular-uikit';
import { uikitBranches } from '../../core/branches';
import { PageHeader } from '../../shared/page-header';
import { NewsIllustration } from '../../shared/news-illustration';
import { RichText } from '../../shared/rich-text';

type State =
  { state: 'loading' } | { state: 'missing' } | { state: 'error' } | { state: 'ok'; value: News };

@Component({
  selector: 'app-news-detail',
  imports: [
    RouterLink,
    UiButton,
    UiLoader,
    UiAlert,
    UiFeedPost,
    PageHeader,
    NewsIllustration,
    RichText,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteneur etroit">
      <a
        uiButton
        variant="ghost"
        size="sm"
        icon="lucide:arrow-left"
        routerLink="/actualites"
        class="retour"
        >Toutes les actualités</a
      >
      @let a = article();
      @if (a.state === 'loading') {
        <ui-loader label="Chargement de l’actualité…" [delay]="200" />
      } @else if (a.state === 'missing') {
        <app-page-header heading="Actualité introuvable" lead="Elle a peut-être été retirée." />
      } @else if (a.state === 'error') {
        <ui-alert tone="danger" [autoHide]="false">
          Impossible de charger cette actualité pour le moment.
        </ui-alert>
      } @else {
        <ui-feed-post
          class="article"
          kind="announcement"
          [author]="a.value.author"
          [date]="a.value.publishedAt ?? undefined"
          [heading]="a.value.title"
          [headingLevel]="1"
          [branches]="uikit(a.value.branches)"
        >
          <app-news-illustration
            uiPostMedia
            [src]="a.value.coverUrl"
            [branches]="a.value.branches"
            [lazy]="false"
            [large]="true"
          />
          <p class="chapo">{{ a.value.excerpt }}</p>
          <app-rich-text [html]="a.value.content" />
        </ui-feed-post>
      }
    </div>
  `,
  styles: `
    .etroit {
      max-width: 860px;
      padding-top: var(--imp-e-6);
      display: grid;
      gap: var(--imp-e-4);
    }
    .retour {
      justify-self: start;
    }
    .chapo {
      font-size: var(--imp-taille-l);
      color: var(--imp-gris-sombre);
      margin-bottom: var(--imp-e-4);
    }
  `,
})
export class NewsDetail {
  private readonly api = inject(PublicApi);
  readonly slug = input.required<string>();
  protected readonly uikit = uikitBranches;

  private readonly state = toSignal(
    toObservable(this.slug).pipe(
      switchMap((slug) =>
        this.api.article(slug).pipe(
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
  protected readonly article = computed(() => this.state());
}
