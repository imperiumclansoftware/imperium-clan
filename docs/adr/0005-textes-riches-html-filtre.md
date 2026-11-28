# ADR 0005 — Textes riches en HTML filtré (éditeur IC Angular UiKit)

- Statut : accepté — portail 0.3.0
- Date : 2026-11-28
- Remplace : le stockage des textes riches en JSON Tiptap (portail 0.1.x–0.2.x)

## Contexte
Les textes riches du site (actualités, sections de la présentation, présentation des branches, description des
événements de la galerie) étaient saisis avec Tiptap et stockés en **document JSON**. Le serveur reconstruisait le
document par liste blanche et Angular le rendait avec des templates : aucun HTML n'était jamais interprété.

Le portail adopte IC Angular UiKit sur tout le site. Son éditeur `ui-rich-text-editor` produit du **HTML**, et son
composant `ui-rich-text` affiche du HTML. La guideline sécurité de l'équipe recommande d'éviter le HTML saisi par
les utilisateurs et, à défaut, de le nettoyer côté serveur.

## Décision
1. **Stockage en HTML filtré.** Le HTML reçu de l'éditeur est nettoyé par le serveur avant tout enregistrement
   (`App\News\RichText::clean`) :
   - HtmlSanitizer de Symfony (`app.rich_text_sanitizer`, `config/packages/html_sanitizer.yaml`), action par défaut
     `drop`, éléments autorisés : `p`, `h2`–`h4`, `blockquote`, `pre`, listes, `hr`, `br`, `strong`/`b`, `em`/`i`,
     `u`, `s`, `code`, `a[href]`, `figure`, `figcaption`, `img[src alt width height]` ; liens `http`, `https`,
     `mailto` ou relatifs, avec `rel="noopener noreferrer nofollow ugc"` imposé ;
   - puis un filtre propre au portail : une image n'est gardée que si son adresse est une image envoyée sur le
     site (`api/media/content/{uuid}.{jpg|png|webp}`), et une figure sans image est retirée (le HtmlSanitizer
     accepte les adresses relatives au protocole `//hôte/…` et garde un `<img>` sans `src`) ;
   - texte visible limité à 60 000 caractères ; une actualité ne peut pas être vide.
2. **Affichage** par `ui-rich-text`, qui nettoie une seconde fois côté navigateur et reconstruit le contenu élément
   par élément (pas d'innerHTML). Aucune politique Trusted Types supplémentaire : `ProseMirrorClipboard` est
   retirée de la CSP.
3. **Images** : bibliothèque des images des textes (`GET /api/admin/content-images`, liste `UiFileListing`) et envoi
   (`POST`, réponse `UiFileEntry`), réservés aux éditeurs. L'identifiant d'un élément est le nom stocké (UUID),
   jamais un chemin du disque. Pas de suppression depuis l'éditeur : une image peut servir à plusieurs textes.
4. **Anciens contenus** : convertis en HTML au démarrage par `app:content:init` (`LegacyRichTextConverter`, sans
   effet sur un texte déjà converti). La conversion échappe tout le texte et ne produit que des éléments de la liste
   blanche. La lecture convertit aussi à la volée (`RichText::toHtml`) si une base n'a pas encore été convertie.

## Conséquences
- Écart assumé avec la recommandation « pas de HTML utilisateur », documenté dans le README (section Sécurité) et
  compensé par la double liste blanche (serveur à l'enregistrement, navigateur à l'affichage).
- Les tests couvrent les contournements connus : `javascript:`, `data:`, gestionnaires d'évènements, `style`,
  `script`, `iframe`, images extérieures ou relatives au protocole, `../` dans l'adresse.
- Revenir en arrière impose une conversion HTML → JSON ; aucune n'est prévue.
