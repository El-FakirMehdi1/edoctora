package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de POST /api/scolarite/dossiers/recevoir/
@Data
public class RecevoirDossierRequest {
    private Long candidatId;
    private Long sujetId;
}
