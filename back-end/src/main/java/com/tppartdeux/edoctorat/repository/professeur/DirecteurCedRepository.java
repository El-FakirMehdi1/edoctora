package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.professeur.Ced;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.model.professeur.Inscription;

import org.springframework.data.repository.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DirecteurCedRepository
        extends Repository<Ced, Long> {

    // Récupérer le CED du directeur connecté

    @Query("select c.titre from Ced c where c.id = :id")
    String nomCentre(@Param("id") Long id);

    @Query("""
        SELECT c.id
        FROM Ced c
        WHERE c.directeur.user.username = :email
        """)
    Optional<Long> findCedIdByDirecteurEmail(
            @Param("email") String email
    );

    // 1. Consulter les candidats du CED

    @Query("""
        SELECT p
        FROM Postuler p JOIN FETCH p.candidat c JOIN FETCH c.user JOIN FETCH p.sujet
        WHERE p.sujet.formationDoctorale.ced.id = :cedId
        AND p.sujet.professeur.labo.ced.id = :cedId
        AND p.confirmed = true
        """)
    List<Postuler> findCandidatsByCedId(
            @Param("cedId") Long cedId
    );

    // 2. Consulter uniquement les sujets publiés du CED

    @Query("""
        SELECT s
        FROM Sujet s
        WHERE s.formationDoctorale.ced.id = :cedId
        AND s.professeur.labo.ced.id = :cedId
        AND s.publier = true
        """)
    List<Sujet> findSujetsByCedId(
            @Param("cedId") Long cedId
    );

    // 3. Consulter les résultats du CED

    @Query("""
        SELECT e
        FROM Examiner e
        WHERE e.sujet.formationDoctorale.ced.id = :cedId
        AND e.sujet.professeur.labo.ced.id = :cedId
        AND e.commission.labo.id = e.sujet.professeur.labo.id
        AND (e.valider = true OR e.publier = true)
        """)
    List<Examiner> findResultatsByCedId(
            @Param("cedId") Long cedId
    );

    // 4. Consulter uniquement les inscriptions validées

    @Query("""
        SELECT i
        FROM Inscription i
        WHERE i.sujet.formationDoctorale.ced.id = :cedId
        AND i.sujet.professeur.labo.ced.id = :cedId
        AND i.valider = true
        """)
    List<Inscription> findInscritsValidesByCedId(
            @Param("cedId") Long cedId
    );
}