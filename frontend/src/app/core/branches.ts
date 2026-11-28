import { UiImperiumBranch } from 'ic-angular-uikit';

/**
 * Les quatre branches du clan. Ordre officiel : ICG, ICF, ICC, ICS. Couleurs : thème « imperium-dark »
 * d'IC Angular UiKit (jetons --ui-branch-*), branche UiKit correspondante dans `uikit`.
 */
export type BranchCode = 'ICG' | 'ICF' | 'ICC' | 'ICS';

export interface BranchInfo {
  readonly code: BranchCode;
  readonly name: string;
  readonly short: string;
  /** Couleur principale (fond sombre). Jamais seule : toujours accompagnée du sigle. */
  readonly color: string;
  /** Variante de la couleur pour du TEXTE sur fond sombre (contraste ≥ 4,5:1). */
  readonly textColor: string;
  /** Branche équivalente de l'UiKit (ui-branch-badge, ui-member-card…). */
  readonly uikit: UiImperiumBranch;
  /** Même couleur en hexadécimal, pour les attributs SVG (var() n'y est pas interprété). */
  readonly hex: string;
  readonly tagline: string;
  /** Arc du sceau, repère 200×200 (web/sceau.js). */
  readonly arc: string;
}

export const BRANCHES: readonly BranchInfo[] = [
  {
    code: 'ICG',
    name: 'Imperium Clan Gaming',
    short: 'Gaming',
    color: 'var(--ui-branch-joueurs)',
    textColor: 'var(--ui-branch-joueurs-text)',
    uikit: 'joueurs',
    hex: '#DC2626',
    tagline: 'Jouer ensemble, en compétition comme pour le plaisir.',
    arc: 'M17.27 85.42 A84 84 0 0 1 85.42 17.27',
  },
  {
    code: 'ICF',
    name: 'Imperium Clan FanDom',
    short: 'FanDom',
    color: 'var(--ui-branch-cine)',
    textColor: 'var(--ui-branch-cine-text)',
    uikit: 'cine',
    hex: '#A855F7',
    tagline: 'Regarder, partager et débattre : films, séries, univers.',
    arc: 'M114.58 17.27 A84 84 0 0 1 182.73 85.42',
  },
  {
    code: 'ICC',
    name: 'Imperium Clan Communication',
    short: 'Communication',
    color: 'var(--ui-branch-communicants)',
    textColor: 'var(--ui-branch-communicants-text)',
    uikit: 'communicants',
    hex: '#F59E0B',
    tagline: 'Raconter le clan : news, visuels et réseaux.',
    arc: 'M85.42 182.73 A84 84 0 0 1 17.27 114.58',
  },
  {
    code: 'ICS',
    name: 'Imperium Clan Software',
    short: 'Software',
    color: 'var(--ui-branch-developpeurs)',
    textColor: 'var(--ui-branch-developpeurs-text)',
    uikit: 'developpeurs',
    hex: '#10B981',
    tagline: 'Coder les outils du clan, en open source.',
    arc: 'M182.73 114.58 A84 84 0 0 1 114.58 182.73',
  },
];

export const BRANCH_CODES: readonly BranchCode[] = BRANCHES.map((b) => b.code);

/** Branches UiKit d'une liste de codes (pour ui-branch-badge, ui-member-card, ui-feed-post…). */
export function uikitBranches(codes: readonly BranchCode[]): UiImperiumBranch[] {
  return BRANCHES.filter((b) => codes.includes(b.code)).map((b) => b.uikit);
}

export function branchInfo(code: BranchCode): BranchInfo {
  const info = BRANCHES.find((b) => b.code === code);
  if (!info) {
    throw new Error(`Branche inconnue : ${code}`);
  }
  return info;
}
