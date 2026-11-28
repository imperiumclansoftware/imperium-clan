<?php

declare(strict_types=1);

namespace App\Dto\Admin;

use App\Entity\FooterLink;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class FooterLinkInput
{
    /** Adresse https (nom de domaine avec extension), ou page du site (« /actualites »). */
    public const string URL_PATTERN = '#^(?:https://(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?\#][^\s<>"\\\\]*)?|/(?:[a-z0-9-]+(?:/[a-z0-9-]+)*)?)$#i';

    public function __construct(
        #[Assert\NotBlank(message: 'Donne un libellé au lien.')]
        #[Assert\Length(max: 60)]
        public string $label,
        #[Assert\NotBlank]
        #[Assert\Length(max: 255)]
        #[Assert\Regex(self::URL_PATTERN, message: 'Adresse https:// ou page du site commençant par « / ».')]
        public string $url,
        #[Assert\Choice(choices: FooterLink::ICONS)]
        public ?string $icon = null,
        #[Assert\Range(min: 0, max: 1000)]
        public int $position = 0,
        public bool $published = true,
    ) {
    }
}
