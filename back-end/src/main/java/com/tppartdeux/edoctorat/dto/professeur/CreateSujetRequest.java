package com.tppartdeux.edoctorat.dto.professeur;

import lombok.Data;

@Data
public class CreateSujetRequest {

    private String titre;
    private String description;
    @com.fasterxml.jackson.annotation.JsonAlias("formationDoctorale")
    private Long formationDoctoraleId;
    @com.fasterxml.jackson.annotation.JsonAlias("coDirecteur")
    private Long coDirecteurId;
}