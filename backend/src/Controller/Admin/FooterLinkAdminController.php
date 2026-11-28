<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Api\Presenter;
use App\Dto\Admin\FooterLinkInput;
use App\Entity\FooterLink;
use App\Repository\FooterLinkRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/** Liens du pied de page du site public. */
#[Route('/api/admin/footer-links')]
#[IsGranted('ROLE_ADMIN')]
final class FooterLinkAdminController extends AdminController
{
    public function __construct(private readonly EntityManagerInterface $em)
    {
    }

    #[Route('', name: 'admin_footer_link_list', methods: ['GET'])]
    public function list(FooterLinkRepository $links): JsonResponse
    {
        return $this->json(['items' => array_map(static fn (FooterLink $l) => Presenter::footerLink($l, true), $links->findAllOrdered(publishedOnly: false))]);
    }

    #[Route('', name: 'admin_footer_link_create', methods: ['POST'])]
    public function create(#[MapRequestPayload] FooterLinkInput $input): JsonResponse
    {
        $link = new FooterLink($input->label, $input->url, $input->icon, $input->position, $input->published);
        $this->em->persist($link);
        $this->em->flush();

        return $this->json(Presenter::footerLink($link, true), Response::HTTP_CREATED);
    }

    #[Route('/{id}', name: 'admin_footer_link_update', requirements: ['id' => Requirement::UUID], methods: ['PUT'])]
    public function update(FooterLink $link, #[MapRequestPayload] FooterLinkInput $input): JsonResponse
    {
        $link->update($input->label, $input->url, $input->icon, $input->position, $input->published);
        $this->em->flush();

        return $this->json(Presenter::footerLink($link, true));
    }

    #[Route('/{id}', name: 'admin_footer_link_delete', requirements: ['id' => Requirement::UUID], methods: ['DELETE'])]
    public function delete(FooterLink $link): Response
    {
        $this->em->remove($link);
        $this->em->flush();

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
