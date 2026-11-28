import { richTextToPlainText } from 'ic-angular-uikit';
import { RichHtml } from './api/models';

/** Vrai si le texte riche n'a ni texte ni image (même règle que App\News\RichText::isEmpty). */
export function isRichEmpty(html: RichHtml | null | undefined): boolean {
  return !html || (richTextToPlainText(html).trim() === '' && !/<img\b/i.test(html));
}
