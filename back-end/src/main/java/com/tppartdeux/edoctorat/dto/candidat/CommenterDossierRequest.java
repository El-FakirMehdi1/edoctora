package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de PATCH /api/scolarite/inscriptions/{id}/commentaire/
@Data
public class CommenterDossierRequest {
    private String remarque;
}
