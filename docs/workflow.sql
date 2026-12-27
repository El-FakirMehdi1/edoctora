-- MariaDB 10.11 / MySQL : ajouts facultatifs, sans réécriture des dossiers.
-- MariaDB : exécuter après comparaison avec information_schema.columns.
-- MySQL : retirer IF NOT EXISTS et omettre toute ligne déjà présente.
-- Réglage Hibernate update : contrôler d'abord le schéma obtenu.
ALTER TABLE directeur_pole_calendrier ADD COLUMN IF NOT EXISTS heure_debut TIME(6) NULL;
ALTER TABLE directeur_pole_calendrier ADD COLUMN IF NOT EXISTS heure_fin TIME(6) NULL;
ALTER TABLE directeur_pole_calendrier ADD COLUMN IF NOT EXISTS diffuse BIT(1) NULL;
ALTER TABLE professeur_examiner ADD COLUMN IF NOT EXISTS transmis_prof DATETIME(6) NULL;
ALTER TABLE professeur_examiner ADD COLUMN IF NOT EXISTS transmis_ced DATETIME(6) NULL;
ALTER TABLE professeur_examiner ADD COLUMN IF NOT EXISTS date_publication DATETIME(6) NULL;
ALTER TABLE professeur_sujet ADD COLUMN IF NOT EXISTS date_depot DATETIME(6) NULL;
