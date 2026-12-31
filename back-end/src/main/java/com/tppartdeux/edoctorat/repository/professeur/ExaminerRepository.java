package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.professeur.Commission;
import com.tppartdeux.edoctorat.model.professeur.Sujet;

import com.tppartdeux.edoctorat.dto.professeur.PostulerJoinedResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import org.springframework.data.repository.query.Param;

@Repository
public interface ExaminerRepository extends JpaRepository<Examiner, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Examiner e where e.id in :ids order by e.id")
    List<Examiner> verrouillerResultats(@org.springframework.data.repository.query.Param("ids") java.util.Set<Long> ids);

    @Query("select e from Examiner e where e.id in :selection")
    List<Examiner> selection(@org.springframework.data.repository.query.Param("selection") java.util.Set<Long> selection);

    List<Examiner> findByCommission(Commission commission);
    List<Examiner> findBySujet(Sujet sujet);
    List<Examiner> findByCandidat(Candidat candidat);
    List<Examiner> findByPublier(Boolean publier);
    List<Examiner> findByValider(Boolean valider);
    Optional<Examiner> findByCandidatAndSujet(Candidat candidat, Sujet sujet);
    List<Examiner> findByCommissionAndSujet(
            Commission commission,
            Sujet sujet
    );
    
    @Query(value = "SELECT new com.tppartdeux.edoctorat.dto.professeur.PostulerJoinedResponse(" +
            "    p.id," +
            "    c.cne," +
            "    COALESCE(c.nomCandidatAr, '')," +
            "    COALESCE(c.prenomCandidatAr, '')," +
            "    s.id," +
            "    COALESCE(s.titre, '')," +
            "    COALESCE(profDirecteur.user.lastName, '')," +
            "    COALESCE(profDirecteur.user.firstName, '')," +
            "    COALESCE(profCoDir.user.lastName, '')," +
            "    COALESCE(profCoDir.user.firstName, '')," +
            "    COALESCE(fd.titre, '')" +
            ") " +
            "FROM Examiner p " +
            "JOIN p.candidat c " +
            "JOIN p.sujet s " +
            "JOIN s.professeur profDirecteur " +
            "LEFT JOIN s.coDirecteur profCoDir " +
            "JOIN s.formationDoctorale fd")
    List<PostulerJoinedResponse> findPostulerJoinedData();
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {
            "commission.labo", "sujet.professeur.labo", "candidat.user"
    })
    @Query("""
    SELECT e FROM Examiner e
    WHERE e.sujet.formationDoctorale.id = :formationId
    AND e.commission.dateCommission BETWEEN :debut AND :fin
    ORDER BY e.id
    """)
    List<Examiner> findForPublication(
            @Param("formationId") Long formationId,
            @Param("debut") LocalDate debut,
            @Param("fin") LocalDate fin
    );

}
