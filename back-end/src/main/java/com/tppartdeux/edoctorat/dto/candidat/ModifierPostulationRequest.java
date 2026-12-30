package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de PATCH /api/candidat/postules/{id}/
@Data
public class ModifierPostulationRequest {
    private String pathFile;
}
