<?php

declare(strict_types=1);

namespace App\News;

use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerInterface;

/**
 * Texte riche du site (actualités, présentation du clan, branches, événements de la galerie) : HTML produit par
 * l'éditeur ui-rich-text-editor d'IC Angular UiKit et NETTOYÉ À NOUVEAU ici avant enregistrement
 * (HtmlSanitizer « app.rich_text_sanitizer », même liste blanche que l'éditeur). Les images ne peuvent être que
 * celles envoyées sur le site (api/media/content/…). Le front affiche ce HTML avec ui-rich-text, sans innerHTML.
 *
 * Lecture : les anciens contenus (document JSON de l'éditeur Tiptap, ou texte simple) sont convertis en HTML.
 */
final readonly class RichText
{
    /** Images des textes : uniquement celles envoyées sur le site (ContentImageController). */
    public const string IMAGE_SRC = '#^api/media/content/[0-9a-f-]{36}\.(jpg|png|webp)$#';
    private const int MAX_TEXT = 60000;

    public function __construct(
        #[Target('app.rich_text_sanitizer')]
        private HtmlSanitizerInterface $sanitizer,
    ) {
    }

    /**
     * HTML reçu de l'éditeur → HTML propre à enregistrer.
     *
     * @throws \InvalidArgumentException texte trop long
     */
    public function clean(string $html): string
    {
        $clean = self::keepSiteImages($this->sanitizer->sanitize($html));
        // Paragraphes vides en fin de texte (laissés par l'éditeur)
        $clean = trim((string) preg_replace('#(?:<p>\s*(?:<br\s*/?>)?\s*</p>\s*)+$#', '', $clean));
        if (mb_strlen(self::plainText($clean)) > self::MAX_TEXT) {
            throw new \InvalidArgumentException('Texte trop long.');
        }

        return $clean;
    }

    /** Vide : ni texte ni image. */
    public static function isEmpty(string $html): bool
    {
        return '' === trim(self::plainText($html)) && !str_contains($html, '<img');
    }

    /** Texte visible (pour les longueurs et le contrôle « vide »). */
    public static function plainText(string $html): string
    {
        $spaced = (string) preg_replace('#<br\s*/?>|</(?:p|li|h[2-4]|blockquote|pre|figcaption)>#i', ' $0', $html);

        return trim(html_entity_decode(strip_tags($spaced), \ENT_QUOTES | \ENT_HTML5, 'UTF-8'));
    }

    /**
     * Contenu stocké → HTML à afficher. HTML enregistré (déjà nettoyé) : tel quel. Ancien document JSON de
     * l'éditeur Tiptap ou ancien texte simple : converti (échappé, éléments de la liste blanche seulement).
     */
    public static function toHtml(string $stored): string
    {
        $trimmed = ltrim($stored);
        if ('' === $trimmed) {
            return '';
        }
        if (str_starts_with($trimmed, '{')) {
            $doc = json_decode($trimmed, true);
            if (\is_array($doc) && 'doc' === ($doc['type'] ?? null)) {
                return self::nodes(\is_array($doc['content'] ?? null) ? $doc['content'] : [], 0);
            }
        }
        if (str_starts_with($trimmed, '<')) {
            return $stored;
        }

        return self::fromPlainText($stored);
    }

    /** Texte simple → paragraphes (lignes vides) et retours à la ligne. */
    public static function fromPlainText(string $text): string
    {
        $html = '';
        foreach (preg_split('/\R\s*\R/u', trim($text)) ?: [] as $paragraph) {
            $lines = array_map(static fn (string $l): string => self::e($l), preg_split('/\R/u', trim($paragraph)) ?: []);
            if ('' !== trim(implode('', $lines))) {
                $html .= '<p>'.implode('<br>', $lines).'</p>';
            }
        }

        return $html;
    }

    /** Retire toute image dont l'adresse n'est pas une image du site, puis les figures restées sans image. */
    private static function keepSiteImages(string $html): string
    {
        $html = (string) preg_replace_callback('#<img\b[^>]*>#i', static function (array $m): string {
            return preg_match('#\bsrc="([^"]*)"#', $m[0], $src) && preg_match(self::IMAGE_SRC, html_entity_decode($src[1])) ? $m[0] : '';
        }, $html);

        return (string) preg_replace('#<figure>(?:(?!<img\b).)*?</figure>#is', '', $html);
    }

    // ---- Conversion des anciens documents JSON (Tiptap) ----

    /** @param array<mixed> $nodes */
    private static function nodes(array $nodes, int $depth): string
    {
        if ($depth > 12) {
            return '';
        }
        $html = '';
        foreach ($nodes as $node) {
            if (\is_array($node)) {
                $html .= self::node($node, $depth);
            }
        }

        return $html;
    }

    /** @param array<mixed> $node */
    private static function node(array $node, int $depth): string
    {
        $children = \is_array($node['content'] ?? null) ? $node['content'] : [];
        $attrs = \is_array($node['attrs'] ?? null) ? $node['attrs'] : [];

        return match ($node['type'] ?? null) {
            'paragraph' => '<p>'.self::nodes($children, $depth + 1).'</p>',
            'heading' => 3 === ($attrs['level'] ?? null) ? '<h3>'.self::nodes($children, $depth + 1).'</h3>' : '<h2>'.self::nodes($children, $depth + 1).'</h2>',
            'bulletList' => '<ul>'.self::nodes($children, $depth + 1).'</ul>',
            'orderedList' => '<ol>'.self::nodes($children, $depth + 1).'</ol>',
            'listItem' => '<li>'.self::nodes($children, $depth + 1).'</li>',
            'blockquote' => '<blockquote>'.self::nodes($children, $depth + 1).'</blockquote>',
            'horizontalRule' => '<hr>',
            'hardBreak' => '<br>',
            'image' => \is_string($attrs['src'] ?? null) && preg_match(self::IMAGE_SRC, $attrs['src'])
                ? '<figure><img src="'.self::e($attrs['src']).'" alt="'.self::e(\is_string($attrs['alt'] ?? null) ? $attrs['alt'] : '').'"></figure>'
                : '',
            'text' => self::text($node),
            default => '',
        };
    }

    /** @param array<mixed> $node */
    private static function text(array $node): string
    {
        $html = self::e(\is_string($node['text'] ?? null) ? $node['text'] : '');
        foreach (array_reverse(\is_array($node['marks'] ?? null) ? $node['marks'] : []) as $mark) {
            if (!\is_array($mark)) {
                continue;
            }
            $html = match ($mark['type'] ?? null) {
                'bold' => '<strong>'.$html.'</strong>',
                'italic' => '<em>'.$html.'</em>',
                'underline' => '<u>'.$html.'</u>',
                'strike' => '<s>'.$html.'</s>',
                'link' => self::link($mark, $html),
                default => $html,
            };
        }

        return $html;
    }

    /** @param array<mixed> $mark */
    private static function link(array $mark, string $html): string
    {
        $href = \is_array($mark['attrs'] ?? null) ? ($mark['attrs']['href'] ?? null) : null;
        if (!\is_string($href) || !preg_match('#^(https?://|mailto:)[^\s<>"]+$#i', $href)) {
            return $html;
        }

        return '<a href="'.self::e($href).'" rel="noopener noreferrer nofollow ugc">'.$html.'</a>';
    }

    private static function e(string $value): string
    {
        return htmlspecialchars($value, \ENT_QUOTES | \ENT_HTML5, 'UTF-8');
    }
}
