<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\News\RichText;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Contracts\Service\Attribute\Required;

/** Outils communs aux contrôleurs d'administration. */
abstract class AdminController extends AbstractController
{
    private RichText $richText;

    #[Required]
    public function setRichText(RichText $richText): void
    {
        $this->richText = $richText;
    }

    protected function problem(string $detail, int $status = 400): JsonResponse
    {
        return $this->json(['detail' => $detail], $status);
    }

    /**
     * HTML saisi dans l'éditeur, nettoyé (liste blanche) ; réponse 422 si invalide.
     */
    protected function richText(string $html): string|JsonResponse
    {
        try {
            return $this->richText->clean($html);
        } catch (\InvalidArgumentException $e) {
            return $this->problem($e->getMessage(), 422);
        }
    }

    /** Fichier envoyé valide et de taille acceptable, sinon null (le MIME réel est vérifié par ImageStorage). */
    protected function uploadedImage(Request $request): ?UploadedFile
    {
        $file = $request->files->get('file');
        if (!$file instanceof UploadedFile || !$file->isValid() || $file->getSize() > 8 * 1024 * 1024) {
            return null;
        }

        return $file;
    }
}
