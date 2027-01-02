package com.tppartdeux.edoctorat.repository.candidat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiplomeRepository extends JpaRepository<Diplome, Long> {
    @org.springframework.data.jpa.repository.Query("""
            select distinct upper(d.type) from Diplome d where d.candidat = ?1
            and exists (select a from Annexe a where a.diplome = d and a.typeAnnexe = 'DIPLOME'
                        and length(trim(a.pathFile)) > 0)
            and exists (select a from Annexe a where a.diplome = d and a.typeAnnexe = 'RELEVE'
                        and length(trim(a.pathFile)) > 0)
            """)
    java.util.Set<String> typesAvecJustificatifs(Candidat candidat);

    List<Diplome> findByCandidat(Candidat candidat);
    Optional<Diplome> findByIdAndCandidat(Long id, Candidat candidat);
    List<Diplome> findByType(String type);
    List<Diplome> findByPays(String pays);
}