<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\FooterLink;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/** @extends ServiceEntityRepository<FooterLink> */
class FooterLinkRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, FooterLink::class);
    }

    /** @return list<FooterLink> */
    public function findAllOrdered(bool $publishedOnly): array
    {
        $qb = $this->createQueryBuilder('l')->orderBy('l.position', 'ASC')->addOrderBy('l.label', 'ASC');
        if ($publishedOnly) {
            $qb->andWhere('l.published = true');
        }

        return Paginator::all($qb, FooterLink::class);
    }
}
