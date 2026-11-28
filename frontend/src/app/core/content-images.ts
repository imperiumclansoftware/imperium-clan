import { inject, Injectable } from '@angular/core';
import { UiFileSource, UiRichTextBlock, UiRichTextMediaPolicy } from 'ic-angular-uikit';
import { AdminApi } from './api/admin-api';

/** Images des textes riches : uniquement celles envoyées sur le site (même règle que App\News\RichText::IMAGE_SRC). */
export const CONTENT_IMAGE_SRC = /^api\/media\/content\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Médias acceptés dans les textes du site (éditeur et affichage). */
export const SITE_MEDIA: UiRichTextMediaPolicy = { allowUrl: (url) => CONTENT_IMAGE_SRC.test(url) };

/** Blocs proposés par l'éditeur (le serveur accepte aussi h4 et pre, jamais h1 : le titre de la page). */
export const SITE_BLOCKS: readonly UiRichTextBlock[] = ['p', 'h2', 'h3', 'blockquote'];

/** Types et taille des images envoyées (vérifiés à nouveau par le serveur : MIME réel, 8 Mo). */
export const CONTENT_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
export const CONTENT_IMAGE_MAX = '8 Mo';

/**
 * Bibliothèque des images des textes pour ui-rich-text-editor : un seul dossier, lecture et envoi.
 * Pas de suppression : une image peut être utilisée par plusieurs textes.
 */
@Injectable({ providedIn: 'root' })
export class ContentImages implements UiFileSource {
  private readonly api = inject(AdminApi);

  list() {
    return this.api.contentImages();
  }

  upload(_folderId: string | null, file: File) {
    return this.api.uploadContentImage(file);
  }
}
