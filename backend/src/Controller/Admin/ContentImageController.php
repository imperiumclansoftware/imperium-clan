<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Api\Presenter;
use App\Media\ImageStorage;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mime\MimeTypes;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Images insérées dans les textes riches (actualités, présentation, branches, événements). Stockées comme
 * les autres images (MIME réel, nom UUID v4, hors de public/), puis référencées par le texte : seules
 * ces URL sont acceptées par App\News\RichText.
 */
#[Route('/api/admin/content-images')]
#[IsGranted('ROLE_EDITOR')]
final class ContentImageController extends AdminController
{
    public function __construct(private readonly ImageStorage $storage)
    {
    }

    /** Bibliothèque des images déjà envoyées (UiFileListing de ui-rich-text-editor, un seul dossier). */
    #[Route('', name: 'admin_content_image_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        return $this->json([
            'items' => array_map(fn (array $f): array => $this->entry($f), $this->storage->list('content')),
            'path' => [['id' => null, 'name' => 'Images des textes']],
        ]);
    }

    #[Route('', name: 'admin_content_image_upload', methods: ['POST'])]
    public function upload(Request $request): JsonResponse
    {
        $file = $this->uploadedImage($request);
        if (null === $file) {
            return $this->problem('Envoie une image JPEG, PNG ou WebP de 8 Mo maximum.');
        }
        try {
            $stored = $this->storage->store($file, 'content');
        } catch (\InvalidArgumentException $e) {
            return $this->problem($e->getMessage());
        }

        $path = (string) $this->storage->path('content', $stored['file']);
        $mime = MimeTypes::getDefault()->guessMimeType($path) ?? 'image/jpeg';

        return $this->json($this->entry([
            'file' => $stored['file'],
            'size' => (int) filesize($path),
            'modifiedAt' => time(),
            'width' => $stored['width'],
            'height' => $stored['height'],
            'mime' => $mime,
        ]), Response::HTTP_CREATED);
    }

    /**
     * Élément UiFileEntry : l'identifiant est le nom stocké (UUID.ext), jamais un chemin du disque.
     *
     * @param array{file: string, size: int, modifiedAt: int, width: int, height: int, mime: string} $f
     *
     * @return array<string, mixed>
     */
    private function entry(array $f): array
    {
        $url = (string) Presenter::media('content', $f['file']);

        return [
            'id' => $f['file'],
            'name' => $f['file'],
            'kind' => 'file',
            'mimeType' => $f['mime'],
            'size' => $f['size'],
            'modifiedAt' => date(\DATE_ATOM, $f['modifiedAt']),
            'url' => $url,
            'thumbnailUrl' => $url,
            'width' => $f['width'],
            'height' => $f['height'],
        ];
    }
}
