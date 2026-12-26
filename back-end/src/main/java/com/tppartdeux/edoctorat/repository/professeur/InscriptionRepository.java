package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.professeur.Inscription;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InscriptionRepository extends JpaRepository<Inscription, Long> {
    List<Inscription> findByCandidat(Candidat candidat);
    List<Inscription> findBySujet(Sujet sujet);
    List<Inscription> findByValider(Boolean valider);
    Optional<Inscription> findByCandidatAndSujet(Candidat candidat, Sujet sujet);

    @org.springframework.data.jpa.repository.Query("""
        select i from Inscription i
        join fetch i.sujet s
        join fetch s.formationDoctorale f
        join fetch i.candidat c
        join fetch c.user
        join fetch s.professeur p
        join fetch p.user
        where f.coordonnateur.user.username = :identifiant and i.valider = true
        order by f.titre, c.id
        """)
    List<Inscription> inscritsCoordonnateur(
            @org.springframework.data.repository.query.Param("identifiant") String identifiant);
}
