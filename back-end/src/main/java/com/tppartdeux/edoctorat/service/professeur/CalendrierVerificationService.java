package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.EvenementCalendrier;
import com.tppartdeux.edoctorat.repository.professeur.DirecteurPoleCalendrierRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Vérifie si la période d'un événement du calendrier est ouverte.
 *
 * Lecture seule : aucune donnée n'est créée ni modifiée.
 *
 * Règles :
 * - la période est ouverte si aujourd'hui (fuseau Africa/Casablanca)
 *   est entre dateDebut et dateFin, ces deux jours inclus ;
 * - s'il y a plusieurs périodes pour l'événement, une seule ouverte suffit ;
 * - si aucune période n'existe pour l'événement, l'action est autorisée.
 *
 * Utilisation dans un contrôleur ou un service :
 *     calendrierVerificationService.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS);
 */
@Service
@Transactional(readOnly = true)
public class CalendrierVerificationService {

    public static final ZoneId FUSEAU = ZoneId.of("Africa/Casablanca");

    private static final DateTimeFormatter FORMAT_DATE =
            DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final DirecteurPoleCalendrierRepository calendrierRepository;

    private final Clock clock;

    /** Constructeur utilisé par Spring : date réelle. */
    @Autowired
    public CalendrierVerificationService(
            DirecteurPoleCalendrierRepository calendrierRepository
    ) {
        this(calendrierRepository, Clock.systemUTC());
    }

    /** Constructeur réservé aux tests : date simulée. */
    CalendrierVerificationService(
            DirecteurPoleCalendrierRepository calendrierRepository,
            Clock clock
    ) {
        this.calendrierRepository = calendrierRepository;
        this.clock = clock;
    }

    /**
     * Vrai si une période de l'événement contient aujourd'hui,
     * ou si aucune période n'existe pour cet événement.
     */
    public boolean estOuverte(EvenementCalendrier evenement) {

        List<DirecteurPoleCalendrier> periodes = periodesDe(evenement);

        if (periodes.isEmpty()) {
            return true;
        }

        LocalDate aujourdHui = aujourdHui();

        return periodes.stream()
                .anyMatch(periode -> contient(periode, aujourdHui));
    }

    /**
     * Lève une erreur HTTP 403 si la période de l'événement est fermée.
     * Ne fait rien si elle est ouverte ou si aucune période n'existe.
     */
    public void verifierPeriodeOuverte(EvenementCalendrier evenement) {

        List<DirecteurPoleCalendrier> periodes = periodesDe(evenement);

        if (periodes.isEmpty()) {
            return;
        }

        LocalDate aujourdHui = aujourdHui();

        if (periodes.stream().anyMatch(periode -> contient(periode, aujourdHui))) {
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
    private LocalDate aujourdHui() {
        return LocalDate.ofInstant(clock.instant(), FUSEAU);
    }

    private List<DirecteurPoleCalendrier> periodesDe(
            EvenementCalendrier evenement
    ) {

        Objects.requireNonNull(evenement, "L'événement est obligatoire");

        return calendrierRepository.findAll()
                .stream()
                .filter(periode -> evenement.correspond(periode.getAction()))
                .filter(periode -> periode.getDateDebut() != null
                        && periode.getDateFin() != null)
                .toList();
    }

    private static boolean contient(
            DirecteurPoleCalendrier periode,
            LocalDate jour
    ) {
        return !jour.isBefore(periode.getDateDebut())
                && !jour.isAfter(periode.getDateFin());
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
