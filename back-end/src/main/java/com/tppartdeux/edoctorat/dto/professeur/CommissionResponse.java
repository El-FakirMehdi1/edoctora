
package com.tppartdeux.edoctorat.dto.professeur;

import com.tppartdeux.edoctorat.model.professeur.StatutCommission;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommissionResponse {

    private Long id;
    private String dateCommission;
    private String heure;

    private Boolean valider;

    // Nouvelle propriété pour le statut de la commission
    private StatutCommission statut;

    private String lieu;
    private Long labo;

    private List<ProfesseurResponse> participants;
    private List<SujetResponse> sujets;
    private List<Long> sujetsResponsable;
    private Integer candidatsResponsable;
    private Boolean convocationOuverte;
    private Boolean notationOuverte;
}
