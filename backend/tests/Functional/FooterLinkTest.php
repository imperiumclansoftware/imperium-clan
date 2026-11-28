<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\FooterLink;

final class FooterLinkTest extends ApiTestCase
{
    public function testPublicListShowsPublishedLinksInOrder(): void
    {
        $this->em->persist(new FooterLink('Avenger', 'https://avenger.imperiumclan.fr', 'avenger', 20));
        $this->em->persist(new FooterLink('Conclave', 'https://www.imperiumclan.fr', 'conclave', 10));
        $this->em->persist(new FooterLink('Caché', 'https://cache.example.test', published: false));
        $this->em->flush();

        $this->client->request('GET', '/api/public/footer-links');
        $items = (array) $this->json()['items'];
        self::assertSame(['Conclave', 'Avenger'], array_column($items, 'label'));
        self::assertSame(['id', 'label', 'url', 'icon'], array_keys((array) $items[0]), 'pas de champ d’administration');
    }

    public function testOnlyAdminsManageLinks(): void
    {
        $this->client->request('GET', '/api/admin/footer-links');
        self::assertResponseStatusCodeSame(401);

        $this->client->loginUser($this->user('ROLE_EDITOR'));
        $this->send('POST', '/api/admin/footer-links', ['label' => 'Discord', 'url' => 'https://discord.example.test']);
        self::assertResponseStatusCodeSame(403);
    }

    /** @return iterable<string, array{string, ?string}> */
    public static function invalidLinks(): iterable
    {
        yield 'javascript' => ['javascript:alert(1)', null];
        yield 'http' => ['http://exemple.fr', null];
        yield 'relative au protocole' => ['//evil.example', null];
        yield 'page avec espace' => ['/actu alites', null];
        yield 'remontée' => ['/../admin', null];
        yield 'sans domaine' => ['https://localhost', null];
        yield 'identifiants' => ['https://user@evil.example', null];
        yield 'icône inconnue' => ['https://www.imperiumclan.fr', 'bomb'];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('invalidLinks')]
    public function testInvalidLinksAreRejected(string $url, ?string $icon): void
    {
        $this->client->loginUser($this->user('ROLE_ADMIN'));
        $this->send('POST', '/api/admin/footer-links', ['label' => 'Lien', 'url' => $url, 'icon' => $icon]);
        self::assertResponseStatusCodeSame(422);
    }

    public function testAdminCreatesUpdatesAndDeletesLinks(): void
    {
        $this->client->loginUser($this->user('ROLE_ADMIN'));

        $this->send('POST', '/api/admin/footer-links', ['label' => 'Actualités', 'url' => '/actualites', 'icon' => 'globe', 'position' => 5]);
        self::assertResponseStatusCodeSame(201);
        $id = $this->json()['id'];
        self::assertIsString($id);

        $this->send('PUT', '/api/admin/footer-links/'.$id, ['label' => 'Discord', 'url' => 'https://discord.example.test/invite', 'icon' => null, 'position' => 1, 'published' => false]);
        self::assertResponseIsSuccessful();
        $link = $this->json();
        self::assertSame(['Discord', 'https://discord.example.test/invite', null, false], [$link['label'], $link['url'], $link['icon'], $link['published']]);

        $this->client->request('GET', '/api/public/footer-links');
        self::assertSame([], $this->json()['items']);

        $this->send('DELETE', '/api/admin/footer-links/'.$id);
        self::assertResponseStatusCodeSame(204);
        self::assertSame(0, $this->em->getRepository(FooterLink::class)->count([]));
    }
}
