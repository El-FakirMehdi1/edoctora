package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DirecteurPoleCalendrierRepository
        extends JpaRepository<DirecteurPoleCalendrier, Integer> {

    List<DirecteurPoleCalendrier> findByPour(String pour);

    List<DirecteurPoleCalendrier> findByDateDebutBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    List<DirecteurPoleCalendrier> findByDateFinBetween(
            LocalDate startDate,
            LocalDate endDate
    );
}