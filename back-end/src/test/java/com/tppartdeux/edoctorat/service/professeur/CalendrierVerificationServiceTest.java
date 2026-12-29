package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.EvenementCalendrier;
import com.tppartdeux.edoctorat.repository.professeur.DirecteurPoleCalendrierRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

/**
 * Tests unitaires avec une date simulée.
 * Le repository est simulé : aucune connexion ni écriture en base.
 */
@ExtendWith(MockitoExtension.class)
class CalendrierVerificationServiceTest {

    private static final LocalDate DEBUT = LocalDate.of(2026, 11, 17);
    private static final LocalDate FIN = LocalDate.of(2026, 11, 30);

    @Mock
    private DirecteurPoleCalendrierRepository repository;

    // Midi, heure du Maroc, le jour indiqué (horloge exprimée en UTC)
    private CalendrierVerificationService serviceAu(LocalDate jour) {
        Instant instant = jour.atTime(12, 0)
                .atZone(CalendrierVerificationService.FUSEAU)
                .toInstant();
        return new CalendrierVerificationService(
                repository, Clock.fixed(instant, ZoneOffset.UTC));
    }

    private static DirecteurPoleCalendrier periode(
            int id, String action, LocalDate debut, LocalDate fin) {
        return DirecteurPoleCalendrier.builder()
                .id(id)
                .action(action)
                .dateDebut(debut)
                .dateFin(fin)
                .diffuse(true)
                .pour("Candidat")
                .build();
    }

    private void calendrier(DirecteurPoleCalendrier... periodes) {
        when(repository.findAll()).thenReturn(List.of(periodes));
    }

    @Test
    void codeDiffuseAvecHorairesEtBrouillon() {
        var choix = periode(1, "CANDIDATURES", DEBUT, FIN);
        choix.setHeureDebut(java.time.LocalTime.NOON);
        choix.setHeureFin(java.time.LocalTime.NOON);
        calendrier(choix);
        assertThat(serviceAu(DEBUT).estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
        assertThat(serviceAu(FIN).estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        choix.setDiffuse(false);
        assertThat(serviceAu(DEBUT).estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
    }

    private static final String MESSAGE_CHOIX =
            "Choix des sujets : période fermée (du 17/11/2026 au 30/11/2026).";

    @Test
    @DisplayName("Avant la période : fermée, 403 avec message clair")
    void avantLaPeriode() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(DEBUT.minusDays(1));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(e.getReason()).isEqualTo(MESSAGE_CHOIX);
                });
    }

    @Test
    @DisplayName("Premier jour : ouverte (inclus)")
    void premierJour() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(DEBUT);

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
        assertThatCode(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("Pendant la période : ouverte")
    void pendantLaPeriode() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(LocalDate.of(2026, 11, 24));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
        assertThatCode(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("Dernier jour : ouverte (inclus)")
    void dernierJour() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(FIN);

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
        assertThatCode(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("Après la période : fermée, 403 avec message clair")
    void apresLaPeriode() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(FIN.plusDays(1));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(e.getReason()).isEqualTo(MESSAGE_CHOIX);
                });
    }

