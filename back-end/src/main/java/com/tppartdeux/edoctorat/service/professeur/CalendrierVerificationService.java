package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.EvenementCalendrier;
import com.tppartdeux.edoctorat.repository.professeur.DirecteurPoleCalendrierRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/** Lecture des libellés historiques. PeriodesAdmission utilise les codes diffusés. */
public final class CalendrierVerificationService {

    public static final ZoneId FUSEAU = DirecteurPoleCalendrier.ZONE;

    private static final DateTimeFormatter FORMAT_DATE =
            DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final DirecteurPoleCalendrierRepository calendrierRepository;

    private final Clock clock;

    CalendrierVerificationService(
            DirecteurPoleCalendrierRepository calendrierRepository,
            Clock clock
    ) {
        this.calendrierRepository = calendrierRepository;
        this.clock = clock;
    }

    public boolean estOuverte(EvenementCalendrier evenement) {

        List<DirecteurPoleCalendrier> periodes = periodesDe(evenement);

        var instant = clock.instant();
        return periodes.stream()
                .anyMatch(periode -> contient(periode, instant));
    }

    public void verifierPeriodeOuverte(EvenementCalendrier evenement) {

        List<DirecteurPoleCalendrier> periodes = periodesDe(evenement);

        if (periodes.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, evenement.getLibelle() + " : calendrier non diffusé");
        }

        var instant = clock.instant();
        LocalDate aujourdHui = LocalDate.ofInstant(instant, FUSEAU);

        if (periodes.stream().anyMatch(periode -> contient(periode, instant))) {
            return;
        }

        DirecteurPoleCalendrier reference =
                periodeAffichee(periodes, aujourdHui);

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                evenement.getLibelle()
                        + " : période fermée (du "
                        + reference.getDateDebut().format(FORMAT_DATE)
                        + " au "
                        + reference.getDateFin().format(FORMAT_DATE)
                        + ")."
        );
    }

    // Date du jour au Maroc, quel que soit le fuseau du serveur
    private List<DirecteurPoleCalendrier> periodesDe(
            EvenementCalendrier evenement
    ) {

        Objects.requireNonNull(evenement, "L'événement est obligatoire");

        return calendrierRepository.findAll()
                .stream()
                .filter(periode -> Boolean.TRUE.equals(periode.getDiffuse()))
                .filter(periode -> evenement.correspond(periode.getAction()))
                .filter(periode -> periode.getDateDebut() != null
                        && periode.getDateFin() != null)
                .toList();
    }

    static boolean contient(DirecteurPoleCalendrier periode, java.time.Instant instant) {
        return Boolean.TRUE.equals(periode.getDiffuse())
                && periode.getDateDebut() != null && periode.getDateFin() != null
                && !instant.isBefore(periode.debut().toInstant()) && instant.isBefore(periode.fin().toInstant());
    }

    /**
     * Période citée dans le message : la prochaine à venir s'il y en a une,
     * sinon la plus récente déjà terminée.
     */
    private static DirecteurPoleCalendrier periodeAffichee(
            List<DirecteurPoleCalendrier> periodes,
            LocalDate aujourdHui
    ) {

        return periodes.stream()
                .filter(periode -> periode.getDateDebut().isAfter(aujourdHui))
                .min(Comparator.comparing(DirecteurPoleCalendrier::getDateDebut))
                .orElseGet(() -> periodes.stream()
                        .max(Comparator.comparing(DirecteurPoleCalendrier::getDateFin))
                        .orElseThrow());
    }
}
