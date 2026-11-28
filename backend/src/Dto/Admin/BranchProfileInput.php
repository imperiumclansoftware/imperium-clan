<?php

declare(strict_types=1);

namespace App\Dto\Admin;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class BranchProfileInput
{
    public function __construct(
        #[Assert\NotBlank]
        #[Assert\Length(max: 300)]
        public string $intro,
        /** HTML de l'éditeur ui-rich-text-editor, nettoyé par App\News\RichText (HtmlSanitizer). */
        #[Assert\Length(max: 200000)]
        public string $content = '',
    ) {
    }
}
