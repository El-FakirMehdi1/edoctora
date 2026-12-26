package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PeriodesAdmission {
    private final DirecteurPoleCalendrierService calendrier;

    private static String normaliser(String valeur) {
        return Normalizer.normalize(Objects.toString(valeur, ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).strip();
    }

    public static boolean ouverte(DirecteurPoleCalendrier periode, LocalDate date) {
        return periode.getDateDebut() != null && periode.getDateFin() != null
                && !date.isBefore(periode.getDateDebut()) && !date.isAfter(periode.getDateFin());
    }

    private Optional<DirecteurPoleCalendrier> periode(String motif, boolean candidat) {
        LocalDate date = LocalDate.now();
        return calendrier.findAll().stream()
                .filter(p -> !candidat || normaliser(p.getPour()).contains("candidat") || normaliser(p.getPour()).equals("tous"))
                .filter(p -> normaliser(p.getAction()).matches(motif))
                .filter(p -> p.getDateDebut() != null && p.getDateFin() != null)
                .sorted(Comparator.comparingInt(p -> ouverte(p, date) ? 0 : p.getDateDebut().isAfter(date) ? 1 : 2))
                .findFirst();
    }

    public Optional<DirecteurPoleCalendrier> candidatures() {
        return periode(".*(postuler|postulation|candidature|depot des dossiers).*", true);
    }

    public boolean peutPostuler() {
        return candidatures().filter(p -> ouverte(p, LocalDate.now())).isPresent();
    }

    public boolean publication(String liste) {
        return periode(".*publi.*(liste " + ("LP".equals(liste) ? "principale|lp" : "d.attente|la") + ")\\b.*", false)
                .filter(p -> ouverte(p, LocalDate.now())).isPresent();
    }
}
