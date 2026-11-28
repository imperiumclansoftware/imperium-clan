import { ClanRank } from '../ranks';
import { BranchCode } from '../branches';

/** Miroir de backend/src/Api/Presenter.php. */
export interface Member {
  readonly id: string;
  readonly pseudo: string;
  readonly title: string | null;
  readonly bio: string | null;
  readonly branches: readonly BranchCode[];
  readonly avatarUrl: string | null;
  /** Grade du règlement, attribué dans l'administration du portail */
  readonly rank: ClanRank;
}

export interface AdminMember extends Member {
  readonly syncedAt: string;
}

export interface Tool {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly description: string;
  readonly branches: readonly BranchCode[];
}

export interface AdminTool extends Tool {
  readonly position: number;
  readonly published: boolean;
}

/** Icône d'un lien du pied de page : logo d'une application du clan ou icône Lucide. */
export type FooterIcon =
  | 'conclave'
  | 'avenger'
  | 'globe'
  | 'external-link'
  | 'message-circle'
  | 'mail'
  | 'book-open'
  | 'calendar'
  | 'users'
  | 'heart'
  | 'shield';

export interface FooterLink {
  readonly id: string;
  readonly label: string;
  /** Adresse https, ou page du site commençant par « / » */
  readonly url: string;
  readonly icon: FooterIcon | null;
}

export interface AdminFooterLink extends FooterLink {
  readonly position: number;
  readonly published: boolean;
}

export interface FooterLinkInput {
  label: string;
  url: string;
  icon: FooterIcon | null;
  position: number;
  published: boolean;
}

export interface ClanPage {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  /** Texte riche (HTML nettoyé) ; un ancien texte arrive converti. */
  readonly content: RichHtml;
}

export interface AdminClanPage extends ClanPage {
  readonly position: number;
  readonly published: boolean;
}

export interface NewsSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly author: string;
  readonly branches: readonly BranchCode[];
  readonly publishedAt: string | null;
  readonly coverUrl: string | null;
}

export interface News extends NewsSummary {
  readonly content: RichHtml;
}

/**
 * Texte riche du site : HTML produit par ui-rich-text-editor, nettoyé par le serveur (App\News\RichText,
 * HtmlSanitizer) et affiché avec ui-rich-text (jamais innerHTML). Chaîne vide : aucun texte.
 */
export type RichHtml = string;

export interface GalleryImage {
  readonly id: string;
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly caption: string;
  readonly createdAt: string;
  /** Administration uniquement : événement de rattachement (null = hors événement). */
  readonly eventId?: string | null;
}

export interface GalleryEvent {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  /** Date de l'événement, AAAA-MM-JJ. */
  readonly date: string;
  /** Texte riche (HTML nettoyé), éventuellement vide. */
  readonly description: RichHtml;
  readonly branches: readonly BranchCode[];
  readonly imageCount: number;
  readonly coverUrl: string | null;
}

export interface AdminGalleryEvent extends GalleryEvent {
  readonly published: boolean;
  readonly coverImageId: string | null;
}

export interface GalleryEventDetail extends GalleryEvent {
  readonly images: GalleryImage[];
}

export interface GalleryEventInput {
  title: string;
  date: string;
  description: RichHtml;
  branches: BranchCode[];
  published: boolean;
  coverImageId: string | null;
}

export type JoinRequestStatus = 'new' | 'accepted' | 'rejected';

export interface JoinRequest {
  readonly id: string;
  readonly pseudo: string;
  readonly email: string;
  readonly discord: string | null;
  readonly message: string;
  readonly branches: readonly BranchCode[];
  readonly status: JoinRequestStatus;
  readonly createdAt: string;
  readonly decidedAt: string | null;
}

export interface Items<T> {
  readonly items: T[];
}

export interface ToolInput {
  name: string;
  url: string;
  description: string;
  branches: BranchCode[];
  position: number;
  published: boolean;
}

export interface ClanPageInput {
  slug: string;
  title: string;
  content: RichHtml;
  position: number;
  published: boolean;
}

export interface NewsInput {
  title: string;
  excerpt: string;
  content: RichHtml;
  branches: BranchCode[];
  publishedAt: string | null;
}

export interface JoinRequestInput {
  pseudo: string;
  email: string;
  discord: string | null;
  message: string;
  branches: BranchCode[];
  consent: boolean;
  website: string;
}

export type ResourceCategory = 'graphics' | 'social';

export interface Resource {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: ResourceCategory;
  readonly format: string;
  readonly size: number;
  readonly downloadUrl: string;
  readonly previewUrl: string | null;
}

export interface AdminResource extends Resource {
  readonly position: number;
  readonly published: boolean;
}

export interface ResourceInput {
  title: string;
  category: ResourceCategory;
  description: string;
  position: number;
  published: boolean;
}

export interface BranchProfile {
  readonly code: BranchCode;
  readonly name: string;
  readonly short: string;
  readonly intro: string;
  /** Présentation (texte riche), affichée sous l'accroche dans la zone de la branche. */
  readonly content: RichHtml;
}

/** Compte du portail (Administration → Comptes) */
export interface AdminAccount {
  readonly id: string;
  readonly displayName: string;
  /** null pour un compte connecté avec Conclave */
  readonly email: string | null;
  readonly conclave: boolean;
  /** Relié à une fiche membre Conclave */
  readonly linked: boolean;
  readonly avatarUrl: string | null;
  readonly admin: boolean;
  readonly editor: boolean;
  readonly lastLoginAt: string | null;
}
