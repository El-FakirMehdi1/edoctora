package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de POST /api/candidat/postules/final-choice
@Data
public class ChoixFinalRequest {
    private Long postulationId;
}
