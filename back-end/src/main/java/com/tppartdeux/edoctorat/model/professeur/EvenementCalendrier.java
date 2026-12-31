package com.tppartdeux.edoctorat.model.professeur;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Libelles historiques et correspondances avec les codes de campagne. */
public enum EvenementCalendrier {

    PROPOSITION_SUJETS("PROPOSITION", "Proposition des sujets"),

    CREATION_COMPTES("COMPTES", "Création des comptes"),

    PUBLICATION_SUJETS("SUJETS", "Publication des sujets"),

    CHOIX_SUJETS("CANDIDATURES", "Choix des sujets"),

    // Ancien nom accepté : « Commissions (PV) »
    COMMISSIONS_PV("ENTRETIENS", "Commissions et PV", "Commissions (PV)"),

    PUBLICATION_LP("LP", "Publication des résultats : liste principale (LP)"),

    INSCRIPTION_LP("INSCRIPTION_LP", "Inscription des admis (LP)"),

    PUBLICATION_LA("LA", "Publication des résultats : liste d'attente (LA)"),

    INSCRIPTION_LA("INSCRIPTION_LA", "Inscription liste d'attente (LA)");

    private final String code;
    private final String libelle;

    private final List<String> anciensNoms;

    EvenementCalendrier(String code, String libelle, String... anciensNoms) {
        this.code = code;
        this.libelle = libelle;
        this.anciensNoms = List.of(anciensNoms);
    }

    /** Libelle historique. */
    public String getCode() { return code; }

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

        return code.equalsIgnoreCase(action.trim()) || normaliser(libelle).equals(valeur)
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
