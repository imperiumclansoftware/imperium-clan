<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\ClanPage;
use App\EventSubscriber\CsrfDoubleSubmitSubscriber;
use Symfony\Component\BrowserKit\Cookie;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Textes riches de tout le site (présentation, branches, événements) et images insérées dans les textes.
 */
final class SiteRichTextTest extends ApiTestCase
{
    public function testEditorUploadsAContentImageServedPublicly(): void
    {
        $this->client->loginUser($this->user('ROLE_EDITOR', 'editeur@example.test'));
        $this->upload($this->png());
        self::assertResponseStatusCodeSame(201);
        $entry = $this->json();
        $url = self::str($entry, 'url');
        self::assertMatchesRegularExpression('#^api/media/content/[0-9a-f-]{36}\.png$#', $url);
        // Élément UiFileEntry pour la bibliothèque de l'éditeur : identifiant = nom stocké, jamais un chemin
        self::assertSame(['file', 'image/png', 40, 30], [$entry['kind'], $entry['mimeType'], $entry['width'], $entry['height']]);
        self::assertSame(basename($url), $entry['id']);

        // Lisible sans compte (un visiteur lit la page), mis en cache longtemps (nom unique)
        $this->client->getCookieJar()->clear();
        $this->client->restart();
        $this->client->request('GET', '/'.$url);
        self::assertResponseIsSuccessful();
        self::assertStringContainsString('immutable', (string) $this->client->getResponse()->headers->get('Cache-Control'));
    }

    public function testEditorLibraryListsUploadedImagesNewestFirst(): void
    {
        $this->client->loginUser($this->user('ROLE_EDITOR', 'editeur@example.test'));
        $this->upload($this->png());
        $first = self::str($this->json(), 'id');
        $uploads = self::getContainer()->getParameter('app.uploads_dir');
        self::assertIsString($uploads);
        touch($uploads.'/content/'.$first, time() - 60);
        $this->upload($this->png());
        $second = self::str($this->json(), 'id');
        // Plus récente que toutes les autres images du dossier (envois du même instant par les autres tests)
        touch($uploads.'/content/'.$second, time() + 60);

        $this->client->request('GET', '/api/admin/content-images');
        $listing = $this->json();
        $ids = array_column((array) $listing['items'], 'id');
        self::assertSame($second, $ids[0] ?? null, 'la plus récente d’abord');
        self::assertContains($first, $ids);
        self::assertSame([['id' => null, 'name' => 'Images des textes']], $listing['path']);

        $this->client->loginUser($this->user('ROLE_MEMBER', 'membre@example.test'));
        $this->client->request('GET', '/api/admin/content-images');
        self::assertResponseStatusCodeSame(403);
    }

    public function testContentImageUploadIsForEditorsAndImagesOnly(): void
    {
        $this->client->loginUser($this->user('ROLE_MEMBER', 'membre@example.test'));
        $this->upload($this->png());
        self::assertResponseStatusCodeSame(403);

        $this->client->loginUser($this->user('ROLE_EDITOR', 'editeur@example.test'));
        $tmp = (string) tempnam(sys_get_temp_dir(), 'txt');
        file_put_contents($tmp, '<?php echo "pas une image";');
        $this->upload(new UploadedFile($tmp, 'image.png', 'image/png', test: true));
        self::assertResponseStatusCodeSame(400);
    }

    public function testClanPageStoresRichTextWithLinkAndImage(): void
    {
        $this->client->loginUser($this->user('ROLE_ADMIN', 'admin@example.test'));
        $this->upload($this->png());
        $image = self::str($this->json(), 'url');

        $this->send('POST', '/api/admin/pages', ['slug' => 'histoire', 'title' => 'Histoire', 'content' => '<p><a href="https://www.imperiumclan.fr">Conclave</a></p>'
            .'<figure><img src="'.$image.'" alt="Le clan"><figcaption>La LAN</figcaption></figure>'
            .'<figure><img src="https://evil.example/x.png"></figure>'
            .'<p><a href="javascript:alert(1)">piège</a></p>']);
        self::assertResponseStatusCodeSame(201);

        $this->client->request('GET', '/api/public/pages');
        self::assertSame(
            '<p><a href="https://www.imperiumclan.fr" rel="noopener noreferrer nofollow ugc">Conclave</a></p>'
            .'<figure><img src="'.$image.'" alt="Le clan" /><figcaption>La LAN</figcaption></figure>'
            .'<p><a rel="noopener noreferrer nofollow ugc">piège</a></p>',
            self::at($this->json(), 'items', 0, 'content'),
        );
    }

    public function testLegacyContentIsReadAsHtml(): void
    {
        $this->em->persist(new ClanPage('ancien', 'Ancien texte', "Premier paragraphe.\n\nSecond <paragraphe>.", 0, true));
        $this->em->persist(new ClanPage('tiptap', 'Ancien document', (string) json_encode(['type' => 'doc', 'content' => [
            ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Une '], ['type' => 'text', 'text' => 'belle', 'marks' => [['type' => 'bold']]]]],
        ]]), 1, true));
        $this->em->flush();

        $this->client->request('GET', '/api/public/pages');

        self::assertSame('<p>Premier paragraphe.</p><p>Second &lt;paragraphe&gt;.</p>', self::at($this->json(), 'items', 0, 'content'));
        self::assertSame('<p>Une <strong>belle</strong></p>', self::at($this->json(), 'items', 1, 'content'));
    }

    public function testGalleryEventDescriptionIsRichText(): void
    {
        $this->client->loginUser($this->user('ROLE_EDITOR', 'editeur@example.test'));
        $this->send('POST', '/api/admin/gallery/events', ['title' => 'LAN', 'date' => '2026-11-07', 'published' => true, 'description' => '<p>Une <strong>belle</strong> soirée<script>x</script></p>']);
        self::assertResponseStatusCodeSame(201);
        $slug = self::str($this->json(), 'slug');

        $this->client->request('GET', '/api/public/gallery/events/'.$slug);
        self::assertSame('<p>Une <strong>belle</strong> soirée</p>', self::at($this->json(), 'description'));
    }

    /** Valeur à un chemin dans une réponse JSON décodée (null si absente). */
    private static function at(mixed $data, string|int ...$path): mixed
    {
        foreach ($path as $key) {
            $data = \is_array($data) ? ($data[$key] ?? null) : null;
        }

        return $data;
    }

    private static function str(mixed $data, string|int ...$path): string
    {
        $value = self::at($data, ...$path);
        self::assertIsString($value);

        return $value;
    }

    private function upload(UploadedFile $file): void
    {
        $this->client->getCookieJar()->set(new Cookie(CsrfDoubleSubmitSubscriber::COOKIE, 'tok'));
        $this->client->request('POST', '/api/admin/content-images', [], ['file' => $file], ['HTTP_X_XSRF_TOKEN' => 'tok']);
    }

    private function png(): UploadedFile
    {
        $tmp = (string) tempnam(sys_get_temp_dir(), 'png');
        $image = imagecreatetruecolor(40, 30);
        imagepng($image, $tmp);

        return new UploadedFile($tmp, 'photo.png', 'image/png', test: true);
    }
}
