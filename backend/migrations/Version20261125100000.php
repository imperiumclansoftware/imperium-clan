<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261125100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Liens du pied de page paramétrables (créés par app:content:init)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE footer_link (id UUID NOT NULL, label VARCHAR(60) NOT NULL, url VARCHAR(255) NOT NULL, icon VARCHAR(30) DEFAULT NULL, position INT NOT NULL, published BOOLEAN NOT NULL, PRIMARY KEY (id))');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE footer_link');
    }
}
