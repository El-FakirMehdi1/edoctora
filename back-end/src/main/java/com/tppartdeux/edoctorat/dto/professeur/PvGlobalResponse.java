package com.tppartdeux.edoctorat.dto.professeur;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * PV global des commissions (espace Directeur de Pôle).
 * Données consolidées en lecture seule, construites à partir
 * des commissions et évaluations enregistrées en base.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PvGlobalResponse {

    private Compteurs compteurs;

    private List<CommissionPv> commissions;

    private List<LignePv> lignes;

    private List<CedFiltre> ceds;

    private List<LaboratoireFiltre> laboratoires;

    /** Incohérences détectées entre le CED du laboratoire et celui de la formation doctorale. */
    private List<String> incoherences;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Compteurs {

        private long commissions;

        private long evaluations;

        private long admisLp;

        private long listeAttente;

        private long refuses;

        private long nonDecidees;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CommissionPv {

        private Long commissionId;

        private LocalDate dateCommission;

        private LocalTime heure;

        private String lieu;

        private String statut;

        private Long laboratoireId;

        private String laboratoire;

        private Long cedId;

        private String ced;

        private int nombreEvaluations;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LignePv {

        private Long examinerId;

        private Long commissionId;

        private Long cedId;

        private String ced;

        private Long laboratoireId;

        private String laboratoire;

        private String sujet;

        private String formationDoctorale;

        private String professeurEncadrant;

        private String candidat;

        /** Décision brute enregistrée en base. */
        private String decision;

        /** LP, LA, REFUSE, NON_DECIDEE ou AUTRE. */
        private String categorieDecision;

        private boolean incoherenceCed;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CedFiltre {

        private Long id;

        private String titre;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LaboratoireFiltre {

        private Long id;

        private String nom;

        private Long cedId;
    }
}
