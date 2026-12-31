package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PeriodesAdmission {
    private final DirecteurPoleCalendrierService calendrier;

    public static boolean ouverte(DirecteurPoleCalendrier periode, LocalDate date) {
        return periode.getDateDebut() != null && periode.getDateFin() != null
                && !date.isBefore(periode.getDateDebut()) && !date.isAfter(periode.getDateFin());
    }

    public enum Etape {
        PROPOSITION, SUJETS, CANDIDATURES, MODIFICATION, CONVOCATIONS, ENTRETIENS, NOTES, LP, LA, CHOIX, DEPOT, INSCRIPTION, COMPTES, INSCRIPTION_LP, INSCRIPTION_LA
    }

    public Optional<DirecteurPoleCalendrier> periode(String code) {
        return calendrier.findAll().stream().filter(p -> Boolean.TRUE.equals(p.getDiffuse())
                && code.equals(p.getAction())).findFirst();
    }

    public boolean contient(String code, java.time.LocalDate jour, java.time.LocalTime heure) {
        if (jour == null || heure == null) return false;
        var instant = jour.atTime(heure).atZone(DirecteurPoleCalendrier.ZONE);
        return periode(code).filter(p -> CalendrierVerificationService.contient(p, instant.toInstant())).isPresent();
    }

    public boolean active(String code) {
        var maintenant = java.time.Instant.now();
        return periode(code).filter(p -> CalendrierVerificationService.contient(p, maintenant)).isPresent();
    }

    public void exiger(String code) {
        if (!active(code)) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.CONFLICT, "Période fermée : " + code);
    }

    public Optional<DirecteurPoleCalendrier> candidatures() { return periode("CANDIDATURES"); }
    public boolean peutPostuler() { return active("CANDIDATURES"); }
    public boolean publication(String liste) { return active(liste); }
}
