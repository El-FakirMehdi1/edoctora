package com.tppartdeux.edoctorat.dto.ced;

public record ResultatCedResponse(
        Long candidatId,
        String nom,
        String prenom,
        String sujet,
        Float noteDossier,
        Integer noteEntretien,
        String decision,
        Boolean publier,
        Boolean valider,
        Long id
) {}