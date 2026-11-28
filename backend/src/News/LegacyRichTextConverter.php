<?php

declare(strict_types=1);

namespace App\News;

use Doctrine\DBAL\Connection;

/**
 * Convertit une fois pour toutes les anciens textes riches enregistrés (document JSON de l'éditeur Tiptap ou
 * texte simple) en HTML. Lancé au démarrage par app:content:init ; sans effet sur un texte déjà en HTML.
 * La conversion échappe tout le texte et ne produit que des éléments de la liste blanche (RichText::toHtml).
 */
final readonly class LegacyRichTextConverter
{
    /** Table => colonne du texte riche. */
    private const array COLUMNS = [
        'news_article' => 'body',
        'clan_page' => 'body',
        'branch_profile' => 'body',
        'gallery_event' => 'description',
    ];

    public function __construct(private Connection $connection)
    {
    }

    /** @return int nombre de textes convertis */
    public function convert(): int
    {
        $converted = 0;
        foreach (self::COLUMNS as $table => $column) {
            $rows = $this->connection->fetchAllAssociative(\sprintf('SELECT id, %s AS text FROM %s', $column, $table));
            foreach ($rows as $row) {
                $text = $row['text'];
                if (!\is_string($text)) {
                    continue;
                }
                $html = RichText::toHtml($text);
                if ($html !== $text) {
                    $this->connection->update($table, [$column => $html], ['id' => $row['id']]);
                    ++$converted;
                }
            }
        }

        return $converted;
    }
}
