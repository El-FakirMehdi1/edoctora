package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

import java.util.List;

// Corps de POST /api/candidat/postules/confirm
@Data
public class ConfirmerPostulationsRequest {
    private List<Long> postulationIds;
}
