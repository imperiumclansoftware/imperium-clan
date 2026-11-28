import { ChangeDetectionStrategy, Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiRichTextEditor } from 'ic-angular-uikit';
import { RichHtml } from '../core/api/models';
import {
  CONTENT_IMAGE_ACCEPT,
  CONTENT_IMAGE_MAX,
  ContentImages,
  SITE_BLOCKS,
  SITE_MEDIA,
} from '../core/content-images';

/**
 * Éditeur des textes riches du site : ui-rich-text-editor de l'UiKit, réglé pour le portail (intertitres h2/h3,
 * citations, liens, images de la bibliothèque du site uniquement). Produit du HTML, que le serveur nettoie à nouveau
 * avant enregistrement (App\News\RichText). S'utilise comme un champ de formulaire (formControlName, ngModel).
 */
@Component({
  selector: 'app-rich-editor',
  imports: [UiRichTextEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichEditor), multi: true },
  ],
  template: `
    <ui-rich-text-editor
      [label]="label()"
      [placeholder]="placeholder()"
      [hint]="hint()"
      [required]="required()"
      [value]="value()"
      (valueChange)="change($event)"
      (focusChange)="$event || onTouched()"
      [disabled]="disabled()"
      [blocks]="blocks"
      [maxLength]="maxLength"
      [mediaSource]="images() ? source : undefined"
      [media]="images() ? media : false"
      [mediaAccept]="accept"
      [mediaMaxFileSize]="maxFile"
    />
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `,
})
export class RichEditor implements ControlValueAccessor {
  readonly label = input('Texte');
  readonly placeholder = input('Écris ton texte…');
  readonly hint = input<string>();
  readonly required = input(false);
  /** Insertion d'images (bibliothèque des images du site, envoi réservé aux éditeurs) */
  readonly images = input(true);

  protected readonly source = inject(ContentImages);
  protected readonly media = SITE_MEDIA;
  protected readonly blocks = SITE_BLOCKS;
  protected readonly accept = CONTENT_IMAGE_ACCEPT;
  protected readonly maxFile = CONTENT_IMAGE_MAX;
  /** Même limite que le serveur (texte visible). */
  protected readonly maxLength = 60000;

  protected readonly value = signal<RichHtml>('');
  protected readonly disabled = signal(false);
  private onChange: (value: RichHtml) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  writeValue(value: RichHtml | null): void {
    this.value.set(typeof value === 'string' ? value : '');
  }

  registerOnChange(fn: (value: RichHtml) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected change(html: string): void {
    this.value.set(html);
    this.onChange(html);
  }
}
