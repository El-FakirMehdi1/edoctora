package com.tppartdeux.edoctorat.dto.candidat;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;

import java.time.LocalDate;

@Data
public class DiplomeRequest {
    private String intitule;
    private String type;
    private LocalDate dateCommission;
    private String mention;
    private String pays;
    private String etablissement;
    private String specialite;
    private String ville;
    private String province;

    @JsonAlias("moyen_generale")
    private Double moyenGenerale;
}
