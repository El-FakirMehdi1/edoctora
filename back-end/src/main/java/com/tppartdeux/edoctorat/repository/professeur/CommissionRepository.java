package com.tppartdeux.edoctorat.repository.professeur;

import com.tppartdeux.edoctorat.model.professeur.Commission;
import com.tppartdeux.edoctorat.model.professeur.Laboratoire;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface CommissionRepository extends JpaRepository<Commission, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select c from Commission c where c.id = :id")
    java.util.Optional<Commission> verrouiller(@org.springframework.data.repository.query.Param("id") Long id);

    List<Commission> findByLabo(Laboratoire labo);
    List<Commission> findByDateCommission(LocalDate dateCommission);
    List<Commission> findByDateCommissionBetween(LocalDate startDate, LocalDate endDate);
}
