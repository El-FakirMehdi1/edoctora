package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de PATCH /api/scolarite/inscriptions/{id}/valider/
@Data
public class ValiderInscriptionRequest {
    // Boolean (et non boolean) : reste null si le champ est absent
    private Boolean valider;
}
