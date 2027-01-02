package com.tppartdeux.edoctorat.repository.candidat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Notification;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByCandidat(Candidat candidat);
    @org.springframework.data.jpa.repository.Query("""
            select distinct n.candidat.id from Notification n
            where n.type = 'CONVOCATION' and n.commission.id = ?1 and n.sujet.id = ?2
            """)
    java.util.Set<Long> candidatsConvoques(Long commission, Long sujet);

    boolean existsByCandidatAndSujetAndType(Candidat candidat,
            com.tppartdeux.edoctorat.model.professeur.Sujet sujet, String type);

    List<Notification> findByType(String type);
}
