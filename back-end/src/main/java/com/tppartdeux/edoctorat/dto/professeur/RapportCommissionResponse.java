package com.tppartdeux.edoctorat.dto.professeur;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RapportCommissionResponse {

    private Long commissionId;

    private LocalDate dateCommission;

    private LocalTime heure;

    private String lieu;

    private String statutCommission;

    private int nombreEvaluations;

    private long nombreResultatsValides;

    private boolean resultatsTousValides;

    private List<ResultatCommission> resultats;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResultatCommission {

        private Long examinerId;

        private String nomCandidat;

        private String prenomCandidat;

        private String sujet;

        private String formationDoctorale;

        private Float noteDossier;

        private Integer noteEntretien;

        private String decision;

        private Boolean valider;

        private Boolean publier;
    }
}