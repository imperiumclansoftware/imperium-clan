<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\FooterLinkRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

/**
 * Lien du pied de page du site public (Conclave, Avenger…), géré dans l'administration. Le lien vers
 * l'administration n'en fait pas partie : il reste toujours affiché.
 */
#[ORM\Entity(repositoryClass: FooterLinkRepository::class)]
class FooterLink
{
    /** Icônes proposées : logos des applications du clan (brand/apps) ou icônes Lucide. */
    public const array ICONS = ['conclave', 'avenger', 'globe', 'external-link', 'message-circle', 'mail', 'book-open', 'calendar', 'users', 'heart', 'shield'];

    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME, unique: true)]
    private Uuid $id;

    public function __construct(
        #[ORM\Column(length: 60)]
        private string $label,
        #[ORM\Column(length: 255)]
        private string $url,
        #[ORM\Column(length: 30, nullable: true)]
        private ?string $icon = null,
        #[ORM\Column]
        private int $position = 0,
        #[ORM\Column]
        private bool $published = true,
    ) {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getLabel(): string
    {
        return $this->label;
    }

    public function getUrl(): string
    {
        return $this->url;
    }

    public function getIcon(): ?string
    {
        return $this->icon;
    }

    public function getPosition(): int
    {
        return $this->position;
    }

    public function isPublished(): bool
    {
        return $this->published;
    }

    public function update(string $label, string $url, ?string $icon, int $position, bool $published): void
    {
        $this->label = $label;
        $this->url = $url;
        $this->icon = $icon;
        $this->position = $position;
        $this->published = $published;
    }
}
