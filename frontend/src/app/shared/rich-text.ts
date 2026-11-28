import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiRichText } from 'ic-angular-uikit';
import { RichHtml } from '../core/api/models';
import { SITE_MEDIA } from '../core/content-images';

/**
 * Texte riche du site : ui-rich-text de l'UiKit, qui reconstruit le contenu élément par élément (aucun innerHTML)
 * après un second nettoyage côté navigateur. Seules les images envoyées sur le site sont affichées ; les liens
 * vers un autre site s'ouvrent dans un nouvel onglet sans transmettre l'origine.
 */
@Component({
  selector: 'app-rich-text',
  imports: [UiRichText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-rich-text
    [html]="html()"
    [media]="media"
    externalLinks="_blank"
    externalRel="noopener noreferrer nofollow ugc"
  />`,
  styles: `
    /* Intertitres du texte : sous le titre de la page (h1), sans le dépasser. */
    :host {
      display: block;
    }
    :host ::ng-deep :is(h2, h3, h4) {
      margin-block: 1.4em 0.5em;
      line-height: 1.25;
    }
    :host ::ng-deep h2 {
      font-size: clamp(1.15rem, 2vw, 1.35rem);
    }
    :host ::ng-deep h3 {
      font-size: 1.1rem;
    }
    :host ::ng-deep h4 {
      font-size: 1rem;
    }
  `,
})
export class RichText {
  readonly html = input<RichHtml | null>('');
  protected readonly media = SITE_MEDIA;
}
