import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { UiGalleryItem, UiMediaGallery } from 'ic-angular-uikit';
import { GalleryImage } from '../core/api/models';

/**
 * Galerie de photos du clan : ui-media-gallery de l'UiKit (vignettes chargées à l'approche, visionneuse
 * plein écran au clavier, bande de miniatures).
 */
@Component({
  selector: 'app-gallery-grid',
  imports: [UiMediaGallery],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-media-gallery
    [items]="items()"
    layout="masonry"
    [captions]="true"
    [ariaLabel]="label()"
  />`,
})
export class GalleryGrid {
  readonly images = input.required<readonly GalleryImage[]>();
  readonly label = input('Photos du clan');

  protected readonly items = computed<UiGalleryItem[]>(() =>
    this.images().map((image) => ({
      src: image.url,
      alt: image.caption || 'Photo du clan',
      caption: image.caption || undefined,
      width: image.width,
      height: image.height,
    })),
  );
}
