<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\ClanPage;
use App\Entity\FooterLink;
use App\Entity\NewsArticle;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;

final class InitContentCommandTest extends ApiTestCase
{
    public function testCreatesStartingContentInHtml(): void
    {
        $tester = $this->tester();
        $tester->execute([]);
        $tester->assertCommandIsSuccessful();

        $page = $this->em->getRepository(ClanPage::class)->findOneBy(['slug' => 'qui-sommes-nous']);
        self::assertNotNull($page);
        self::assertStringStartsWith('<p>Imperium est un clan', $page->getBody());
        self::assertSame(2, $this->em->getRepository(FooterLink::class)->count([]));
    }

    public function testConvertsLegacyRichTextOnceAndLeavesHtmlAlone(): void
    {
        $tiptap = (string) json_encode(['type' => 'doc', 'content' => [
            ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Gras', 'marks' => [['type' => 'bold']]], ['type' => 'text', 'text' => ' <b>']]],
        ]]);
        $this->em->persist(new NewsArticle('json', 'Ancien document', 'Résumé', $tiptap, 'Auteur'));
        $this->em->persist(new NewsArticle('texte', 'Ancien texte', 'Résumé', "Ligne 1\n\nLigne 2", 'Auteur'));
        $this->em->persist(new NewsArticle('html', 'Déjà converti', 'Résumé', '<p>déjà <em>HTML</em></p>', 'Auteur'));
        $this->em->flush();

        $tester = $this->tester();
        $tester->execute([]);
        self::assertStringContainsString('2 ancien(s) texte(s) converti(s)', $tester->getDisplay());

        $this->em->clear();
        $bodies = [];
        foreach ($this->em->getRepository(NewsArticle::class)->findAll() as $article) {
            $bodies[$article->getSlug()] = $article->getBody();
        }
        self::assertSame(['json' => '<p><strong>Gras</strong> &lt;b&gt;</p>', 'texte' => '<p>Ligne 1</p><p>Ligne 2</p>', 'html' => '<p>déjà <em>HTML</em></p>'], $bodies);

        $tester->execute([]);
        self::assertStringNotContainsString('converti(s)', $tester->getDisplay(), 'déjà fait : rien à convertir');
    }

    private function tester(): CommandTester
    {
        $kernel = self::$kernel;
        self::assertNotNull($kernel);

        return new CommandTester((new Application($kernel))->find('app:content:init'));
    }
}
