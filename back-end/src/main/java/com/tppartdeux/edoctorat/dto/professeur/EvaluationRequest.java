
package com.tppartdeux.edoctorat.dto.professeur;

import lombok.Data;

@Data
public class EvaluationRequest {

    private Float noteDossier;

    private Integer noteEntretien;

    private String decision;
}
