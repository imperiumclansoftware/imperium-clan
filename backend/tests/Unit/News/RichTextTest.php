<?php

declare(strict_types=1);

namespace App\Tests\Unit\News;

use App\News\RichText;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

/** Nettoyage du HTML de l'éditeur (configuration réelle « app.rich_text_sanitizer ») et lecture des anciens contenus. */
final class RichTextTest extends KernelTestCase
{
    private const string OWN_IMAGE = 'api/media/content/0b9a3c1e-5d7f-4a2b-9c8d-1e2f3a4b5c6d.webp';

    private RichText $richText;

    protected function setUp(): void
    {
        $service = self::getContainer()->get(RichText::class);
        self::assertInstanceOf(RichText::class, $service);
        $this->richText = $service;
    }

    public function testKeepsAllowedFormatting(): void
    {
        $html = '<h3>Titre</h3><p><strong><em>gras</em></strong> <a href="https://www.imperiumclan.fr" target="_self" onclick="x">lien</a></p><ul><li><p>point</p></li></ul><blockquote><p>cité</p></blockquote>';

        self::assertSame(
            '<h3>Titre</h3><p><strong><em>gras</em></strong> <a href="https://www.imperiumclan.fr" rel="noopener noreferrer nofollow ugc">lien</a></p><ul><li><p>point</p></li></ul><blockquote><p>cité</p></blockquote>',
            $this->richText->clean($html),
        );
    }

    public function testRemovesDangerousOrUnknownContent(): void
    {
        $clean = $this->richText->clean(
            '<p><a href="javascript:alert(1)">piège</a> <a href="data:text/html,x">données</a> <span style="color:red" onmouseover="x">texte</span></p>'
            .'<script>alert(1)</script><iframe src="https://evil.example"></iframe><style>p{}</style><h1>H1</h1><p><img src="x" onerror="alert(1)"></p>'
        );

        foreach (['javascript:', 'data:', 'onmouseover', 'style', '<script', '<iframe', '<span', 'onerror', '<h1'] as $forbidden) {
            self::assertStringNotContainsStringIgnoringCase($forbidden, $clean);
        }
        self::assertStringContainsString('piège', $clean);
        self::assertStringContainsString('texte', $clean);
        self::assertStringNotContainsString('alert', $clean);
    }

    public function testKeepsOnlyImagesUploadedOnTheSite(): void
    {
        $clean = $this->richText->clean(
            '<figure><img src="'.self::OWN_IMAGE.'" alt="Bannière" title="x" onerror="alert(1)"><figcaption>Le clan</figcaption></figure>'
            .'<figure><img src="https://evil.example/pixel.png"><figcaption>pistage</figcaption></figure>'
            .'<p><img src="//evil.example/x.png"><img src="data:image/png;base64,AAAA"><img src="api/media/content/../../config.php">'
            .'<img src="api/media/gallery/0b9a3c1e-5d7f-4a2b-9c8d-1e2f3a4b5c6d.webp"><img alt="sans adresse"></p>'
        );

        self::assertSame(1, substr_count($clean, '<img'));
        self::assertStringContainsString('<img src="'.self::OWN_IMAGE.'" alt="Bannière" />', $clean);
        self::assertStringContainsString('<figcaption>Le clan</figcaption>', $clean);
        self::assertStringNotContainsString('pistage', $clean, 'figure sans image retirée');
        self::assertFalse(RichText::isEmpty($clean));
    }

    public function testRejectsHugeTexts(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->richText->clean(str_repeat('<p>'.str_repeat('x', 999).'</p>', 61));
    }

    public function testEmptyDetectionAndTrailingParagraphs(): void
    {
        self::assertSame('', $this->richText->clean('<p></p><p><br></p>'));
        self::assertSame('<p>texte</p>', $this->richText->clean('<p>texte</p><p></p><p><br /></p>'));
        self::assertTrue(RichText::isEmpty('<p> </p><p><br></p>'));
        self::assertFalse(RichText::isEmpty('<p>texte</p>'));
        self::assertFalse(RichText::isEmpty('<figure><img src="'.self::OWN_IMAGE.'" alt=""></figure>'), 'une image seule n’est pas un texte vide');
    }

    public function testLegacyPlainTextIsConverted(): void
    {
        self::assertSame('<p>Premier &lt;b&gt;paragraphe<br>suite</p><p>Second</p>', RichText::toHtml("Premier <b>paragraphe\nsuite\n\nSecond"));
    }

    public function testLegacyTiptapDocumentIsConvertedSafely(): void
    {
        $doc = json_encode(['type' => 'doc', 'content' => [
            ['type' => 'heading', 'attrs' => ['level' => 3], 'content' => [['type' => 'text', 'text' => 'Titre']]],
            ['type' => 'paragraph', 'content' => [
                ['type' => 'text', 'text' => 'gras', 'marks' => [['type' => 'bold']]],
                ['type' => 'text', 'text' => ' <script>'],
                ['type' => 'text', 'text' => 'lien', 'marks' => [['type' => 'link', 'attrs' => ['href' => 'https://www.imperiumclan.fr']]]],
                ['type' => 'text', 'text' => 'piège', 'marks' => [['type' => 'link', 'attrs' => ['href' => 'javascript:alert(1)']]]],
            ]],
            ['type' => 'image', 'attrs' => ['src' => self::OWN_IMAGE, 'alt' => 'Clan "officiel"']],
            ['type' => 'image', 'attrs' => ['src' => 'https://evil.example/x.png']],
            ['type' => 'iframe', 'attrs' => ['src' => 'https://evil.example']],
        ]], \JSON_THROW_ON_ERROR);

        self::assertSame(
            '<h3>Titre</h3><p><strong>gras</strong> &lt;script&gt;<a href="https://www.imperiumclan.fr" rel="noopener noreferrer nofollow ugc">lien</a>piège</p>'
            .'<figure><img src="'.self::OWN_IMAGE.'" alt="Clan &quot;officiel&quot;"></figure>',
            RichText::toHtml($doc),
        );
    }

    public function testStoredHtmlIsReturnedAsIs(): void
    {
        self::assertSame('<p>déjà propre</p>', RichText::toHtml('<p>déjà propre</p>'));
        self::assertSame('', RichText::toHtml('  '));
    }
}
