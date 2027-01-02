package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SujetRepository extends JpaRepository<Sujet, Long> {
    List<Sujet> findByProfesseur(Professeur professeur);

    @org.springframework.data.jpa.repository.Query("""
            select distinct s.id from Commission c join c.sujets s
            where s.professeur = :professeur
            """)
    java.util.Set<Long> sujetsEnCommission(
            @org.springframework.data.repository.query.Param("professeur") Professeur professeur);
    List<Sujet> findByFormationDoctorale(FormationDoctorale formationDoctorale);
    List<Sujet> findByPublier(Boolean publier);
    List<Sujet> findByCoDirecteur(Professeur coDirecteur);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select s from Sujet s where s.id in :ids order by s.id")
    List<Sujet> pourPublication(@org.springframework.data.repository.query.Param("ids") java.util.Set<Long> ids);
}
