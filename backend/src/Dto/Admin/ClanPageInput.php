<?php

declare(strict_types=1);

namespace App\Dto\Admin;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class ClanPageInput
{
    public function __construct(
        #[Assert\NotBlank]
        #[Assert\Length(max: 60)]
        #[Assert\Regex('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', message: 'Minuscules, chiffres et tirets uniquement.')]
        public string $slug,
        #[Assert\NotBlank]
        #[Assert\Length(max: 120)]
        public string $title,
        /** HTML de l'éditeur ui-rich-text-editor, nettoyé par App\News\RichText (HtmlSanitizer). */
        #[Assert\Length(max: 200000)]
        public string $content = '',
        #[Assert\Range(min: 0, max: 1000)]
        public int $position = 0,
        public bool $published = true,
    ) {
    }
}
