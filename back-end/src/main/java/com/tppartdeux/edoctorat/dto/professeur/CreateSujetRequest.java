package com.tppartdeux.edoctorat.dto.professeur;

import lombok.Data;

@Data
public class CreateSujetRequest {

    private String titre;
    private String description;
    private Long formationDoctoraleId;
    private Long coDirecteurId;
}