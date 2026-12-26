-- Revoir le schema existant avant application manuelle, uniquement si les objets manquent.
-- Clefs Long Hibernate. Conserver les liens historiques Examiner en lecture.
CREATE TABLE IF NOT EXISTS professeur_commission_sujet (
    commission_id BIGINT NOT NULL,
    sujet_id BIGINT NOT NULL,
    PRIMARY KEY (commission_id, sujet_id),
    FOREIGN KEY (commission_id) REFERENCES professeur_commission(id),
    FOREIGN KEY (sujet_id) REFERENCES professeur_sujet(id)
);

ALTER TABLE professeur_formationdoctorale
    ADD COLUMN coordonnateur_professeur_id BIGINT NULL,
    ADD CONSTRAINT fk_formation_coordonnateur FOREIGN KEY (coordonnateur_professeur_id)
        REFERENCES professeur_professeur(id);

ALTER TABLE professeur_examiner ADD COLUMN notes_en_attente BOOLEAN NULL;
