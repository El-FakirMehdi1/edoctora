package com.tppartdeux.edoctorat.model.professeur;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Événements planifiables dans le calendrier du Directeur de Pôle
 * (table directeur_pole_calendrier, colonne action).
 *
 * Les libellés sont EXACTEMENT ceux proposés par l'onglet Calendrier
 * (front-end/src/pages/directeur-pole/pages/CalendrierPage.tsx).
 */
public enum EvenementCalendrier {

    PROPOSITION_SUJETS("Proposition des sujets"),

    CREATION_COMPTES("Création des comptes"),

    PUBLICATION_SUJETS("Publication des sujets"),

    CHOIX_SUJETS("Choix des sujets"),

    // Ancien nom accepté : « Commissions (PV) »
    COMMISSIONS_PV("Commissions et PV", "Commissions (PV)"),

    PUBLICATION_LP("Publication des résultats : liste principale (LP)"),

    INSCRIPTION_LP("Inscription des admis (LP)"),

    PUBLICATION_LA("Publication des résultats : liste d'attente (LA)"),

    INSCRIPTION_LA("Inscription liste d'attente (LA)");

    private final String libelle;

    private final List<String> anciensNoms;

    EvenementCalendrier(String libelle, String... anciensNoms) {
        this.libelle = libelle;
        this.anciensNoms = List.of(anciensNoms);
    }

    /** Libellé affiché et enregistré dans le calendrier. */
    public String getLibelle() {
        return libelle;
    }

    /**
     * Indique si une action enregistrée dans le calendrier correspond
     * à cet événement (libellé actuel ou ancien nom accepté).
     * Les espaces en début et fin et la casse sont ignorés.
     */
    public boolean correspond(String action) {

        if (action == null) {
            return false;
        }

        String valeur = normaliser(action);

        return normaliser(libelle).equals(valeur)
                || anciensNoms.stream()
                .map(EvenementCalendrier::normaliser)
                .anyMatch(valeur::equals);
    }

    /** Retrouve l'événement correspondant à une action enregistrée. */
    public static Optional<EvenementCalendrier> depuisLibelle(String action) {

        return Arrays.stream(values())
                .filter(evenement -> evenement.correspond(action))
                .findFirst();
    }

    private static String normaliser(String texte) {
        return texte.trim().toLowerCase(Locale.ROOT);
    }
}
