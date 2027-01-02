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
    @org.springframework.data.jpa.repository.Query("""
        select i from Inscription i
        join fetch i.candidat c
        join fetch i.sujet s
        where (select count(x) from Inscription x where x.candidat = c) = 1
        and (select count(p) from Postuler p where p.candidat = c and p.selected = true) = 1
        and exists (select p from Postuler p where p.candidat = c and p.sujet = s
                    and p.selected = true and p.confirmed = true)
        and exists (select e from Examiner e where e.candidat = c and e.sujet = s
                    and e.publier = true and e.valider = true)
        and not exists (select e from Examiner e where e.candidat = c and e.sujet = s
                    and e.publier = true and e.valider = true
                    and (e.decision is null or upper(e.decision) not in ('LP','ACCEPTE')))
        and (:candidatId is null or c.id = :candidatId)
        order by i.id
        """)
    List<Inscription> dossiersEligibles(@org.springframework.data.repository.query.Param("candidatId") Long candidatId);

    @org.springframework.data.jpa.repository.Query("select i.candidat.id from Inscription i where i.id = ?1")
    Optional<Long> candidatDe(Long id);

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