    @Test
    @DisplayName("Aucune période pour l'événement : action bloquée")
    void aucunePeriode() {
        // Une période existe, mais pour un autre événement
        calendrier(periode(1, "Publication des sujets", DEBUT, FIN));
        CalendrierVerificationService service = serviceAu(FIN.plusDays(10));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    @DisplayName("Calendrier vide : action bloquée")
    void calendrierVide() {
        calendrier();
        CalendrierVerificationService service = serviceAu(DEBUT);

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    @DisplayName("Plusieurs périodes, une seule ouverte : ouverte")
    void plusieursPeriodesUneOuverte() {
        calendrier(
                periode(1, "Choix des sujets", LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 5)),
                periode(2, "Choix des sujets", DEBUT, FIN),
                periode(3, "Choix des sujets", LocalDate.of(2027, 1, 1), LocalDate.of(2027, 1, 5))
        );
        CalendrierVerificationService service = serviceAu(LocalDate.of(2026, 11, 20));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
        assertThatCode(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("Plusieurs périodes toutes fermées : message sur la prochaine à venir")
    void plusieursPeriodesFermeesProchaine() {
        calendrier(
                periode(1, "Choix des sujets", LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 5)),
                periode(2, "Choix des sujets", LocalDate.of(2027, 2, 1), LocalDate.of(2027, 2, 10)),
                periode(3, "Choix des sujets", LocalDate.of(2027, 1, 1), LocalDate.of(2027, 1, 5))
        );
        CalendrierVerificationService service = serviceAu(LocalDate.of(2026, 11, 20));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isFalse();
        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOfSatisfying(ResponseStatusException.class, e ->
                        assertThat(e.getReason()).isEqualTo(
                                "Choix des sujets : période fermée (du 01/01/2027 au 05/01/2027)."));
    }

    @Test
    @DisplayName("Plusieurs périodes toutes passées : message sur la plus récente")
    void plusieursPeriodesFermeesPassees() {
        calendrier(
                periode(1, "Choix des sujets", LocalDate.of(2026, 9, 1), LocalDate.of(2026, 9, 5)),
                periode(2, "Choix des sujets", LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 5))
        );
        CalendrierVerificationService service = serviceAu(LocalDate.of(2026, 11, 20));

        assertThatThrownBy(() -> service.verifierPeriodeOuverte(EvenementCalendrier.CHOIX_SUJETS))
                .isInstanceOfSatisfying(ResponseStatusException.class, e ->
                        assertThat(e.getReason()).isEqualTo(
                                "Choix des sujets : période fermée (du 01/10/2026 au 05/10/2026)."));
    }

    @Test
    @DisplayName("Ancien nom « Commissions (PV) » reconnu pour « Commissions et PV »")
    void ancienNomCommissions() {
        calendrier(periode(1, "Commissions (PV)", DEBUT, FIN));

        assertThat(serviceAu(DEBUT).estOuverte(EvenementCalendrier.COMMISSIONS_PV)).isTrue();
        assertThatThrownBy(() -> serviceAu(FIN.plusDays(1))
                .verifierPeriodeOuverte(EvenementCalendrier.COMMISSIONS_PV))
                .isInstanceOfSatisfying(ResponseStatusException.class, e ->
                        assertThat(e.getReason()).isEqualTo(
                                "Commissions et PV : période fermée (du 17/11/2026 au 30/11/2026)."));
    }

    @Test
    @DisplayName("Fuseau Africa/Casablanca : la date du Maroc est utilisée, pas celle d'UTC")
    void fuseauCasablanca() {
        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));

        // 00:30 au Maroc le premier jour = encore la veille en UTC
        Instant instant = LocalDateTime.of(DEBUT, java.time.LocalTime.of(0, 30))
                .atZone(CalendrierVerificationService.FUSEAU)
                .toInstant();
        assertThat(LocalDate.ofInstant(instant, ZoneOffset.UTC)).isEqualTo(DEBUT.minusDays(1));

        CalendrierVerificationService service = new CalendrierVerificationService(
                repository, Clock.fixed(instant, ZoneOffset.UTC));

        assertThat(service.estOuverte(EvenementCalendrier.CHOIX_SUJETS)).isTrue();
    }

    @Test
    @DisplayName("Libellés historiques et lecture seule du repository")
    void libellesEtLectureSeule() {
        assertThat(java.util.Arrays.stream(EvenementCalendrier.values())
                .map(EvenementCalendrier::getLibelle))
                .containsExactly(
                        "Proposition des sujets",
                        "Création des comptes",
                        "Publication des sujets",
                        "Choix des sujets",
                        "Commissions et PV",
                        "Publication des résultats : liste principale (LP)",
                        "Inscription des admis (LP)",
                        "Publication des résultats : liste d'attente (LA)",
                        "Inscription liste d'attente (LA)");

        assertThat(EvenementCalendrier.depuisLibelle("  commissions (pv) "))
                .contains(EvenementCalendrier.COMMISSIONS_PV);
        assertThat(EvenementCalendrier.depuisLibelle("Publication LP")).isEmpty();

        calendrier(periode(1, "Choix des sujets", DEBUT, FIN));
        serviceAu(DEBUT).estOuverte(EvenementCalendrier.CHOIX_SUJETS);

        // Seule la lecture findAll() est utilisée : aucune écriture
        verify(repository).findAll();
        verifyNoMoreInteractions(repository);
    }
}
